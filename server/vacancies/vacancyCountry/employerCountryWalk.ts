/**
 * B901: позиция и счётчики прохода по странам работодателей. Проход не укладывался между
 * перезапусками, начинался заново и держал за собой длинные задания очереди (прод 22.12).
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../../maintenance/passCursor';

export interface SavedSize {
  readonly bytes: number;
  readonly ms: number;
}

/** Работодатель → страна → сколько вакансий. */
export type EmployerCounts = Map<string, Map<string, number>>;

interface Saved {
  readonly scan: number;
  readonly from: number;
  readonly counts: ReadonlyArray<[string, ReadonlyArray<[string, number]>]>;
}

/** `null` — проход закончен, продолжать нечего. */
function isSaved(value: unknown): value is Saved | null {
  if (value === null) return true;
  const saved = value as Partial<Saved> | undefined;
  return (
    typeof saved?.scan === 'number' && typeof saved.from === 'number' && Array.isArray(saved.counts)
  );
}

export function openEmployerWalk(database: DatabaseSync) {
  const store = createPassCursor<Saved | null>(database, {
    name: 'employer-countries',
    version: '1',
    accepts: isSaved,
  });
  const saved = store.load();
  const counts: EmployerCounts = new Map(
    saved?.counts.map(([employer, known]) => [employer, new Map(known)]),
  );
  return {
    scan: saved?.scan ?? 0,
    from: saved?.from ?? 0,
    counts,
    save: (scan: number, from: number): SavedSize => {
      const startedAt = performance.now();
      const rows = [...counts].map(([employer, known]): [string, Array<[string, number]>] => [
        employer,
        [...known],
      ]);
      store.save({ scan, from, counts: rows });
      const ms = Math.round(performance.now() - startedAt);
      const { bytes } = database
        .prepare(
          "SELECT octet_length(value) AS bytes FROM maintenance_cursors WHERE name = 'employer-countries'",
        )
        .get() as { bytes: number };
      return { bytes, ms };
    },
    finish: (): void => store.save(null),
  };
}
