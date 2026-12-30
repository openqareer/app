import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import {
  calculateExponentialBackoffMs,
  parseRetryAfterHeader,
  PoliteScheduler,
} from './politeScheduler';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const T0 = Date.UTC(2026, 11, 27);
const ID = 'ats-lever-acme';

const source: VacancySourceConfig = {
  id: ID,
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://boards.example/acme',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

const vacancy: UnifiedVacancy = {
  id: `${ID}:1`,
  fingerprint: `${ID}:1`,
  title: 'Engineer',
  company: 'Acme',
  description: 'text',
  requiredSkills: [],
  url: 'https://boards.example/acme/1000001',
  provenance: {
    sourceType: 'json_api',
    sourceId: ID,
    sourceUrl: 'https://boards.example/acme/1000001',
    observedAt: new Date(T0).toISOString(),
  },
  publishedAt: new Date(T0).toISOString(),
  status: 'active',
};

/** Одно удачное чтение, потом `times` отказов 403 раз в сутки. */
async function refuseAfterOneReading(times: number, retryAfter?: string) {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  let refusing = false;
  const engine = new MultiSourceVacancyEngine({
    sources: [source],
    pool,
    fetcher: async () => {
      if (!refusing) return [vacancy];
      throw Object.assign(new Error('vacancy_source_unreachable: 403'), {
        statusCode: 403,
        headers: new Headers(retryAfter ? { 'retry-after': retryAfter } : {}),
      });
    },
  });
  await engine.syncSource(ID, undefined, T0);
  refusing = true;
  for (let day = 1; day <= times; day += 1) {
    await engine.syncSource(ID, undefined, T0 + day * DAY);
  }
  const left = pool.countSourceSlice(ID).total;
  const state = engine.getSources().find((s) => s.id === ID)!;
  pool.close();
  return { left, state, lines: warned.mock.calls.map((call) => String(call[0])) };
}

afterEach(() => vi.restoreAllMocks());

describe('B998: отказы только удлиняют паузу', () => {
  it('тридцать отказов 403 подряд не снимают ни доску, ни вакансии', async () => {
    const { left, state } = await refuseAfterOneReading(30);
    expect(left).toBe(1);
    expect(state.enabled).toBe(true);
  });

  it('наши удвоения не растут выше суток', () => {
    expect(calculateExponentialBackoffMs(100, 403)).toBe(DAY);
  });

  it('срок, который просит сайт, не урезается', () => {
    expect(parseRetryAfterHeader(String(30 * 24 * 60 * 60), T0)).toBe(T0 + 30 * DAY);
  });

  it.each(['abc', '-1', '1e99', '999999999999999999999', ''])(
    'неверное значение «%s» не ломает паузу',
    (header) => {
      const scheduler = new PoliteScheduler();
      scheduler.recordAttempt(ID, {
        success: false,
        statusCode: 429,
        retryAfterHeader: header,
        nowMs: T0,
      });

      expect(scheduler.isSourceDue(ID, 60, T0 + 2 * DAY).due).toBe(true);
    },
  );

  it('просьба ждать дольше недели пишется отдельной строкой', async () => {
    const { lines } = await refuseAfterOneReading(1, String(8 * 24 * 60 * 60));
    expect(lines.filter((line) => line.includes('retry_after_over_week'))).toHaveLength(1);
  });

  it('обычный срок ожидания отдельной строки не даёт', async () => {
    const { lines } = await refuseAfterOneReading(1, '3600');
    expect(lines.filter((line) => line.includes('retry_after_over_week'))).toEqual([]);
  });
});
