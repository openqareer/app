import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import type { VacancyLink } from '../vacancyPoolStore';

/** Начала двух полных чтений, не увидевших вакансию, разнесены хотя бы на столько. */
export const MISSED_AGAIN_AFTER_MS = 60 * 60 * 1000;

interface Missed {
  /** Начало первого полного чтения без этой вакансии. */
  readonly at: number;
  readonly url: string;
  /** Не найдена дважды подряд — пора спросить карточку. */
  readonly due: boolean;
}

export interface WalkMarks {
  readonly once: number;
  readonly due: number;
}

export interface MissedStore {
  /** Пометки по итогу полного чтения; увиденные и уже снятые из них выходят. */
  finishWalk(startedMs: number, live: readonly VacancyLink[], seen: ReadonlySet<string>): WalkMarks;
  due(): readonly VacancyLink[];
  /** Карточка ответила: открыта или снята — пометка больше не нужна. */
  settle(ids: readonly string[]): void;
}

export function missedStore(path?: string): MissedStore {
  let entries = load(path);
  const save = (): void => {
    if (!path) return;
    try {
      writeFileSync(`${path}.tmp`, JSON.stringify(Object.fromEntries(entries)));
      renameSync(`${path}.tmp`, path);
    } catch (error) {
      console.warn(JSON.stringify({ event: 'feed_missed_unsaved', error: String(error) }));
    }
  };
  return {
    finishWalk(startedMs, live, seen) {
      const next = new Map<string, Missed>();
      let due = 0;
      for (const { id, url } of live) {
        if (seen.has(id)) continue;
        const first = entries.get(id);
        const at = first?.at ?? startedMs;
        const again = first !== undefined && startedMs - at >= MISSED_AGAIN_AFTER_MS;
        const entry = { at, url, due: again || first?.due === true };
        if (entry.due) due += 1;
        next.set(id, entry);
      }
      entries = next;
      save();
      return { once: next.size - due, due };
    },
    due: () => [...entries].filter(([, entry]) => entry.due).map(([id, { url }]) => ({ id, url })),
    settle(ids) {
      let changed = false;
      for (const id of ids) changed = entries.delete(id) || changed;
      if (changed) save();
    },
  };
}

function load(path: string | undefined): Map<string, Missed> {
  if (!path) return new Map();
  try {
    return new Map(Object.entries(JSON.parse(readFileSync(path, 'utf8')) as object));
  } catch {
    // Нет файла или он испорчен — пометки набираются заново: снятие откладывается, не ускоряется.
    return new Map();
  }
}

let current = missedStore();

export function useMissedFile(databasePath: string): void {
  if (databasePath !== ':memory:') current = missedStore(`${databasePath}.feed-missed.json`);
}

/** Общее хранилище процесса: файл подключается позже, чем создаётся обход. */
export const sharedMissedStore: MissedStore = {
  finishWalk: (...args) => current.finishWalk(...args),
  due: () => current.due(),
  settle: (ids) => current.settle(ids),
};
