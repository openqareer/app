/** B878: окно за окном с паузой, пока не пройден весь пул. */
import type { DatabaseSync } from 'node:sqlite';
import { createPoolRepack, type PoolRepackMode } from './poolRepack';

const BETWEEN_STEPS_MS = 2_000;
const AFTER_FAILURE_MS = 10 * 60_000;
const FIRST_STEP_MS = 10 * 60_000;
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
      const tally = repack.step();
      steps += 1;
      if (tally.passFinished || steps % REPORT_EVERY_STEPS === 0)
        log.info({ mode, ...tally }, 'pool-repack-progress');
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
