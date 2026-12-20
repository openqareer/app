import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { cityPlacesProgress } from './cityPlacesTable';
import { BACKFILL_MIN_FREE_MB, scheduleCityPlaces } from './cityPlacesSchedule';
import { HARD_FLOOR_MB } from './diskGuard';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

const record = (n: number, location: string) =>
  ({
    id: `src-hh-search:${n}`,
    fingerprint: `f${n}`,
    title: 'Аналитик',
    company: 'Ромашка',
    location,
    description: 'Данные',
    requiredSkills: [],
    isRemote: false,
    url: `https://hh.ru/vacancy/${n}`,
    publishedAt: new Date().toISOString(),
    status: 'active',
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src-hh-search',
      externalId: String(n),
      sourceUrl: `https://hh.ru/vacancy/${n}`,
      observedAt: new Date().toISOString(),
    },
  }) as UnifiedVacancy;

let directory = '';
let store: SqliteVacancyPoolStore;
let database: DatabaseSync;

beforeEach(() => {
  vi.useFakeTimers();
  directory = mkdtempSync(join(tmpdir(), 'city-schedule-'));
  const databasePath = join(directory, 'pool.db');
  store = new SqliteVacancyPoolStore({ databasePath });
  database = new DatabaseSync(databasePath);
  const records = [record(1, 'Москва'), record(2, 'Казань')];
  store.replaceSourceSlice('src-hh-search', records);
  store.saveClusters([
    {
      ...createClusterFromVacancy(records[0]!),
      sources: records.map((item) => item.provenance),
      vacanciesCount: 2,
    },
  ]);
  // Метки от триггеров мы убираем: проверяем именно дозаполнение старых склеек.
  database.exec('DELETE FROM vacancy_city_dirty');
});

afterEach(() => {
  vi.useRealTimers();
  database.close();
  store.close();
  rmSync(directory, { recursive: true, force: true });
});

const log = { info: vi.fn(), error: vi.fn() };
const processed = () => cityPlacesProgress(database).processed;

const disk = (diskFreeMb: number) => () => ({
  dbSizeMb: 1,
  walSizeMb: 0,
  diskFreeMb,
  diskFreePct: 50,
  diskLow: false,
});

describe('B879: дозаполнение городов склеек и место на диске', () => {
  it('при запасе ниже 12 ГБ не стартует, после освобождения места идёт само', () => {
    let diskMb = 11 * 1024;
    const stop = scheduleCityPlaces(database, log, {
      readDisk: () => disk(diskMb)(),
      readFreelist: () => 0,
    });

    vi.advanceTimersByTime(10 * 60_000);
    expect(processed()).toBe(0);

    diskMb = BACKFILL_MIN_FREE_MB;
    vi.advanceTimersByTime(2 * 60_000);
    expect(processed()).toBeGreaterThan(0);
    expect(cityPlacesProgress(database).completed).toBe(1);
    stop();
  });

  it('диска мало, но свободных страниц базы хватает: идёт', () => {
    const stop = scheduleCityPlaces(database, log, {
      readDisk: disk(9 * 1024),
      readFreelist: () => 4 * 1024,
    });
    vi.advanceTimersByTime(6 * 60_000);
    expect(cityPlacesProgress(database).completed).toBe(1);
    stop();
  });

  it('свободных страниц много, но сам диск ниже пола 4 ГБ: стоит', () => {
    const stop = scheduleCityPlaces(database, log, {
      readDisk: disk(HARD_FLOOR_MB - 1),
      readFreelist: () => 40 * 1024,
    });
    vi.advanceTimersByTime(10 * 60_000);
    expect(processed()).toBe(0);
    stop();
  });

  it('метки изменений считаются и при нехватке места для дозаполнения', () => {
    const stop = scheduleCityPlaces(database, log, {
      readDisk: disk(10 * 1024),
      readFreelist: () => 0,
    });
    database
      .prepare('INSERT INTO vacancy_city_dirty (cluster_id) VALUES (?)')
      .run('cluster-src-hh-search:1');

    vi.advanceTimersByTime(10 * 60_000);

    expect(cityPlacesProgress(database).marks).toBe(0);
    expect(processed()).toBe(0);
    stop();
  });
});
