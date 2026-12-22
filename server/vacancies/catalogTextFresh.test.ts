import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

const SOURCE = 'src-test-feed';
const EXCERPT = 'Ведём учёт, сдаём отчётность и помогаем отделам с первичными документами.';

const record = (externalId: string, title: string, description: string) =>
  ({
    id: `${SOURCE}:${externalId}`,
    fingerprint: `f${externalId}`,
    title,
    company: `Работодатель ${externalId}`,
    location: 'Москва',
    description,
    requiredSkills: [],
    isRemote: false,
    url: `https://example.com/${externalId}`,
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
    provenance: {
      sourceType: 'json_api',
      sourceId: SOURCE,
      externalId,
      sourceUrl: `https://example.com/${externalId}`,
      observedAt: '2026-12-01T00:00:00.000Z',
    },
  }) as UnifiedVacancy;

const BARE = record('1', 'Контент-менеджер', '');
const WITH_EXCERPT = record('2', 'Бухгалтер', EXCERPT);
const CARDS = [`cluster-${BARE.id}`, `cluster-${WITH_EXCERPT.id}`];

let directory = '';
let store: SqliteVacancyPoolStore;
let database: DatabaseSync;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'text-fresh-'));
  const databasePath = join(directory, 'pool.db');
  store = new SqliteVacancyPoolStore({ databasePath });
  database = new DatabaseSync(databasePath);
  store.replaceSourceSlice(SOURCE, [BARE, WITH_EXCERPT]);
  store.saveClusters([BARE, WITH_EXCERPT].map(createClusterFromVacancy));
});

afterEach(() => {
  database.close();
  store.close();
  rmSync(directory, { recursive: true, force: true });
});

describe('B891: свежая пачка без текста не стоит наверху списков до отметки обслуживания', () => {
  it('только что появившаяся карточка без единой строки текста идёт как «без текста»', () => {
    expect([...store.catalogClustersWithoutText(CARDS)]).toEqual([CARDS[0]]);
  });

  it('через полчаса без отметки — на своём месте: дальше решает обслуживание по пулу', () => {
    database
      .prepare('UPDATE catalog_first_seen SET first_seen_ms = ?')
      .run(Date.now() - 31 * 60_000);
    expect(store.catalogClustersWithoutText(CARDS).size).toBe(0);
  });
});
