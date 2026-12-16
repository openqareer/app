/** B878: порция за порцией с паузой; пройдя пул, ждёт сутки. */
import { createExpiredPurge, type ExpiredPurgeMode } from './expiredPurge';
import type { DatabaseSync } from 'node:sqlite';

const BETWEEN_STEPS_MS = 2_000;
const BETWEEN_PASSES_MS = 24 * 60 * 60_000;
/** Старт обслуживания занят своими проходами. */
const FIRST_STEP_MS = 10 * 60_000;

export function scheduleExpiredPurge(
  database: DatabaseSync,
  mode: ExpiredPurgeMode,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
): void {
  if (mode === 'off') return;
  const purge = createExpiredPurge(database, { mode });
  const run = async (): Promise<void> => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const { passFinished, ...tally } = await purge.step();
      if (passFinished) {
        log.info({ mode, ...tally }, 'expired-purge-pass');
        delay = BETWEEN_PASSES_MS;
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'expired-purge-failed');
      delay = BETWEEN_PASSES_MS / 24;
    }
    setTimeout(() => void run(), delay).unref();
  };
  setTimeout(() => void run(), FIRST_STEP_MS).unref();
}
