import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readWorkerStats } from '../data/readInWorker';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

const cluster = (title: string, index: number): VacancyCluster => ({
  id: `cluster-${index}`,
  canonicalTitle: title,
  canonicalCompany: `Acme ${index}`,
  canonicalLocation: 'Москва',
  isRemote: false,
  descriptionSummary: 'Мы ищем человека в нашу команду, который будет работать над продуктом.',
  skills: [],
  primaryUrl: `https://example.test/${index}`,
  sources: [
    {
      sourceType: 'json_api',
      sourceId: 'src1',
      sourceUrl: `https://example.test/${index}`,
      observedAt: '2026-09-01T10:00:00.000Z',
    },
  ],
  firstObservedAt: '2026-09-10T10:00:00.000Z',
  lastSeenAt: '2026-09-28T10:00:00.000Z',
  status: 'active',
  vacanciesCount: 1,
});

describe('B918: прогрев под поиск по названию', () => {
  it('читает свежие вакансии и частые слова отдельным потоком, не держа сайт', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'catalog-warmup-'));
    directories.push(directory);
    const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
    stores.push(store);
    store.saveClusters(['Водитель', 'Повар', 'Product Manager'].map(cluster));
    const before = readWorkerStats().started;

    expect(await store.warmTitleSearch()).toEqual({ recent: 3, words: 2 });
    expect(readWorkerStats().started - before).toBe(2);
  });

  it('в новой базе, где вакансий ещё не записывали, не падает каждые две минуты', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'catalog-warmup-'));
    directories.push(directory);
    const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
    stores.push(store);

    expect(await store.warmTitleSearch()).toEqual({ recent: 0, words: 0 });
  });
});
