/** B878: порция за порцией с паузой; пройдя пул, ждёт сутки. */
import { createExpiredPurge, type ExpiredPurgeMode } from './expiredPurge';
import { isBusy, purgeFailure } from './expiredPurgeFailure';
import type { DatabaseSync } from 'node:sqlite';

const BETWEEN_STEPS_MS = 2_000;
const BETWEEN_PASSES_MS = 24 * 60 * 60_000;
const AFTER_BUSY_MS = 60_000;
/** Старт обслуживания занят своими проходами; ждать дольше нельзя — выкатки перезапускают его часто. */
const FIRST_STEP_MS = 2 * 60_000;

export function scheduleExpiredPurge(
  database: DatabaseSync,
  mode: ExpiredPurgeMode,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
  peopleElsewhere = false,
): void {
  if (mode === 'off') return;
  const purge = createExpiredPurge(database, { mode, peopleElsewhere });
  const run = async (): Promise<void> => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const { passFinished, ...tally } = await purge.step();
      if (passFinished) {
        if (tally.missingTables.length > 0 || peopleElsewhere)
          log.error(
            { missingTables: tally.missingTables, peopleElsewhere },
            'expired-purge-references-incomplete',
          );
        log.info({ mode, ...tally }, 'expired-purge-pass');
        delay = BETWEEN_PASSES_MS;
      }
    } catch (error: unknown) {
      const { name, message } = error as Error;
      const failure = purgeFailure(error, purge.stage());
      log.error(
        { ...failure, reason: name === 'ExpiredPurgeRefused' ? message : undefined },
        'expired-purge-failed',
      );
      delay = isBusy(failure) ? AFTER_BUSY_MS : BETWEEN_PASSES_MS / 24;
    }
    setTimeout(() => void run(), delay).unref();
  };
  setTimeout(() => void run(), FIRST_STEP_MS).unref();
}
