/**
 * B907: источники, читавшие сайт чужой компании, перестают это делать, а их вакансии получают
 * имя хозяина на прежней странице. `OPENQAREER_FOREIGN_SOURCES`: `off` (по умолчанию) ничего,
 * `count` считает без записи, `on` пишет по 20 карточек в минуту, `back` возвращает по журналу.
 */
import type { DatabaseSync } from 'node:sqlite';
import { readDiskCapacity } from '../diskCapacity';
import { CRITICAL_FREE_MB, hasWriteRoomMb } from '../diskGuard';
import { createLoopGate } from '../loopGate';
import { createWalGate } from '../textFillGuard';
import { FOREIGN_SOURCES, type ForeignSource } from './foreignSourceList';
import { revertForeignSourcesStep } from './foreignSourceRevert';
import { countForeignSources, foreignSourcesStep } from './foreignSourceStep';

export type ForeignSourcesMode = 'off' | 'count' | 'on' | 'back';

export function foreignSourcesMode(value: string | undefined): ForeignSourcesMode {
  return value === 'count' || value === 'on' || value === 'back' ? value : 'off';
}

const FIRST_STEP_MS = 5 * 60_000;
const BETWEEN_STEPS_MS = 60_000;
/** Карточки, чья верная запись ещё не прочитана, ждут следующего захода. */
const REST_MS = 6 * 3_600_000;

type Log = {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
};

export interface ForeignSourcesTickInput {
  readonly database: DatabaseSync;
  readonly mode: Exclude<ForeignSourcesMode, 'off'>;
  readonly list: readonly ForeignSource[];
  readonly log: Log;
  /** Копия карточек движка в памяти записала бы прежнее имя назад. */
  readonly dropClusterSnapshot: () => void;
}

/** Один такт; `true` значит, что работа ещё есть. */
export function runForeignSourcesTick(input: ForeignSourcesTickInput): boolean {
  const { database, mode, list, log } = input;
  if (mode === 'count') {
    log.info({ mode, ...countForeignSources(database, list) }, 'foreign-sources-count');
    return false;
  }
  if (mode === 'back') {
    const result = revertForeignSourcesStep(database);
    if (result.restored > 0) input.dropClusterSnapshot();
    log.info({ mode, ...result }, 'foreign-sources-reverted');
    return result.left > 0;
  }
  const result = foreignSourcesStep(database, list);
  if (result.renamed + result.kept > 0) input.dropClusterSnapshot();
  log.info({ mode, ...result }, 'foreign-sources-step');
  return result.left > 0;
}

export function scheduleForeignSources(
  input: Omit<ForeignSourcesTickInput, 'mode' | 'list'> & { readonly mode: ForeignSourcesMode },
): void {
  const { database, mode, log } = input;
  if (mode === 'off') return;
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  const run = (): void => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      const ready = walOpen(wal) && hasWriteRoomMb(database, CRITICAL_FREE_MB) && loopFree();
      if (ready && !runForeignSourcesTick({ ...input, mode, list: FOREIGN_SOURCES }))
        delay = REST_MS;
    } catch (error: unknown) {
      log.error({ mode, message: (error as Error).message }, 'foreign-sources-failed');
      delay = REST_MS;
    }
    setTimeout(run, delay).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
