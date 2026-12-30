/** B878: порция уплотнения за порцией с паузой, пока не пройден весь пул. */
import { existsSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import { writeBriefly } from '../data/sqliteBriefLock';
import { runAsStep } from '../maintenance/stallSteps';
import { walPressureHigh } from '../maintenance/walPressure';
import { readDiskCapacity } from './diskCapacity';
import { freelistMb, hasRoomMb } from './diskGuard';
import { nextRows } from './matchRowMoveSchedule';
import {
  clearPoolCompactStop,
  createPoolCompact,
  PoolCompactStopError,
  type PoolCompact,
  type PoolCompactMode,
  type PoolCompactStop,
} from './poolCompact';
import { readCompactMemory, type CompactMemory } from './poolCompactMemory';
import { createWalGate } from './textFillGuard';

const FIRST_STEP_MS = 3 * 60_000;
const PAUSE_MS = 1_000;
const WAIT_MS = 30_000;
const AFTER_FAILURE_MS = 60_000;
/**
 * Пауза обслуживания снимается при WAL ниже 768 МБ (`walPressure`), уплотнение встаёт раньше и
 * возвращается ниже 500 МБ.
 */
const WAL_STOP_MB = 700;
const WAL_RESUME_MB = 500;
/** systemd держит этот каталог, пока идёт служба копии базы; обслуживанию он виден. */
export const BACKUP_CGROUP = '/sys/fs/cgroup/system.slice/openqareer-db-backup.service';
const SQLITE_BUSY = 5;
const SQLITE_LOCKED = 6;
/** На остановку службы systemd даёт 5 минут. */
const RELEASE_WITHIN_MS = 60_000;
const RELEASE_PAUSE_MS = 250;
const FIRST_ROWS = 50;
const COUNT_ROWS = 2_000;
const REPORT_EVERY_STEPS = 500;
/**
 * Дольше — предупреждение, решает человек. Два слота сайта живут вместе около минуты (145 выкаток
 * за трое суток до 25.12), с тёплым резервом (`openqareer-reserve-watch`) — около 11 минут.
 */
const LONG_PAUSE_MS: Readonly<Record<string, number>> = {
  deploy: 15 * 60_000,
  memory: 30 * 60_000,
};

export interface PoolCompactLog {
  info(details: Record<string, unknown>, message: string): void;
  warn(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

export interface PoolCompactOptions {
  /** Почему порция откладывается; `undefined` — можно. */
  readonly waiting?: () => string | undefined;
  readonly backupCgroup?: string;
  /** Почему уступить сайту или остальному обслуживанию. */
  readonly load?: () => string | undefined;
  readonly memory?: () => CompactMemory | undefined;
}

function errcodeOf(error: unknown): number | undefined {
  const { errcode } = error as { errcode?: unknown };
  return typeof errcode === 'number' ? errcode : undefined;
}

/** Младший байт расширенного кода — основной код SQLite. */
function isBusy(errcode: number | undefined): boolean {
  return errcode !== undefined && [SQLITE_BUSY, SQLITE_LOCKED].includes(errcode & 0xff);
}

function stopOf(error: unknown): PoolCompactStop {
  if (error instanceof PoolCompactStopError) return { reason: error.reason };
  const errcode = errcodeOf(error);
  return errcode === undefined ? { reason: 'other' } : { reason: 'sqlite', errcode };
}

/** Общие ограничители работ, которые сами освобождают место: уплотнение и чистка снятых (B878). */
export function compactGuards(
  database: DatabaseSync,
  { backupCgroup = BACKUP_CGROUP, load }: Pick<PoolCompactOptions, 'backupCgroup' | 'load'>,
): () => string | undefined {
  const walOpen = createWalGate(WAL_STOP_MB, WAL_RESUME_MB);
  return () => {
    if (database.isTransaction) return 'transaction';
    if (existsSync(backupCgroup)) return 'backup';
    const walMb = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
    if (!walOpen(walMb) || walPressureHigh()) return 'wal';
    // Уплотнение само освобождает место, ему хватает запаса под WAL.
    return hasRoomMb(database, 0) ? load?.() : 'disk';
  };
}

/** Начало и конец каждой паузы с памятью в этот миг: без неё рост вне кучи остаётся без причины. */
function createPauseLog(
  mode: PoolCompactMode,
  log: PoolCompactLog,
  memory: () => CompactMemory | undefined = readCompactMemory,
): (reason: string | undefined) => void {
  let pausedFor: string | undefined;
  let since = 0;
  let warned = false;
  const figures = () => memory() ?? { memoryUnread: true };
  const paused = () => ({
    mode,
    reason: pausedFor,
    pausedSec: Math.round((Date.now() - since) / 1_000),
    ...figures(),
  });
  return (reason) => {
    if (reason === pausedFor) {
      const limitMs = reason && LONG_PAUSE_MS[reason];
      if (warned || !limitMs || Date.now() - since <= limitMs) return;
      warned = true;
      log.warn(paused(), 'pool-compact-pause-long');
      return;
    }
    if (pausedFor) log.info(paused(), 'pool-compact-pause-over');
    if (reason) log.info({ mode, reason, ...figures() }, 'pool-compact-waiting');
    pausedFor = reason;
    since = Date.now();
    warned = false;
  };
}

/** Одна порция; возвращает паузу до следующей, `undefined` — пул пройден. */
function createStep(
  database: DatabaseSync,
  compact: PoolCompact,
  mode: Exclude<PoolCompactMode, 'off'>,
  log: PoolCompactLog,
  options: PoolCompactOptions,
): () => number | undefined {
  const waiting = options.waiting ?? compactGuards(database, options);
  const notePause = createPauseLog(mode, log, options.memory);
  let rows = mode === 'on' ? FIRST_ROWS : COUNT_ROWS;
  let steps = 0;
  let maxLockMs = 0;
  /** Сколько простояли и почему: по нему пересчитываются часы прохода. */
  let waitedSec: Readonly<Record<string, number>> = {};
  return () => {
    const reason = waiting();
    notePause(reason);
    if (reason) {
      waitedSec = { ...waitedSec, [reason]: (waitedSec[reason] ?? 0) + WAIT_MS / 1_000 };
      return WAIT_MS;
    }
    const { state, lockMs } = compact.step(rows);
    steps += 1;
    maxLockMs = Math.max(maxLockMs, lockMs);
    if (state.done || steps % REPORT_EVERY_STEPS === 0) {
      const details = {
        mode,
        ...state,
        portion: rows,
        maxLockMs: Math.round(maxLockMs),
        steps,
        waitedSec,
      };
      const message = state.done ? 'pool-compact-done' : 'pool-compact-progress';
      log.info({ ...details, freelistMb: freelistMb(database) }, message);
      maxLockMs = 0;
    }
    if (state.done) return undefined;
    if (mode === 'on') rows = nextRows(rows, lockMs);
    return PAUSE_MS;
  };
}

/** Испорченная база не читается, и место неизвестно. */
function positionOf(compact: PoolCompact | undefined): number | undefined {
  try {
    return compact?.state().after;
  } catch {
    return undefined;
  }
}

/** Отметка об остановке; на полном диске не ложится и повторяется отдельно от порций. */
function saveStop(compact: PoolCompact | undefined, stopped: PoolCompactStop): boolean {
  try {
    compact?.stop(stopped);
    return compact !== undefined;
  } catch {
    return false;
  }
}

/** Выключенное уплотнение снимает отметку; ошибка не должна мешать запуску обслуживания. */
function clearStop(database: DatabaseSync, log: PoolCompactLog): void {
  try {
    clearPoolCompactStop(database);
  } catch (error: unknown) {
    log.error({ errcode: errcodeOf(error) }, 'pool-compact-clear-failed');
  }
}

/** Проход не отпущен прошлым запуском — служба упала: дальше только после запуска с `off` (B995). */
function openCompact(database: DatabaseSync, mode: Exclude<PoolCompactMode, 'off'>): PoolCompact {
  const compact = createPoolCompact(database, mode);
  if (compact.state().running) compact.stop({ reason: 'crash' });
  return compact;
}

/**
 * Первая попытка сразу, повторы — через цикл событий: базу может держать незаконченная транзакция
 * другого соединения этого же потока. Не отпустился — отметка остаётся: следующий запуск примет
 * это за падение и дождётся человека.
 */
async function releaseCompact(
  database: DatabaseSync,
  compact: PoolCompact | undefined,
  log: PoolCompactLog,
): Promise<void> {
  if (!compact) return;
  const deadline = Date.now() + RELEASE_WITHIN_MS;
  for (;;) {
    try {
      // В чужую незаконченную транзакцию отметку не пишем: её откат вернул бы и отметку.
      if (!database.isTransaction) {
        writeBriefly(database, () => compact.release());
        return;
      }
    } catch (error: unknown) {
      const errcode = errcodeOf(error);
      if (!isBusy(errcode)) return log.error({ errcode }, 'pool-compact-release-failed');
    }
    if (Date.now() >= deadline) return log.error({ busy: true }, 'pool-compact-release-failed');
    await new Promise((resolve) => setTimeout(resolve, RELEASE_PAUSE_MS));
  }
}

function startCompact(
  database: DatabaseSync,
  mode: Exclude<PoolCompactMode, 'off'>,
  log: PoolCompactLog,
  options: PoolCompactOptions,
): () => Promise<void> {
  let compact: PoolCompact | undefined;
  let step: (() => number | undefined) | undefined;
  let timer: NodeJS.Timeout;
  const plan = (ms: number, action: () => void): void => {
    timer = setTimeout(() => runAsStep('runPoolCompact', action), ms);
    timer.unref();
  };
  const keepStop = (reason: PoolCompactStop): boolean => {
    const saved = saveStop(compact, reason);
    if (!saved) plan(AFTER_FAILURE_MS, () => keepStop(reason));
    return saved;
  };
  /** Курсор открывается здесь, а не при запуске: занятая база не должна уронить обслуживание. */
  function next(): number | undefined {
    compact ??= openCompact(database, mode);
    const { after, stopped } = compact.state();
    if (stopped) {
      log.error({ mode, ...stopped, after, saved: true }, 'pool-compact-stopped');
      return undefined;
    }
    step ??= createStep(database, compact, mode, log, options);
    return step();
  }
  function run(): void {
    try {
      const pause = next();
      if (pause !== undefined) plan(pause, run);
    } catch (error: unknown) {
      const errcode = errcodeOf(error);
      if (isBusy(errcode)) {
        log.info({ mode, errcode }, 'pool-compact-busy');
        return plan(AFTER_FAILURE_MS, run);
      }
      // Порция откатана; дальше — только после разбора и запуска с `off`.
      const reason = stopOf(error);
      const saved = keepStop(reason);
      log.error({ mode, ...reason, after: positionOf(compact), saved }, 'pool-compact-stopped');
    }
  }
  plan(FIRST_STEP_MS, run);
  return () => {
    clearTimeout(timer);
    return releaseCompact(database, compact, log);
  };
}

export function schedulePoolCompact(
  database: DatabaseSync,
  mode: PoolCompactMode,
  log: PoolCompactLog,
  options: PoolCompactOptions = {},
): () => Promise<void> {
  if (mode !== 'off') return startCompact(database, mode, log, options);
  clearStop(database, log);
  return () => Promise.resolve();
}
