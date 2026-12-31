import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import {
  archivePageDecision,
  closeCatalogArchiveReaders,
  readCatalogArchiveCard,
  snapshotDue,
} from '../seo/catalogArchive';
import { createEmptiedCardCloser, stillEmptied } from './closeEmptiedCards';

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
  const closeAll = () => {
    const closer = createEmptiedCardCloser(database, pool);
    const outcomes: string[] = [];
    for (let outcome = closer.step(); outcome !== 'idle'; outcome = closer.step())
      outcomes.push(outcome);
    return outcomes;
  };
  return { pool, rows, database, closeAll, engine };
}

describe('B911: снятая по самой вакансии уходит из каталога', () => {
  it('сайт только ставит в очередь и карточки не трогает', async () => {
    const site = await world([FIRST]);

    expect(site.pool.retireConfirmed([`${FIRST}:7`], AT)).toBe(1);

    expect(site.rows('catalog_entries')).toBe(1);
    expect(site.rows('vacancy_clusters')).toBe(1);
    expect(site.rows('vacancy_confirmed_gone')).toBe(1);
  });

  it('обслуживание убирает опустевшую карточку и кладёт копию в архив без отметок', async () => {
    const site = await world([FIRST]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);

    expect(site.closeAll()).toEqual(['closed']);

    expect(site.rows('catalog_entries')).toBe(0);
    expect(site.rows('vacancy_clusters')).toBe(0);
    expect(site.rows('vacancy_confirmed_gone')).toBe(0);
    const marks = site.database
      .prepare('SELECT last_listed_at, last_impression_at FROM catalog_archive_cards')
      .all();
    expect(marks).toEqual([{ last_listed_at: null, last_impression_at: null }]);
  });

  it('никогда не показанная карточка отвечает 410, показанная 200', async () => {
    const site = await world([FIRST]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);
    site.closeAll();
    const { key } = site.database
      .prepare('SELECT entry_key AS key FROM catalog_archive_cards')
      .get() as { key: string };
    const decide = () =>
      archivePageDecision(readCatalogArchiveCard(site.database.location()!, key), new Date(AT));

    expect(decide()).toBe('gone');
    site.database.prepare('UPDATE catalog_archive_cards SET last_impression_at = ?').run(AT);
    expect(decide()).toBe('archive');
    closeCatalogArchiveReaders();
  });

  it('снятие не считается дневным снимком карты сайта', async () => {
    const site = await world([FIRST]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);
    site.closeAll();

    expect(snapshotDue(site.database, new Date(AT))).toBe(true);
  });

  it('с живой копией карточка остаётся', async () => {
    const site = await world([FIRST, SECOND]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);

    expect(site.closeAll()).toEqual(['kept']);
    expect(site.rows('catalog_entries')).toBe(1);
  });

  it('живая запись появилась между проверкой и удалением: карточка остаётся', async () => {
    const site = await world([FIRST]);
    const id = `${FIRST}:7`;
    const seen = site.database
      .prepare('SELECT id, cluster_json AS json FROM vacancy_clusters')
      .get() as { id: string; json: string };
    site.pool.retireConfirmed([id], AT);
    expect(stillEmptied(site.database, seen.id, seen.json)).toBe(true);

    site.database.prepare('UPDATE vacancy_pool_index SET expired = 0 WHERE id = ?').run(id);

    expect(site.pool.closeEmptiedCard(seen.id, seen.json)).toBe(false);
    expect(site.rows('catalog_entries')).toBe(1);
  });
});
