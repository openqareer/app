/** B878: из каких дней снятия и с каких площадок набраны удаляемые; одинаково в `dry` и `on`. */
import { addExample, NO_EXAMPLES, pickExamples, type ExampleSample } from './expiredPurgeExamples';
import { platformOfSource, topPlatforms } from './pruneTally';

const DAY_EXAMPLES = 3;

interface DayRemoved {
  readonly removed: number;
  readonly sample: ExampleSample;
}

export interface RemovedBreakdown {
  /** Ключ — день снятия UTC. */
  readonly byDay: Readonly<Record<string, DayRemoved>>;
  readonly byPlatform: Readonly<Record<string, number>>;
}

export interface BreakdownReport {
  readonly byDay: Readonly<Record<string, { removed: number; examples: readonly string[] }>>;
  readonly byPlatform: Readonly<Record<string, number>>;
}

export const NO_BREAKDOWN: RemovedBreakdown = { byDay: {}, byPlatform: {} };

export function addRemoved(
  { byDay, byPlatform }: RemovedBreakdown,
  { expiredAt, sourceId }: { readonly expiredAt: string; readonly sourceId: string },
  example: string,
): RemovedBreakdown {
  const day = expiredAt.slice(0, 10);
  const platform = platformOfSource(sourceId);
  const { removed, sample } = byDay[day] ?? { removed: 0, sample: NO_EXAMPLES };
  return {
    byDay: {
      ...byDay,
      [day]: { removed: removed + 1, sample: addExample(sample, removed, example, DAY_EXAMPLES) },
    },
    byPlatform: { ...byPlatform, [platform]: (byPlatform[platform] ?? 0) + 1 },
  };
}

export function reportBreakdown({ byDay, byPlatform }: RemovedBreakdown): BreakdownReport {
  const days = Object.entries(byDay).sort(([left], [right]) => left.localeCompare(right));
  return {
    byDay: Object.fromEntries(
      days.map(([day, { removed, sample }]) => [
        day,
        { removed, examples: pickExamples(sample, DAY_EXAMPLES) },
      ]),
    ),
    byPlatform: topPlatforms(new Map(Object.entries(byPlatform))),
  };
}
