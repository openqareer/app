/**
 * B702/B940: заполнение таблицы руководящих вакансий в обслуживании, порция за порцией с паузой. Ждёт
 * при большом WAL, полном диске и пока идут тяжёлые чтения (расчёт главной, карта сайта).
 */
import type { DatabaseSync } from 'node:sqlite';
import { busyHeavyReads } from '../maintenance/heavyReads/runHeavyRead';
import { walPressureHigh } from '../maintenance/walPressure';
import { poolRoom } from './diskGuard';
import { isMatchFactsReady } from './matchFactsTable';
import { backfillMatchLeadBatch, ensureMatchLead, isMatchLeadReady } from './matchLeadTable';

interface LeadLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

const FIRST_RUN_MS = 2 * 60_000;
const PAUSE_MS = 200;
const WAIT_MS = 30_000;
const FIRST_ROWS = 1_000;
const MIN_ROWS = 100;
const MAX_ROWS = 4_000;
/** Остальные писатели ждут не дольше порции. */
const LOCK_TARGET_MS = 100;
const LOG_EVERY_BATCHES = 500;
/** Таблица растит базу: ниже этого места на диске заполнение ждёт, хотя приём ещё идёт. */
const MIN_DISK_MB = 12 * 1024;
/** Столько отказов записи подряд останавливают заполнение до перезапуска службы. */
const MAX_FAILURES = 5;

/** Окно под цель по времени замка: вдвое меньше после долгого, на четверть больше после быстрого. */
export function nextLeadRows(rows: number, lockMs: number): number {
  if (lockMs > LOCK_TARGET_MS) return Math.max(MIN_ROWS, Math.floor(rows / 2));
  return lockMs < LOCK_TARGET_MS / 2 ? Math.min(MAX_ROWS, Math.ceil(rows * 1.25)) : rows;
}

function waitingFor(database: DatabaseSync): string | undefined {
  // Строка без фактов в таблицу не попала бы, а триггер на факты её уже не добавит.
  if (!isMatchFactsReady(database)) return 'facts';
  if (walPressureHigh()) return 'wal';
  if ((poolRoom(database)?.diskFreeMb ?? MIN_DISK_MB) < MIN_DISK_MB) return 'disk';
  return busyHeavyReads().length > 0 ? 'heavy-read' : undefined;
}

/** Одна порция; возвращает паузу до следующей, `undefined` — таблица полна. */
function createStep(
  database: DatabaseSync,
  log: LeadLog,
  waiting: () => string | undefined,
): () => number | undefined {
  let batches = 0;
  let rows = FIRST_ROWS;
  let prepared = false;
  const startedAt = Date.now();
  return () => {
    const full = isMatchLeadReady(database);
    if (!full && waiting()) return WAIT_MS;
    if (!prepared) {
      // У полной таблицы триггеры тоже сверяются: они меняются с выпуском.
      ensureMatchLead(database);
      prepared = true;
    }
    if (full) return undefined;
    const { completed, lastRowid, lockMs } = backfillMatchLeadBatch(database, rows);
    batches += 1;
    const ms = Date.now() - startedAt;
    const details = { batches, rows, lastRowid, lockMs: Math.round(lockMs), ms };
    if (completed) {
      log.info(details, 'match-lead-completed');
      return undefined;
    }
    if (batches % LOG_EVERY_BATCHES === 0) log.info(details, 'match-lead-progress');
    rows = nextLeadRows(rows, lockMs);
    return PAUSE_MS;
  };
}

export function scheduleMatchLead(
  database: DatabaseSync,
  log: LeadLog,
  waiting: () => string | undefined = () => waitingFor(database),
): () => void {
  const step = createStep(database, log, waiting);
  let timer: NodeJS.Timeout | undefined;
  let failures = 0;
  const next = (delay: number): void => {
    timer = setTimeout(run, delay);
    timer.unref();
  };
  function run(): void {
    try {
      const pause = step();
      failures = 0;
      if (pause !== undefined) next(pause);
    } catch (error: unknown) {
      failures += 1;
      const stopped = failures >= MAX_FAILURES;
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      log.error({ errorName, failures, stopped }, 'match-lead-failed');
      if (!stopped) next(WAIT_MS * 2 ** failures);
    }
  }
  next(FIRST_RUN_MS);
  return () => clearTimeout(timer);
}
