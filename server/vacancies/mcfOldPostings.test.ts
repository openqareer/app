import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { sharedMissedStore } from './freehire/missedStore';
import { myCareersFutureParts } from './freehire/myCareersFutureFeed';
import { fileWalkStore, memoryWalkStore } from './freehire/walkStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { createMyCareersFutureCardProbe } from './platforms/myCareersFutureCard';
import { confirmsLiveness, isConfirmingPlatform } from './poolLiveness';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { checkUnseenLinks, UnseenLinkWalk } from './unseenLinkCheck';
import { createClusterFromVacancy } from './vacancyDeduplicator';
import { freshnessWindow } from './vacancyPoolQuery';

const ID = 'src-fh-mycareersfuture';
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const stores: SqliteVacancyPoolStore[] = [];
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  stores.splice(0).forEach((store) => store.close());
});

function vacancy(n: number, ageDays: number): UnifiedVacancy {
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
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date(Date.now() - ageDays * DAY).toISOString(),
    status: 'active',
  };
}

/** `readings` — что площадка называет в очередном чтении порциями. */
function setup(readings: UnifiedVacancy[][]) {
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
      const vacancies = readings[round++]!;
      return {
        vacancies: [],
        partial: true,
        parts: async function* () {
          yield { vacancies, commit: () => undefined };
          return {
            complete: true,
            startedMs: Date.now(),
            seen: new Set(vacancies.map(({ id }) => id)),
          };
        },
      };
    },
  });
  return { engine, pool };
}

const visible = (pool: SqliteVacancyPoolStore) => pool.loadVacancies(freshnessWindow());

describe('MyCareersFuture: возраст не прячет открытую вакансию', () => {
  it('45 дней от публикации, есть в списке — принята и видна с настоящей датой', async () => {
    const old = vacancy(1, 45);
    const { engine, pool } = setup([[old, vacancy(2, 1)]]);

    expect(await engine.syncSource(ID)).toMatchObject({ kept: 2 });

    const stored = visible(pool).find(({ id }) => id === old.id);
    expect(stored?.publishedAt).toBe(old.publishedAt);
  });

  it('«новой» не считается: первый раз увиденной значится дата публикации', () => {
    const old = vacancy(1, 45);
    expect(createClusterFromVacancy(old).firstObservedAt).toBe(old.publishedAt);
  });

  it('держится своим обходом, но общей площадкой с проверкой ссылок не становится', () => {
    expect(confirmsLiveness(ID)).toBe(true);
    expect(isConfirmingPlatform(ID)).toBe(false);
  });

  it('пропала из двух обходов и карточка закрыта — снята', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const kept = Array.from({ length: 60 }, (_, i) => vacancy(i + 2, 1));
    const old = vacancy(1, 45);
    const { engine, pool } = setup([[old, ...kept], kept, kept]);
    await engine.syncSource(ID);
    vi.setSystemTime(Date.now() + 2 * HOUR);
    await engine.syncSource(ID);
    vi.setSystemTime(Date.now() + 2 * HOUR);
    await engine.syncSource(ID);
    expect(visible(pool).map(({ id }) => id)).toContain(old.id);
    expect(sharedMissedStore.due().map(({ id }) => id)).toEqual([old.id]);

    const card = createMyCareersFutureCardProbe({
      fetchImpl: (async () =>
        new Response(JSON.stringify({ status: { jobStatus: 'Closed' } }))) as typeof fetch,
    });
    await checkUnseenLinks(
      pool,
      async () => ({ error: 'страницу не спрашиваем' }),
      [ID],
      new UnseenLinkWalk(0, () => 0, undefined, sharedMissedStore),
      Date.now() + DAY,
      undefined,
      card,
    );
    expect(visible(pool).map(({ id }) => id)).not.toContain(old.id);
  });

  it('порции выключены — прежнее правило 30 дней', async () => {
    vi.stubEnv('OPENQAREER_MCF_PARTS', 'off');
    expect(confirmsLiveness(ID)).toBe(false);
    const { engine } = setup([[vacancy(1, 45), vacancy(2, 1)]]);
    expect(await engine.syncSource(ID)).toMatchObject({ kept: 1 });
  });
});

describe('доверенного полного обхода давно не было', () => {
  const emptyList = {
    getJson: async () => ({ total: 100, results: [] }),
    pause: async () => undefined,
  };
  async function read(store: ReturnType<typeof memoryWalkStore>, nowMs: number) {
    const parts = myCareersFutureParts({} as never, {
      store,
      now: () => nowMs,
      client: emptyList as never,
    });
    while (!(await parts.next()).done) {
      // порций нет
    }
  }
  const stale = (warn: ReturnType<typeof vi.spyOn>) =>
    warn.mock.calls.filter((call: unknown[]) => String(call[0]).includes('feed_walk_untrusted'));

  it('через неделю пишет строку с датой последнего', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const store = memoryWalkStore();
    store.noteTrust({ atMs: 0, walked: true });
    await read(store, 6 * DAY);
    expect(stale(warn)).toHaveLength(0);
    await read(store, 8 * DAY);
    expect(String(stale(warn)[0]![0])).toContain('"lastTrustedAt":"1970-01-01T00:00:00.000Z"');
  });

  it('ни одного не было — срок идёт с первого чтения, отметка переживает перезапуск', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const dir = mkdtempSync(join(tmpdir(), 'mcf-trust-'));
    try {
      const path = join(dir, 'walk.json');
      await read(fileWalkStore(path), 0);
      await read(fileWalkStore(path), 8 * DAY);
      expect(String(stale(warn)[0]![0])).toContain('"lastTrustedAt":null');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
