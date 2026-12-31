/** B878: порция сжатия за порцией под ограничителями уплотнения; место обхода помнит база. */
import type { DatabaseSync } from 'node:sqlite';
import { runningHeavyJobs } from '../maintenance/persistedJobSchedule';
import { runAsStep } from '../maintenance/stallSteps';
import { readDiskCapacity } from '../vacancies/diskCapacity';
import { freelistMb } from '../vacancies/diskGuard';
import { isBusy, sqliteFailure } from '../vacancies/expiredPurgeFailure';
import { YIELD_TO } from '../vacancies/expiredPurgeSchedule';
import { nextRows } from '../vacancies/matchRowMoveSchedule';
import { compactGuards } from '../vacancies/poolCompactSchedule';
import type { StorePackMode } from './packedFields';
import {
  createStorePack,
  forgetFinishedStorePack,
  storePackTables,
  type StorePack,
  type StorePackActive,
  type StorePackState,
} from './storePack';

const FIRST_STEP_MS = 4 * 60_000;
const BETWEEN_STEPS_MS = 1_000;
const WAIT_MS = 30_000;
const AFTER_BUSY_MS = 5_000;
const AFTER_FAILURE_MS = 60 * 60_000;
const FIRST_ROWS = 50;
/** Без записи держит только цикл событий; объём порции ограничен байтами. */
const READ_ROWS = 1_000;
const REPORT_EVERY_STEPS = 500;
/**
 * Сколько должно остаться на самом диске. `on` освобождает страницы внутри базы, ему нужны 6 ГБ
 * ночной копии и до 1,8 ГБ WAL; `back` растит файл базы.
 */
const DISK_FLOOR_MB = { on: 8 * 1024, back: 12 * 1024 } as const;

interface StorePackLog {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
}

export interface StorePackScheduleOptions {
  /** Почему уступить сайту или остальному обслуживанию. */
  readonly load?: () => string | undefined;
}

function createWaiting(
  database: DatabaseSync,
  mode: StorePackActive,
  { load }: StorePackScheduleOptions,
): (pack: StorePack, state: StorePackState) => string | undefined {
  const guards = compactGuards(database, { load });
  return (pack, state) => {
    const heavy = YIELD_TO.find((job) => runningHeavyJobs().has(job));
    if (heavy) return heavy;
    const capacity = readDiskCapacity(database.location() ?? undefined);
    if (mode !== 'dry' && !state.measuring && capacity) {
      const starting = mode === 'back' && state.table === 0 && state.after === 0;
      // Свободные страницы базы займутся первыми, файл вырастет только на остаток.
      const growth = starting ? Math.max(0, pack.needMb() - freelistMb(database)) : 0;
      if (capacity.diskFreeMb - growth < DISK_FLOOR_MB[mode]) return 'disk';
    }
    return guards();
  };
}

const report = ({ done, measuring, table, after, tallies }: StorePackState) => ({
  done,
  measuring,
  table: storePackTables[table],
  after,
  tallies: Object.fromEntries(storePackTables.map((name, index) => [name, tallies[index]])),
});

/** Одна порция; возвращает паузу до следующей, `undefined` — проход закончен. */
function createRun(
  database: DatabaseSync,
  pack: StorePack,
  mode: StorePackActive,
  log: StorePackLog,
  waiting: ReturnType<typeof createWaiting>,
): () => number | undefined {
  let waitedFor: string | undefined;
  let limit = mode === 'dry' ? READ_ROWS : FIRST_ROWS;
  let steps = 0;
  let maxLockMs = 0;
  /** Сколько простояли и почему: по нему видно, успеет ли проход. */
  let waitedSec: Readonly<Record<string, number>> = {};
  const tell = (state: StorePackState, message: string): void =>
    log.info(
      {
        mode,
        ...report(state),
        steps,
        maxLockMs: Math.round(maxLockMs),
        waitedSec,
        needMb: pack.needMb(),
        freelistMb: freelistMb(database),
      },
      message,
    );
  tell(pack.state(), 'store-pack-start');
  return () => {
    const before = pack.state();
    if (before.done) return undefined;
    const reason = waiting(pack, before);
    if (reason && reason !== waitedFor)
      log.info({ mode, reason, needMb: pack.needMb() }, 'store-pack-waiting');
    waitedFor = reason;
    if (reason) {
      waitedSec = { ...waitedSec, [reason]: (waitedSec[reason] ?? 0) + WAIT_MS / 1_000 };
      return WAIT_MS;
    }
    const writes = mode !== 'dry' && !before.measuring;
    const { state, lockMs } = pack.step(writes ? limit : READ_ROWS);
    steps += 1;
    maxLockMs = Math.max(maxLockMs, lockMs);
    // Цель `nextRows` — 100 мс, здесь порции вдвое короче.
    if (writes) limit = nextRows(limit, lockMs * 2);
    if (state.done) tell(state, 'store-pack-done');
    else if (before.measuring && !state.measuring) tell(state, 'store-pack-measured');
    else if (steps % REPORT_EVERY_STEPS === 0) tell(state, 'store-pack-progress');
    return state.done ? undefined : BETWEEN_STEPS_MS;
  };
}

/** Возвращает остановку: после SIGTERM порция не начинается. */
export function scheduleStorePack(
  database: DatabaseSync,
  mode: StorePackMode,
  log: StorePackLog,
  options: StorePackScheduleOptions = {},
): () => void {
  if (mode === 'off') {
    try {
      forgetFinishedStorePack(database);
    } catch (error: unknown) {
      // Занятая база не должна уронить запуск обслуживания; забудет следующий запуск.
      log.error({ ...sqliteFailure(error) }, 'store-pack-forget-failed');
    }
    return () => undefined;
  }
  let next: (() => number | undefined) | undefined;
  let timer: NodeJS.Timeout;
  const run = (): void => {
    let delay: number | undefined;
    try {
      next ??= createRun(
        database,
        createStorePack(database, mode),
        mode,
        log,
        createWaiting(database, mode, options),
      );
      delay = next();
    } catch (error: unknown) {
      const failure = sqliteFailure(error);
      const busy = isBusy(failure);
      if (busy) log.info({ mode, ...failure }, 'store-pack-busy');
      else log.error({ mode, ...failure }, 'store-pack-failed');
      delay = busy ? AFTER_BUSY_MS : AFTER_FAILURE_MS;
    }
    if (delay !== undefined) plan(delay);
  };
  const plan = (ms: number): void => {
    timer = setTimeout(() => runAsStep('storePack', run), ms);
    timer.unref();
  };
  plan(FIRST_STEP_MS);
  return () => clearTimeout(timer);
}
