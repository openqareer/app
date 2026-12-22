import { DatabaseSync } from 'node:sqlite';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';

/** До какого времени не читать карточки hh и сколько отказов подряд было. */
export interface HhTextPauseState {
  readonly until: number;
  readonly streak: number;
}

export interface HhTextPauseStore {
  load(): HhTextPauseState | undefined;
  save(state: HhTextPauseState): void;
}

function isPauseState(value: unknown): value is HhTextPauseState {
  const state = value as Partial<HhTextPauseState> | null;
  return Number.isFinite(state?.until) && Number.isFinite(state?.streak);
}

function warn(action: 'load' | 'save', error: unknown): void {
  const errorName = error instanceof Error ? error.name : 'unknown';
  console.warn(JSON.stringify({ event: 'hh-text-pause-failed', action, errorName }));
}

/**
 * B901: пауза после отказа жила в памяти, и после каждой выкатки мы стучались к hh заново.
 * Занятая или недоступная база не должна ронять чтение: тогда пауза остаётся в памяти.
 */
export function createHhTextPauseStore(databasePath: string): HhTextPauseStore {
  let cursor: PassCursor<HhTextPauseState> | undefined;
  const open = (): PassCursor<HhTextPauseState> => {
    if (cursor) return cursor;
    const database = new DatabaseSync(databasePath);
    applySqliteBusyTimeout(database);
    cursor = createPassCursor(database, {
      name: 'hh-text-pause',
      version: '1',
      accepts: isPauseState,
    });
    return cursor;
  };
  return {
    load: () => {
      try {
        return open().load();
      } catch (error: unknown) {
        warn('load', error);
        return undefined;
      }
    },
    save: (state) => {
      try {
        open().save(state);
      } catch (error: unknown) {
        warn('save', error);
      }
    },
  };
}
