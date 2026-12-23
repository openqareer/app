/** B878: порция за порцией с паузой, пока прежняя таблица проекций не опустеет. */
import type { DatabaseSync } from 'node:sqlite';
import { freeSpaceCritical, hasRoomMb } from './diskGuard';
import { readDiskCapacity } from './diskCapacity';
import { ensureMatchFacts, isMatchFactsReady } from './matchFactsTable';
import { createMatchRowMove, type MatchRowMove, type MatchRowMoveMode } from './matchRowMove';

/** Обслуживание перезапускается раз в полчаса: долгая раскачка съела бы заметную часть хода. */
const FIRST_STEP_MS = 60_000;
const PAUSE_MS = 1_000;
/** Пока пишутся тексты вакансий: два потока записи на полном темпе раздувают WAL. */
const PAUSE_BESIDE_TEXTS_MS = 3_000;
const MAX_PAUSE_MS = 60_000;
const WAIT_MS = 30_000;
/** Долгое чтение держит WAL; перенос не должен растить его дальше. */
const MAX_WAL_MB = 700;
const FIRST_ROWS = 200;
const MIN_ROWS = 25;
const MAX_ROWS = 500;
/** Остальные писатели ждут не дольше порции. */
const LOCK_TARGET_MS = 100;
const REPORT_EVERY_STEPS = 500;

export interface MatchRowMoveLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

export interface MatchRowMoveOptions {
  /** Почему порция откладывается; `undefined` — можно писать. */
  readonly waiting?: () => string | undefined;
}

/** Порция под цель по времени замка: вдвое меньше после долгой, на четверть больше после быстрой. */
export function nextRows(rows: number, lockMs: number): number {
  if (lockMs > LOCK_TARGET_MS) return Math.max(MIN_ROWS, Math.floor(rows / 2));
  return lockMs < LOCK_TARGET_MS / 2 ? Math.min(MAX_ROWS, Math.ceil(rows * 1.25)) : rows;
}

function waitingFor(database: DatabaseSync, mode: 'on' | 'back'): string | undefined {
  const walMb = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
  if (walMb > MAX_WAL_MB) return 'wal';
  // Вперёд перенос сам освобождает место, ему хватает запаса под WAL; обратно файл растёт.
  const full = mode === 'back' ? freeSpaceCritical(database) : !hasRoomMb(database, 0);
  return full ? 'disk' : undefined;
}

/** Прибавились ли строки текстов с прошлого вызова. */
function textWatcher(database: DatabaseSync): () => boolean {
  const last = database.prepare('SELECT max(rowid) AS rowid FROM vacancy_pool_text');
  let seen: number | null | undefined;
  return () => {
    const { rowid } = last.get() as { rowid: number | null };
    const grown = seen !== undefined && rowid !== seen;
    seen = rowid;
    return grown;
  };
}

const isBusy = (error: unknown): boolean =>
  error instanceof Error && /locked|busy/iu.test(error.message);

/** Одна порция; возвращает паузу до следующей, `undefined` — перенос закончен. */
function createStep(
  database: DatabaseSync,
  mode: 'on' | 'back',
  log: MatchRowMoveLog,
  waiting: () => string | undefined,
): () => number | undefined {
  let ready: { readonly move: MatchRowMove; readonly textsGrow: () => boolean } | undefined;
  let rows = FIRST_ROWS;
  let steps = 0;
  const prepare = () => {
    // Триггеры фактов должны читать обе таблицы раньше, чем строки начнут переезжать.
    ensureMatchFacts(database);
    return { move: createMatchRowMove(database, mode), textsGrow: textWatcher(database) };
  };
  return () => {
    if (!isMatchFactsReady(database)) {
      log.info({ mode, reason: 'facts' }, 'match-row-move-waiting');
      return WAIT_MS;
    }
    ready ??= prepare();
    const reason = waiting();
    if (reason) {
      ready.move.touch();
      log.info({ mode, reason }, 'match-row-move-waiting');
      return WAIT_MS;
    }
    const { state, lockMs, leftover } = ready.move.step(rows);
    steps += 1;
    const details = { mode, ...state, rows, lockMs: Math.round(lockMs), steps };
    if (state.done) {
      if (leftover) log.error(details, 'match-row-move-leftover');
      log.info(details, 'match-row-move-done');
      return undefined;
    }
    if (steps % REPORT_EVERY_STEPS === 0) log.info(details, 'match-row-move-progress');
    rows = nextRows(rows, lockMs);
    return ready.textsGrow() ? PAUSE_BESIDE_TEXTS_MS : PAUSE_MS;
  };
}

export function scheduleMatchRowMove(
  database: DatabaseSync,
  mode: MatchRowMoveMode,
  log: MatchRowMoveLog,
  options: MatchRowMoveOptions = {},
): () => void {
  if (mode === 'off') return () => undefined;
  const waiting = options.waiting ?? (() => waitingFor(database, mode));
  const step = createStep(database, mode, log, waiting);
  let timer: NodeJS.Timeout | undefined;
  let pause = PAUSE_MS;
  const plan = (ms: number): void => {
    timer = setTimeout(run, ms);
    timer.unref();
  };
  function run(): void {
    try {
      const next = step();
      if (next === undefined) return;
      pause = next;
    } catch (error: unknown) {
      const busy = isBusy(error);
      pause = busy ? Math.min(MAX_PAUSE_MS, pause * 2) : MAX_PAUSE_MS;
      log.error(
        { mode, errorName: error instanceof Error ? error.name : 'UnknownError', busy, pause },
        'match-row-move-failed',
      );
    }
    plan(pause);
  }
  plan(FIRST_STEP_MS);
  return () => clearTimeout(timer);
}
