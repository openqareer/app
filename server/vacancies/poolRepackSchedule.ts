/** B878: окно за окном с паузой, пока не пройден весь пул. */
import type { DatabaseSync } from 'node:sqlite';
import { readDiskCapacity } from './diskCapacity';
import { createPoolRepack, type PoolRepackMode } from './poolRepack';

const BETWEEN_STEPS_MS = 1_000;
const AFTER_FAILURE_MS = 10 * 60_000;
const FIRST_STEP_MS = 10 * 60_000;
/**
 * Пережатие освобождает места больше, чем занимает пакет, но WAL растёт с записью:
 * при тесном диске или раздутом WAL оно ждёт, а не пишет.
 */
export const REPACK_MIN_FREE_MB = 3_000;
export const REPACK_MAX_WAL_MB = 900;
/** Раз в столько окон ход виден в журнале. */
const REPORT_EVERY_STEPS = 500;

export function schedulePoolRepack(
  database: DatabaseSync,
  mode: PoolRepackMode,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
): void {
  if (mode === 'off') return;
  const repack = createPoolRepack(database, mode);
  let steps = 0;
  const run = async (): Promise<void> => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const room = roomFor(database, mode);
      if (room.waiting) {
        log.info({ mode, ...room }, 'pool-repack-waiting');
        setTimeout(() => void run(), AFTER_FAILURE_MS).unref();
        return;
      }
      const tally = repack.step();
      steps += 1;
      if (tally.passFinished || steps % REPORT_EVERY_STEPS === 0)
        log.info({ mode, ...tally, ...freelist(database), ...room }, 'pool-repack-progress');
      if (tally.passFinished) return;
    } catch (error: unknown) {
      const { name, message } = error as Error;
      log.error({ errorName: name, busy: /locked|busy/iu.test(message) }, 'pool-repack-failed');
      delay = AFTER_FAILURE_MS;
    }
    setTimeout(() => void run(), delay).unref();
  };
  setTimeout(() => void run(), FIRST_STEP_MS).unref();
}

/** Свободные страницы внутри базы: их занимают новые записи, файл не растёт. */
function freelist(database: DatabaseSync): { freelistMb: number } {
  const count = database.prepare('PRAGMA freelist_count').get() as { freelist_count: number };
  const size = database.prepare('PRAGMA page_size').get() as { page_size: number };
  return { freelistMb: Math.round((count.freelist_count * size.page_size) / 1_048_576) };
}

function roomFor(database: DatabaseSync, mode: PoolRepackMode) {
  const disk = readDiskCapacity(database.location() ?? undefined);
  const diskFreeMb = disk?.diskFreeMb ?? Number.POSITIVE_INFINITY;
  const walSizeMb = disk?.walSizeMb ?? 0;
  const waiting =
    mode === 'on' && (diskFreeMb < REPACK_MIN_FREE_MB || walSizeMb > REPACK_MAX_WAL_MB);
  return { diskFreeMb: Number.isFinite(diskFreeMb) ? diskFreeMb : undefined, walSizeMb, waiting };
}
