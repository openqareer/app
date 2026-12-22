import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/** B878: возврат снятой по адресу без доски — новый адрес и в записи, и в группе. */
const SOURCE = 'src-company-site-acme';
const ID = `${SOURCE}:R1`;
const OLD_URL = 'https://acme.wd3.myworkdayjobs.com/job/Oslo/Engineer_R1';
const NEW_URL = 'https://acme.wd3.myworkdayjobs.com/External/job/Oslo/Engineer_R1';

const source: VacancySourceConfig = {
  id: SOURCE,
  name: 'Acme',
  type: 'career_site',
  enabled: true,
  targetUrl: 'https://acme.example/careers',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

const vacancy: UnifiedVacancy = {
  id: ID,
  fingerprint: ID,
  title: 'Engineer',
  company: 'Acme',
  description: 'Go, Kubernetes',
  requiredSkills: ['Go'],
  url: OLD_URL,
  provenance: {
    sourceType: 'career_site',
    sourceId: SOURCE,
    externalId: 'R1',
    sourceUrl: OLD_URL,
    observedAt: new Date().toISOString(),
  },
  publishedAt: new Date().toISOString(),
  status: 'active',
};

/** Двойник той же страницы у второй карточки компании: тот же номер и адрес. */
const TWIN_SOURCE = `${SOURCE}-careers`;
const TWIN_ID = `${TWIN_SOURCE}:R1`;
const twin: UnifiedVacancy = {
  ...vacancy,
  id: TWIN_ID,
  fingerprint: TWIN_ID,
  provenance: { ...vacancy.provenance, sourceId: TWIN_SOURCE },
};

async function build(withTwin = false) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  const engine = new MultiSourceVacancyEngine({
    sources: withTwin ? [source, { ...source, id: TWIN_SOURCE }] : [source],
    pool,
    fetcher: async (s) => (s.id === SOURCE ? [vacancy] : [twin]),
    recluster: { mode: 'keyed', batchSize: 2 },
  });
  await engine.syncDue();
  return { pool, engine };
}

describe('B878 restore of a falsely expired Workday vacancy', () => {
  it.each([
    [
      'the expiry detached it from the group',
      (engine: MultiSourceVacancyEngine) => engine.retireVacancies([{ id: ID, url: OLD_URL }]),
    ],
    [
      'the group still holds it with the old address',
      (_: MultiSourceVacancyEngine, pool: SqliteVacancyPoolStore) =>
        pool.markExpired([ID], new Date().toISOString()),
    ],
  ])('gives the group the new address when %s', async (_, expire) => {
    const { pool, engine } = await build();
    expire(engine, pool);

    engine.restoreWithUrl(ID, NEW_URL);

    expect(pool.getVacancy(ID)?.url).toBe(NEW_URL);
    const clusters = pool.loadClusters();
    expect(clusters).toHaveLength(1);
    expect(clusters[0]!.primaryUrl).toBe(NEW_URL);
    expect(clusters[0]!.sources.map((item) => item.sourceUrl)).toEqual([NEW_URL]);
    expect(clusters[0]!.vacanciesCount).toBe(1);
    expect(clusters[0]!.status).toBe('active');
    pool.close();
  });

  it('moves both copies of one posting into one group with the new address', async () => {
    const { pool, engine } = await build(true);
    pool.markExpired([ID, TWIN_ID], new Date().toISOString());

    engine.restoreWithUrl(ID, NEW_URL);
    engine.restoreWithUrl(TWIN_ID, NEW_URL);

    const clusters = pool.loadClusters();
    expect(clusters).toHaveLength(1);
    expect(clusters[0]!.primaryUrl).toBe(NEW_URL);
    expect(clusters[0]!.sources.map((item) => item.sourceUrl)).toEqual([NEW_URL, NEW_URL]);
    expect(clusters[0]!.vacanciesCount).toBe(2);
    pool.close();
  });

  it('leaves a live copy in its group and shows the new address there', async () => {
    const { pool, engine } = await build(true);
    pool.markExpired([ID], new Date().toISOString());

    engine.restoreWithUrl(ID, NEW_URL);

    const clusters = pool.loadClusters();
    expect(clusters).toHaveLength(1);
    expect(clusters[0]!.primaryUrl).toBe(NEW_URL);
    expect(clusters[0]!.sources.map((item) => item.sourceId).sort()).toEqual([SOURCE, TWIN_SOURCE]);
    pool.close();
  });

  it('writing the new address leaves an expired record expired', async () => {
    const { pool } = await build();
    pool.markExpired([ID], new Date().toISOString());
    pool.mergeSourceSlice(SOURCE, [{ ...vacancy, url: NEW_URL }]);
    expect(pool.getVacancy(ID)).toBeUndefined();
    expect(pool.getVacancyIncludingExpired(ID)?.url).toBe(NEW_URL);
    pool.close();
  });
});
