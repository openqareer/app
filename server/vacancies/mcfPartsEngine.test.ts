import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { sharedWalkStore } from './freehire/walkStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const ID = 'src-fh-mycareersfuture';
const stores: SqliteVacancyPoolStore[] = [];
afterEach(() => {
  vi.useRealTimers();
  stores.splice(0).forEach((store) => store.close());
});

function vacancy(n: number): UnifiedVacancy {
  const at = new Date().toISOString();
  const url = `https://www.mycareersfuture.gov.sg/job/${n}`;
  return {
    id: `${ID}:${n}`,
    fingerprint: `fp-${n}`,
    title: `Engineer ${n}`,
    company: `Company ${n}`,
    description: 'A role',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: ID,
      sourceUrl: url,
      externalId: String(n),
      observedAt: at,
    },
    publishedAt: at,
    status: 'active',
  };
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => vacancy(from + i));

/** `reading` — порции очередного чтения; `complete: false` — список оборвался. */
function setup(readings: { parts: UnifiedVacancy[][]; complete: boolean }[]) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  stores.push(pool);
  let round = 0;
  const engine = new MultiSourceVacancyEngine({
    pool,
    recluster: { mode: 'keyed', batchSize: 500 },
    sources: [
      {
        id: ID,
        name: 'MyCareersFuture',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://www.mycareersfuture.gov.sg/',
        refreshIntervalMinutes: 1,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    fetcher: async () => {
      const reading = readings[round++]!;
      return {
        vacancies: [],
        partial: true,
        parts: async function* () {
          const seen = new Set<string>();
          for (const vacancies of reading.parts) {
            vacancies.forEach(({ id }) => seen.add(id));
            yield { vacancies, commit: () => undefined };
          }
          return { complete: reading.complete, startedMs: Date.now(), seen };
        },
      };
    },
  });
  return { engine, pool };
}

const live = (pool: SqliteVacancyPoolStore) => pool.loadSourceLinks(ID).length;

describe('MyCareersFuture порциями в движке', () => {
  it('пишет порции и ни одним пропуском не снимает', async () => {
    const { engine, pool } = setup([
      { parts: [range(0, 20), range(20, 30)], complete: true },
      { parts: [range(0, 20)], complete: true },
      { parts: [range(0, 20)], complete: false },
    ]);
    const first = await engine.syncSource(ID);
    expect(first).toMatchObject({ status: 'healthy', fetched: 30, kept: 30 });
    await engine.syncSource(ID);
    await engine.syncSource(ID);
    expect(live(pool)).toBe(30);
  });

  it('срок идёт от конца обхода, а не от начала', async () => {
    const { engine } = setup([{ parts: [range(0, 5)], complete: true }]);
    const startMs = Date.now() - 3 * 60 * 60 * 1000;
    await engine.syncSource(ID, undefined, startMs);
    const [source] = engine.getSources().filter((s) => s.id === ID);
    expect(Date.parse(source!.lastSyncAt!)).toBeGreaterThan(startMs);
  });
});

describe('отдых между обходами', () => {
  it('пока идёт отдых, плановый такт площадку не берёт; потом берёт', async () => {
    const day = { parts: [range(0, 5)], complete: true };
    const { engine } = setup([day, day]);
    const until = Date.now() + 24 * 60 * 60 * 1000;
    sharedWalkStore.restUntil(until);
    await engine.syncDue(until - 60_000);
    expect(await engine.sideReads()).toEqual([]);
    await engine.syncDue(until);
    expect(await engine.sideReads()).toHaveLength(1);
    sharedWalkStore.restUntil(0);
  });
});
