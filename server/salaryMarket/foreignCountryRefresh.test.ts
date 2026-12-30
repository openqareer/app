/**
 * B921: расчёт городов GB, ES, FR редкий (раз в 6 часов), не мешает получасовому счёту DE и US,
 * при ошибке оставляет прежние цифры, цифра — только в местной валюте.
 */
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CountryCatalog } from '../../shared/salaryCountryCities';
import { scheduleCountryCatalogRefresh } from '../landing/landingStatsSchedule';
import type { WebRefreshInput, WebRefreshPart } from '../webRefresh/refreshParts';
import { runWebRefresh } from '../webRefresh/runWebRefresh';
import { countryCatalogFrom } from './countryCatalog';
import { cachedCountryCatalog, resetCountryCatalogs } from './countryCatalogCache';

vi.mock('../webRefresh/runWebRefresh', () => ({ runWebRefresh: vi.fn() }));

const refresh = vi.mocked(runWebRefresh);
const jobs: string[] = [];
const log = { info: vi.fn(), error: vi.fn() };
const HOUR = 60 * 60_000;

const value = (count: number): CountryCatalog => ({
  readAt: '2026-12-25T10:00:00.000Z',
  cities: [{ slug: 'london', label: 'London', count }],
});

let fail = false;
let stop = (): void => undefined;

beforeEach(() => {
  vi.useFakeTimers();
  resetCountryCatalogs();
  jobs.length = 0;
  fail = false;
  refresh.mockImplementation(
    async (input: WebRefreshInput, onPart: (part: WebRefreshPart) => void) => {
      jobs.push(input.job);
      if (input.job !== 'foreign-countries') return;
      if (fail) throw new Error('interrupted');
      for (const code of ['GB', 'ES', 'FR'])
        onPart({ kind: 'country-catalog', code, catalog: value(100) });
    },
  );
});
afterEach(() => {
  stop();
  vi.useRealTimers();
});

const count = (job: string) => jobs.filter((name) => name === job).length;

describe('расчёт GB, ES, FR', () => {
  it('идёт при запуске и затем раз в 6 часов, DE и US — по-прежнему раз в полчаса', async () => {
    stop = scheduleCountryCatalogRefresh('db', log);
    await vi.advanceTimersByTimeAsync(0);
    expect(jobs).toEqual(['countries', 'foreign-countries', 'country-reports']);
    await vi.advanceTimersByTimeAsync(6 * HOUR - 60_000);
    expect(count('foreign-countries')).toBe(1);
    expect(count('countries')).toBe(12);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(count('foreign-countries')).toBe(2);
    expect(count('countries')).toBe(13);
  });

  it('выключенный не запускается вовсе', async () => {
    stop = scheduleCountryCatalogRefresh('db', log, { foreign: false, reports: false });
    await vi.advanceTimersByTimeAsync(12 * HOUR);
    expect(count('foreign-countries')).toBe(0);
    expect(count('country-reports')).toBe(0);
    expect(count('countries')).toBeGreaterThan(0);
  });

  it('пока цифр нет, повторяет через 30 минут, с цифрами — снова раз в 6 часов', async () => {
    fail = true;
    stop = scheduleCountryCatalogRefresh('db', log);
    await vi.advanceTimersByTimeAsync(30 * 60_000);
    expect(count('foreign-countries')).toBe(2);
    fail = false;
    await vi.advanceTimersByTimeAsync(30 * 60_000);
    expect(count('foreign-countries')).toBe(3);
    await vi.advanceTimersByTimeAsync(5 * HOUR);
    expect(count('foreign-countries')).toBe(3);
    await vi.advanceTimersByTimeAsync(HOUR);
    expect(count('foreign-countries')).toBe(4);
  });

  it('ошибка оставляет прежние цифры', async () => {
    stop = scheduleCountryCatalogRefresh('db', log);
    await vi.advanceTimersByTimeAsync(0);
    fail = true;
    await vi.advanceTimersByTimeAsync(6 * HOUR);
    expect(cachedCountryCatalog('GB')).toEqual(value(100));
    expect(log.error).toHaveBeenCalled();
  });
});

describe('валюта', () => {
  it.each([
    ['GB', 'london', '£', '£'],
    ['ES', 'madrid', '€', '€'],
    ['FR', 'paris', '€', '€'],
  ])('%s берёт только местные вилки, даже когда долларовых больше', (code, slug, sign, local) => {
    const database = new DatabaseSync(':memory:');
    database.exec(
      'CREATE TABLE catalog_entries (path TEXT, place_slug TEXT, place_label TEXT, status TEXT, salary_label TEXT, source_url TEXT)',
    );
    const insert = database.prepare(
      "INSERT INTO catalog_entries VALUES ('/v', ?, 'City', 'active', ?, 'https://boards.greenhouse.io/x')",
    );
    for (let i = 0; i < 60; i += 1) insert.run(slug, '120 000 — 160 000 $');
    for (let i = 0; i < 35; i += 1) insert.run(slug, `50 000 — 70 000 ${sign}`);
    const catalog = countryCatalogFrom(database, code);
    database.close();
    expect(catalog?.localPay?.sign).toBe(local);
    expect(catalog?.localPay?.sampleSize).toBe(35);
  });
});
