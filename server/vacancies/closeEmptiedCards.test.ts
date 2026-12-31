import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const AT = '2026-12-31T10:00:00.000Z';
const FIRST = 'ats-greenhouse-acme';
const SECOND = 'ats-lever-acme';

const source = (id: string): VacancySourceConfig =>
  ({
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: `https://boards.example.com/${id}`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  }) as VacancySourceConfig;

/** Одинаковые название, компания и адрес сводят записи двух досок в одну карточку. */
function vacancy(sourceId: string, key: string, url: string): UnifiedVacancy {
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `acme:${key}`,
    title: `Backend Engineer ${key}`,
    company: 'Acme Robotics',
    description: 'Go, Kubernetes, distributed systems',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      externalId: key,
      sourceUrl: url,
      observedAt: AT,
    },
    publishedAt: AT,
    status: 'active',
  };
}

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
});

async function world(boards: readonly string[]) {
  const pool = new SqliteVacancyPoolStore({
    databasePath: join(mkdtempSync(join(tmpdir(), 'oq-emptied-')), 'main.db'),
  });
  closers.push(() => pool.close());
  const engine = new MultiSourceVacancyEngine({
    sources: boards.map(source),
    pool,
    fetcher: async (item: VacancySourceConfig) => [
      vacancy(item.id, '7', 'https://acme.example.com/jobs/7'),
    ],
    recluster: { mode: 'keyed', batchSize: 10 },
  });
  for (const board of boards) await engine.syncSource(board);
  const database = pool.transactionDatabase();
  const rows = (table: string) =>
    (database.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
  return { pool, rows };
}

describe('B911: снятая по самой вакансии уходит из каталога сразу', () => {
  it('без живой копии строки каталога нет, копия для архива есть', async () => {
    const site = await world([FIRST]);
    expect(site.rows('catalog_entries')).toBe(1);

    expect(site.pool.retireConfirmed([`${FIRST}:7`], AT)).toBe(1);

    expect(site.rows('catalog_entries')).toBe(0);
    expect(site.rows('vacancy_clusters')).toBe(0);
    expect(site.rows('catalog_archive_cards')).toBe(1);
  });

  it('с живой копией карточка остаётся', async () => {
    const site = await world([FIRST, SECOND]);
    expect(site.rows('catalog_entries')).toBe(1);

    site.pool.retireConfirmed([`${FIRST}:7`], AT);

    expect(site.rows('catalog_entries')).toBe(1);
  });
});
