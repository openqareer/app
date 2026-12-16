/** B878: доска за доской с паузой; пройдя все, ждёт сутки. */
import type { DatabaseSync } from 'node:sqlite';
import { createHeadRecheck, type HeadRecheckDeps, type HeadRecheckMode } from './headRecheck';

const BETWEEN_BOARDS_MS = 20_000;
const BETWEEN_PASSES_MS = 24 * 60 * 60_000;
const FIRST_STEP_MS = 15 * 60_000;

export function scheduleHeadRecheck(
  database: DatabaseSync,
  mode: HeadRecheckMode,
  deps: HeadRecheckDeps,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
): void {
  if (mode === 'off') return;
  const recheck = createHeadRecheck(database, mode, deps);
  const run = async (): Promise<void> => {
    let delay = BETWEEN_BOARDS_MS;
    try {
      const { passFinished, ...tally } = await recheck.step();
      if (passFinished) {
        log.info({ mode, ...tally }, 'head-recheck-pass');
        delay = BETWEEN_PASSES_MS;
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'head-recheck-failed');
      delay = BETWEEN_PASSES_MS / 24;
    }
    setTimeout(() => void run(), delay).unref();
  };
  setTimeout(() => void run(), FIRST_STEP_MS).unref();
}
