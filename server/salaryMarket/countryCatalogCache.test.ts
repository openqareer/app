import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SALARY_COUNTRY_CITIES } from '../../shared/salaryCountryCities';
import { scheduleCountryCatalogRefresh } from '../landing/landingStatsSchedule';
import { loadCountryCatalog, resetCountryCatalogs } from './countryCatalogCache';

const log = { info: () => undefined, error: vi.fn() };
const noWorker = { workerFile: join(tmpdir(), 'no-such-worker.mjs') };
const city = Object.keys(SALARY_COUNTRY_CITIES.US!)[0]!;
let dir = '';
let path = '';

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'oq-country-catalog-'));
  path = join(dir, 'db.sqlite');
  const db = new DatabaseSync(path);
  db.exec(
    'CREATE TABLE catalog_entries (path TEXT, place_slug TEXT, place_label TEXT, status TEXT, salary_label TEXT, source_url TEXT)',
  );
  db.prepare("INSERT INTO catalog_entries VALUES ('/a', ?, 'City', 'active', NULL, NULL)").run(
    city,
  );
  db.close();
});
afterEach(() => {
  vi.useRealTimers();
  resetCountryCatalogs();
  rmSync(dir, { recursive: true, force: true });
});

describe('каталог страны для /salaries/usa (B702)', () => {
  it('после обновления страница базу не открывает, даже спустя часы', async () => {
    const stop = scheduleCountryCatalogRefresh(path, log, noWorker);
    const noBase = join(dir, 'none.db'); // ответ по такому пути возможен только из памяти
    await vi.waitFor(() => expect(loadCountryCatalog(noBase, 'US')).not.toBeNull());
    stop();
    vi.useFakeTimers({ now: Date.now() + 6 * 60 * 60_000 });
    expect(loadCountryCatalog(noBase, 'US')?.cities).toEqual([
      { slug: city, label: 'City', count: 1 },
    ]);
    expect(log.error).not.toHaveBeenCalled();
  });

  it('до первого обновления читает базу и помнит ответ 15 минут', () => {
    expect(loadCountryCatalog(path, 'US')?.cities).toHaveLength(1);
    rmSync(path);
    expect(loadCountryCatalog(path, 'US')?.cities).toHaveLength(1);
    vi.useFakeTimers({ now: Date.now() + 16 * 60_000 });
    expect(loadCountryCatalog(path, 'US')).toBeNull();
  });

  it('неизвестная страна ответа не имеет', () => {
    expect(loadCountryCatalog(path, 'XX')).toBeNull();
  });
});
