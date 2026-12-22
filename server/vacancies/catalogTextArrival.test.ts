import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createFirstWindowMarks } from './catalogFirstWindowMarks';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

/** Источник без дочитки: запись площадки заменяет прежнюю, `textArrived` не зовётся. */
const SOURCE = 'src-test-feed';
const EXCERPT =
  'about us from bowl to soul is not just how we serve food it is how we show up for our guests and our teams every single day of the week';
const FULL = 'Настоящий текст вакансии от работодателя: обязанности и требования. '.repeat(4);

const record = (fullDescription?: string) =>
  ({
    id: `${SOURCE}:1`,
    fingerprint: 'f1',
    title: 'Аналитик',
    company: 'Ромашка',
    location: 'Москва',
    description: EXCERPT,
    ...(fullDescription ? { fullDescription } : {}),
    requiredSkills: [],
    isRemote: false,
    url: 'https://example.com/1',
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
    provenance: {
      sourceType: 'json_api',
      sourceId: SOURCE,
      externalId: '1',
      sourceUrl: 'https://example.com/1',
      observedAt: '2026-12-01T00:00:00.000Z',
    },
  }) as UnifiedVacancy;

const CARD = [`cluster-${SOURCE}:1`];

let directory = '';
let store: SqliteVacancyPoolStore;
let database: DatabaseSync;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'text-arrival-'));
  const databasePath = join(directory, 'pool.db');
  store = new SqliteVacancyPoolStore({ databasePath });
  database = new DatabaseSync(databasePath);
  store.replaceSourceSlice(SOURCE, [record()]);
  store.saveClusters([createClusterFromVacancy(record())]);
  createFirstWindowMarks(database).step(1_000);
});

afterEach(() => {
  database.close();
  store.close();
  rmSync(directory, { recursive: true, force: true });
});

describe('B891: полный текст из обычного чтения источника снимает отметку выдержки', () => {
  it('карточка возвращается на своё место, хотя выжимка каталога не меняется', () => {
    expect([...store.catalogClustersWithoutText(CARD)]).toEqual(CARD);
    const summary = () => database.prepare('SELECT summary FROM catalog_entries').get();
    const before = summary();

    store.replaceSourceSlice(SOURCE, [record(FULL)]);

    expect(store.catalogClustersWithoutText(CARD).size).toBe(0);
    expect(summary()).toEqual(before);
  });

  it('повторное чтение с той же выдержкой отметку не снимает', () => {
    store.replaceSourceSlice(SOURCE, [record()]);
    expect([...store.catalogClustersWithoutText(CARD)]).toEqual(CARD);
  });
});
