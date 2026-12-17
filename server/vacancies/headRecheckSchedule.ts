/** B878: доска за доской с паузой; сутки между проходами помнит сам проход. */
import type { DatabaseSync } from 'node:sqlite';
import { createHeadRecheck, type HeadRecheckDeps, type HeadRecheckMode } from './headRecheck';

const BETWEEN_BOARDS_MS = 20_000;
const AFTER_FAILURE_MS = 60 * 60_000;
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
      const { passFinished, waitMs, ...tally } = await recheck.step();
      if (waitMs !== undefined) delay = waitMs;
      else if (passFinished) log.info({ mode, ...tally }, 'head-recheck-pass');
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'head-recheck-failed');
      delay = AFTER_FAILURE_MS;
    }
    setTimeout(() => void run(), delay).unref();
  };
  setTimeout(() => void run(), FIRST_STEP_MS).unref();
}
