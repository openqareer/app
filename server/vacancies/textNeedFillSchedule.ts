/**
 * B891: заполнение очереди «текст нужен» своим шагом обслуживания, не зависящим от такта сбора.
 * Окно за окном с паузой: работа не больше `MAX_DUTY` времени цикла; при большом WAL и на время
 * переноса строк базы (B878) шаг стоит.
 */
import type { DatabaseSync } from 'node:sqlite';
import { readDiskCapacity } from './diskCapacity';
import { LATE_TEXT_FAMILIES } from './detailTextSources';
import { matchMoveHoldsFill } from './matchMoveGate';
import { createTextNeedFamilyFill } from './textNeedFamilyFill';
import { createTextNeedFill, type TextNeedSlice } from './textNeedQueue';
import { createWalGate } from './textFillGuard';

/** Доля времени цикла, которую занимает заполнение: пауза после шага = работа × (1 / доля − 1). */
export const MAX_DUTY = 0.05;
const MIN_PAUSE_MS = 500;
const AFTER_FAILURE_MS = 10 * 60_000;
const WAL_RETRY_MS = 60_000;
const FIRST_STEP_MS = 60_000;
const REPORT_EVERY_STEPS = 500;

export function pauseAfter(workMs: number): number {
  return Math.max(MIN_PAUSE_MS, Math.ceil(workMs * (1 / MAX_DUTY - 1)));
}

function immediate(database: DatabaseSync): (operation: () => void) => void {
  return (operation) => {
    database.exec('BEGIN IMMEDIATE');
    try {
      operation();
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  };
}

interface FillLog {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
}

/** B886: сначала площадки с новым чтецом, затем общий проход со своего места. */
export function createPasses(
  database: DatabaseSync,
): () => TextNeedSlice & { readonly pass: 'families' | 'all' } {
  const families = createTextNeedFamilyFill(database, immediate(database), LATE_TEXT_FAMILIES);
  const all = createTextNeedFill(database, immediate(database));
  let familiesDone = false;
  return () => {
    if (familiesDone) return { ...all(), pass: 'all' };
    const slice = families();
    familiesDone = slice.done;
    return { ...slice, done: false, pass: 'families' };
  };
}

export function scheduleTextNeedFill(database: DatabaseSync, log: FillLog): void {
  const fill = createPasses(database);
  const walOpen = createWalGate();
  let waiting = false;
  let steps = 0;
  let checked = 0;
  let queued = 0;
  const run = (): void => {
    let delay = MIN_PAUSE_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      const moving = matchMoveHoldsFill(database);
      if (!walOpen(wal) || moving) {
        if (!waiting) log.info({ walSizeMb: wal, moving }, 'text-need-fill-waiting');
        waiting = true;
        delay = WAL_RETRY_MS;
      } else {
        waiting = false;
        const startedAt = performance.now();
        const slice = fill();
        const workMs = performance.now() - startedAt;
        steps += 1;
        checked += slice.checked;
        queued += slice.queued;
        if (slice.done || steps % REPORT_EVERY_STEPS === 0)
          log.info(
            {
              pass: slice.pass,
              steps,
              checked,
              queued,
              done: slice.done,
              workMs: Math.round(workMs),
            },
            'text-need-fill-progress',
          );
        if (slice.done) return;
        delay = pauseAfter(workMs);
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'text-need-fill-failed');
      delay = AFTER_FAILURE_MS;
    }
    setTimeout(run, delay).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
