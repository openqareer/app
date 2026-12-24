/** B878: порция уплотнения за порцией с паузой, пока не пройден весь пул. */
import type { DatabaseSync } from 'node:sqlite';
import { walPressureHigh } from '../maintenance/walPressure';
import { readDiskCapacity } from './diskCapacity';
import { freelistMb, hasRoomMb } from './diskGuard';
import { nextRows } from './matchRowMoveSchedule';
import { createPoolCompact, PoolCompactStopError, type PoolCompactMode } from './poolCompact';
import { createWalGate } from './textFillGuard';

const FIRST_STEP_MS = 3 * 60_000;
const PAUSE_MS = 1_000;
const WAIT_MS = 30_000;
const AFTER_FAILURE_MS = 60_000;
/**
 * Пауза обслуживания снимается при WAL ниже 768 МБ (`walPressure`), уплотнение встаёт раньше и
 * возвращается ниже 500 МБ. Копия базы держит чтение, WAL растёт, и уплотнение ждёт её конца.
 */
const WAL_STOP_MB = 700;
const WAL_RESUME_MB = 500;
const FIRST_ROWS = 50;
const COUNT_ROWS = 2_000;
const REPORT_EVERY_STEPS = 500;

export interface PoolCompactLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

export interface PoolCompactOptions {
  /** Почему порция откладывается; `undefined` — можно. */
  readonly waiting?: () => string | undefined;
}

function guards(database: DatabaseSync): () => string | undefined {
  const walOpen = createWalGate(WAL_STOP_MB, WAL_RESUME_MB);
  return () => {
    if (database.isTransaction) return 'transaction';
    const walMb = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
    if (!walOpen(walMb) || walPressureHigh()) return 'wal';
    // Уплотнение само освобождает место, ему хватает запаса под WAL.
    return hasRoomMb(database, 0) ? undefined : 'disk';
  };
}

/** Одна порция; возвращает паузу до следующей, `undefined` — пул пройден. */
function createStep(
  database: DatabaseSync,
  mode: Exclude<PoolCompactMode, 'off'>,
  log: PoolCompactLog,
  waiting: () => string | undefined,
): () => number | undefined {
  const compact = createPoolCompact(database, mode);
  let rows = mode === 'on' ? FIRST_ROWS : COUNT_ROWS;
  let steps = 0;
  let maxLockMs = 0;
  let waitedFor: string | undefined;
  return () => {
    const reason = waiting();
    if (reason && reason !== waitedFor) log.info({ mode, reason }, 'pool-compact-waiting');
    waitedFor = reason;
    if (reason) return WAIT_MS;
    const { state, lockMs } = compact.step(rows);
    steps += 1;
    maxLockMs = Math.max(maxLockMs, lockMs);
    if (state.done || steps % REPORT_EVERY_STEPS === 0) {
      const details = { mode, ...state, portion: rows, maxLockMs: Math.round(maxLockMs), steps };
      const message = state.done ? 'pool-compact-done' : 'pool-compact-progress';
      log.info({ ...details, freelistMb: freelistMb(database) }, message);
      maxLockMs = 0;
    }
    if (state.done) return undefined;
    if (mode === 'on') rows = nextRows(rows, lockMs);
    return PAUSE_MS;
  };
}

export function schedulePoolCompact(
  database: DatabaseSync,
  mode: PoolCompactMode,
  log: PoolCompactLog,
  options: PoolCompactOptions = {},
): () => void {
  if (mode === 'off') return () => undefined;
  const step = createStep(database, mode, log, options.waiting ?? guards(database));
  let timer: NodeJS.Timeout;
  const plan = (ms: number): void => {
    timer = setTimeout(run, ms);
    timer.unref();
  };
  function run(): void {
    try {
      const next = step();
      if (next !== undefined) plan(next);
    } catch (error: unknown) {
      if (error instanceof PoolCompactStopError) {
        // Порция откатана; дальше — только после разбора.
        log.error({ mode, reason: error.reason, after: error.after }, 'pool-compact-stopped');
        return;
      }
      const { name, message } = error as Error;
      log.error(
        { mode, errorName: name, busy: /locked|busy/iu.test(message) },
        'pool-compact-failed',
      );
      plan(AFTER_FAILURE_MS);
    }
  }
  plan(FIRST_STEP_MS);
  return () => clearTimeout(timer);
}
