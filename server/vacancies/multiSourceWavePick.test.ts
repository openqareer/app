import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { emptySourceObservations } from './sourceHealthVerdict';
import { createLoopSlices, type LoopSlices } from './loopSlices';
import { sortByLaneOrder } from './syncWave';

/**
 * B761: ключ очереди, срок и здоровье источника считаются за волну один раз. Порядок выбора при
 * этом не меняется: отпечатки ниже сняты с кода до правки на том же наборе источников.
 */
const NOW = Date.parse('2026-12-25T06:00:00.000Z');
const HOUR_MS = 60 * 60_000;
const SINCE_MS = NOW - HOUR_MS;
const COUNT = 3_000;

/** mulberry32: набор одинаков в каждом прогоне. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function idOf(index: number): string {
  const kinds = ['src-company-site', 'src-company-li', 'src-fh-icims', 'ats-icims', 'ats-lever'];
  const kind = kinds[index % kinds.length]!;
  // Старый список и новая доска iCIMS с одним именем — двойники (B886).
  return `${kind}-s${kind.endsWith('icims') ? Math.floor(index / 5) : index}`;
}

function readAtOf(roll: number, next: () => number): string | undefined {
  if (roll < 0.05) return undefined;
  if (roll < 0.1) return 'не дата';
  // Целые часы дают много равных ключей: при равенстве держится порядок списка.
  return new Date(NOW - Math.floor(next() * 400) * HOUR_MS).toISOString();
}

function buildEngine(options: { sourceQueue: boolean; rereadSinceMs?: number }) {
  const next = random(761);
  const pool = new MemoryVacancyPoolStore();
  const sources = Array.from({ length: COUNT }, (_, index): VacancySourceConfig => {
    const id = idOf(index);
    const lastSyncAt = readAtOf(next(), next);
    const readMs = Date.parse(lastSyncAt ?? '');
    const items = next() < 0.4 ? 0 : Math.floor(next() * 50);
    const failures = next() < 0.2 ? 1 + Math.floor(next() * 3) : 0;
    const dead = next() < 0.15;
    if (lastSyncAt) {
      const readAtMs = Number.isNaN(readMs) ? null : readMs;
      pool.saveSourceState({
        sourceId: id,
        lastSyncAt,
        lastStatus: failures > 0 ? 'error' : 'healthy',
        itemsFoundTotal: items,
        itemsActiveTotal: items,
        ...(failures > 0 ? { lastErrorMessage: 'vacancy_source_unreachable: 500' } : {}),
        observations: {
          ...emptySourceObservations(),
          lastReadingAt: '2026-12-20T00:00:00.000Z',
          lastNonEmptyReadingAt: '2026-12-10T00:00:00.000Z',
          linkCheck: dead
            ? { checkedAt: lastSyncAt, open: 0, gone: 20, unknown: 0, checked: 20, sampledFrom: 20 }
            : null,
          schedule: {
            sourceId: id,
            consecutiveFailures: failures,
            lastAttemptAtMs: readAtMs,
            lastSuccessAtMs: failures > 0 ? null : readAtMs,
            lastStatusCode: failures > 0 ? 500 : 200,
            retryAfterUntilMs: null,
            hourlyRequestTimestamps: [],
            consecutiveUnchangedCount: 0,
            crawlDelaySeconds: null,
            robotsVerdict: 'allowed',
          },
        },
      });
    }
    const tier = ([1, 1, 2, 3] as const)[Math.floor(next() * 4)]!;
    return {
      id,
      name: id,
      type: next() < 0.002 ? 'hh_search' : 'career_site',
      enabled: next() > 0.03,
      targetUrl: `https://h${Math.floor(next() * 400)}.example/jobs`,
      refreshIntervalMinutes: 720,
      itemsFoundTotal: items,
      itemsActiveTotal: items,
      channelTier: tier,
      ...(lastSyncAt ? { lastSyncAt } : {}),
    };
  });
  return new MultiSourceVacancyEngine({
    sources,
    pool,
    recluster: { mode: 'off' },
    holdSource: ({ id }) => id.endsWith('7'),
    ...options,
  });
}

interface Picked {
  readonly companyLane: VacancySourceConfig[];
  readonly live: VacancySourceConfig[];
  readonly rechecks: VacancySourceConfig[];
}
interface WavePicker {
  readonly running: Map<string, Promise<unknown>>;
  pickDueSources(nowMs: number, slices: LoopSlices): Promise<Picked>;
  staleReasons(
    nowMs: number,
    taken: readonly VacancySourceConfig[],
    picked: Picked,
    slices: LoopSlices,
  ): Promise<Record<string, unknown>>;
}

/** Поток отдаётся после каждого куска: так на проде между кусками идут другие шаги. */
const restless = () => createLoopSlices({ sliceMs: 0 });

async function pickOf(options: Parameters<typeof buildEngine>[0]) {
  const engine = buildEngine(options) as unknown as WavePicker;
  const picked = await engine.pickDueSources(NOW, restless());
  const { companyLane, live, rechecks } = picked;
  const lanes = [companyLane, live, rechecks].map((lane) => lane.map(({ id }) => id));
  const taken = [...companyLane, ...live, ...rechecks];
  const stale = await engine.staleReasons(NOW, taken, picked, restless());
  const digest = createHash('sha256').update(JSON.stringify({ lanes, stale })).digest('hex');
  return { sizes: lanes.map((lane) => lane.length), stale, digest: digest.slice(0, 16) };
}

describe('B761 — ключи очереди считаются по разу', () => {
  it('порядок тот же, что при сравнении на лету: ярус, ключ, при равенстве место в списке', async () => {
    const next = random(12);
    const items = Array.from({ length: 5_000 }, (_, place) => ({
      place,
      tier: ([1, 2, 3] as const)[Math.floor(next() * 3)]!,
      at: Math.floor(next() * 40),
    }));
    const reads = new Map<number, number>();
    const sorted = await sortByLaneOrder(
      items,
      ({ tier }) => tier,
      ({ place, at }) => {
        reads.set(place, (reads.get(place) ?? 0) + 1);
        return at;
      },
      createLoopSlices(),
    );
    expect(sorted).toEqual(
      [...items].sort((left, right) => left.tier - right.tier || left.at - right.at),
    );
    expect(Math.max(...reads.values())).toBe(1);
  });
});

describe('B761 — выбор волны не меняется', () => {
  it.each([
    ['прежний порядок', { sourceQueue: false }, [288, 11, 1], 'd02bf210d9668426'],
    ['общая очередь', { sourceQueue: true }, [288, 11, 1], '6fb188e941b571bd'],
    [
      'общая очередь с перечитыванием',
      { sourceQueue: true, rereadSinceMs: SINCE_MS },
      [288, 11, 1],
      'b5bc824f60b47767',
    ],
  ])('%s', async (_name, options, sizes, digest) => {
    const picked = await pickOf(options);
    expect(picked.stale).toHaveProperty('dead');
    expect({ sizes: picked.sizes, digest: picked.digest }).toEqual({ sizes, digest });
  });

  it('опрос, закончившийся посреди выбора, второй раз не берётся', async () => {
    const engine = buildEngine({ sourceQueue: true }) as unknown as WavePicker;
    const usual = await engine.pickDueSources(NOW, restless());
    const busy = usual.companyLane[0]!.id;
    engine.running.set(busy, Promise.resolve());

    const picking = engine.pickDueSources(NOW, restless());
    engine.running.delete(busy);

    expect((await picking).companyLane.map(({ id }) => id)).not.toContain(busy);
  });
});
