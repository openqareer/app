import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from '../multiSourceVacancyEngine';
import { closedSavedApplicationIds, savedVacancyStates } from '../savedVacancyStates';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from '../vacancyDeduplicator';
import type { AbsorbRedirectMode } from './absorbRedirects';

/** B959: у отклика и сохранённой вакансии карточку поглотили. Что видит кандидат. */
const AD = 'https://jobs.example.com/job/4460281';
const KEPT = 'cluster-src-a:kept';
const GONE = 'cluster-src-b:gone';

function vacancy(sourceId: string, externalId: string, title: string, url: string): UnifiedVacancy {
  const now = new Date().toISOString();
  return {
    id: `${sourceId}:${externalId}`,
    fingerprint: `fp-${externalId}`,
    title,
    company: 'Example',
    description: `${title}: build things`,
    requiredSkills: ['Go'],
    url,
    provenance: { sourceType: 'json_api', sourceId, sourceUrl: url, externalId, observedAt: now },
    publishedAt: now,
    status: 'active',
  };
}

const kept = vacancy('src-a', 'kept', 'Go Engineer', AD);
const sameAd = vacancy('src-b', 'gone', 'Go Engineer', `${AD}?utm_source=b`);
const otherJob = vacancy('src-b', 'gone', 'Head of Sales', 'https://jobs.example.com/job/4460999');

let pool: SqliteVacancyPoolStore | undefined;
afterEach(() => pool?.close());

function absorbed(mode: AbsorbRedirectMode, gone: UnifiedVacancy): MultiSourceVacancyEngine {
  pool = new SqliteVacancyPoolStore({ databasePath: ':memory:', absorbRedirects: { mode } });
  pool.replaceSourceSlice('src-a', [kept]);
  pool.replaceSourceSlice('src-b', [gone]);
  const cluster = createClusterFromVacancy(kept);
  pool.saveClusters([cluster, createClusterFromVacancy(gone)]);
  mergeVacancyIntoCluster(cluster, gone);
  pool.mergeClusters([{ kept: cluster, goneIds: [GONE] }]);
  return new MultiSourceVacancyEngine({ sources: [], pool, fetcher: async () => [] });
}

const context = { candidateLevel: undefined, regions: [], getTitleParse: () => undefined };
const application = (url: string) => [
  { id: 'app', stage: 'saved', clusterId: GONE, vacancy: { url } },
];
const redirectCount = () =>
  (
    (pool as unknown as { database: DatabaseSync }).database
      .prepare('SELECT count(*) AS n FROM vacancy_catalog_redirects')
      .get() as { n: number }
  ).n;

describe.each(['off', 'on'] as const)('карточку отклика поглотили, переходы %s (B959)', (mode) => {
  it('то же объявление: вакансия открыта под прежним номером, показана оставшаяся карточка', () => {
    const engine = absorbed(mode, sameAd);
    expect(redirectCount()).toBe(mode === 'on' ? 1 : 0);
    expect(engine.getPublicCatalogCluster(GONE)).toBeUndefined();
    expect(engine.getActiveCluster(GONE)).toMatchObject({
      id: KEPT,
      canonicalTitle: 'Go Engineer',
    });
    expect(engine.isKnownVacancyGone(GONE)).toBe(false);
    const ref = { clusterId: GONE, url: sameAd.url };
    expect(savedVacancyStates(engine, [ref], context)[GONE]).toMatchObject({
      closed: false,
      inCatalog: true,
    });
    expect(closedSavedApplicationIds(engine, application(sameAd.url)).size).toBe(0);
  });

  it('под одной карточкой другая работа: кандидат видит свою вакансию, не чужую', () => {
    const engine = absorbed(mode, otherJob);
    expect(redirectCount()).toBe(0);
    expect(engine.getActiveCluster(GONE)).toMatchObject({
      canonicalTitle: 'Head of Sales',
      primaryUrl: otherJob.url,
    });
    expect(closedSavedApplicationIds(engine, application(otherJob.url)).size).toBe(0);
  });

  it('свою запись сняли: другая работа не подставляется, отклик помечен закрытым', () => {
    const engine = absorbed(mode, otherJob);
    pool!.markExpired([otherJob.id], new Date().toISOString());
    expect(engine.getActiveCluster(GONE)).toBeUndefined();
    expect(engine.isKnownVacancyGone(GONE)).toBe(true);
    const ref = { clusterId: GONE, url: otherJob.url };
    expect(savedVacancyStates(engine, [ref], context)[GONE]).toMatchObject({
      closed: true,
      inCatalog: false,
    });
    expect([...closedSavedApplicationIds(engine, application(otherJob.url))]).toEqual(['app']);
  });

  it('запись удалена вместе со списком площадки: по номеру чужая работа не показана', async () => {
    const engine = absorbed(mode, otherJob);
    await pool!.replaceSourceSliceAsync('src-b', [], { absent: 'remove' });
    expect(pool!.getVacancyIncludingExpired(otherJob.id)).toBeUndefined();
    expect(engine.getActiveCluster(GONE)).toBeUndefined();
  });

  // Известная ошибка, от переходов не зависит: по адресу удалённой записи `clusterOfRecord` отдаёт
  // карточку целиком, и у сохранённой стоят зарплата и место другой работы. Правка в B992.
  it.fails('запись удалена: и по адресу сохранённой чужая работа не показана', async () => {
    const engine = absorbed(mode, otherJob);
    await pool!.replaceSourceSliceAsync('src-b', [], { absent: 'remove' });
    const ref = { clusterId: GONE, url: otherJob.url };
    expect(savedVacancyStates(engine, [ref], context)[GONE]?.inCatalog).toBe(false);
  });
});
