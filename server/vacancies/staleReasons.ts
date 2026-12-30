import type { LoopSlices } from './loopSlices';

/** Источник, не читанный дольше этого срока, считается застывшим. */
export const STALE_AFTER_MS = 7 * 24 * 60 * 60_000;

export interface StaleReason {
  readonly count: number;
  readonly example: string;
}

export type StaleTally = Readonly<Record<string, StaleReason>>;

interface PolledSource {
  readonly id: string;
  readonly enabled: boolean;
  readonly lastSyncAt?: string | undefined;
}

/**
 * B911: 24.12 около 20 тыс. источников не читались больше двух недель, и по журналу нельзя было
 * понять почему. Каждый застывший источник попадает в первую подходящую причину; не подошедшие ни
 * под одну идут в `other`. Только счёт для строки такта, выбор источников он не меняет.
 */
export async function tallyStaleReasons<T extends PolledSource>(
  sources: readonly T[],
  nowMs: number,
  reasons: readonly (readonly [string, (source: T) => boolean])[],
  slices: LoopSlices,
): Promise<StaleTally> {
  const tally = new Map<string, StaleReason>();
  await slices.forEach(sources, (source) => {
    if (!source.enabled || !source.lastSyncAt) return;
    if (!(nowMs - Date.parse(source.lastSyncAt) > STALE_AFTER_MS)) return;
    const name = reasons.find(([, applies]) => applies(source))?.[0] ?? 'other';
    const seen = tally.get(name);
    tally.set(name, { count: (seen?.count ?? 0) + 1, example: seen?.example ?? source.id });
  });
  return Object.fromEntries(tally);
}
