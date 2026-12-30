import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { overdueSources } from './overdueSources';
import { createReadingDayCursor, ReadingDayLog } from './readingDay';

const HOUR = 3_600_000;
const NOON = Date.parse('2026-12-30T12:00:00.000Z');
const at = (ms: number) => new Date(ms).toISOString();

const source = (id: string, over: Partial<VacancySourceConfig> = {}): VacancySourceConfig => ({
  id,
  name: id,
  type: 'json_api',
  enabled: true,
  targetUrl: `https://${id}.test/jobs`,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 5_000,
  lastStatus: 'healthy',
  lastSyncAt: at(NOON - 3 * HOUR),
  ...over,
});

describe('крупные источники без чтения дольше двух промежутков', () => {
  it('называет их с числом открытых и временем чтения', () => {
    expect(overdueSources([source('a')], () => null, NOON)).toEqual([
      { sourceId: 'a', open: 5_000, lastReadAt: at(NOON - 3 * HOUR) },
    ]);
  });

  it('молчит про прочитанные вовремя, малые и выключенные', () => {
    const quiet = [
      source('fresh', { lastSyncAt: at(NOON - HOUR) }),
      source('small', { itemsActiveTotal: 2_999 }),
      source('off', { enabled: false }),
    ];
    expect(overdueSources(quiet, () => null, NOON)).toEqual([]);
  });

  it('попытка с ошибкой чтением не считается', () => {
    const failing = source('err', { lastStatus: 'error', lastSyncAt: at(NOON) });
    expect(overdueSources([failing], () => at(NOON - 30 * HOUR), NOON)).toEqual([
      { sourceId: 'err', open: 5_000, lastReadAt: at(NOON - 30 * HOUR) },
    ]);
  });
});

describe('строка о них пишется раз в сутки', () => {
  it('не повторяется после перезапуска в те же сутки', () => {
    const database = new DatabaseSync(':memory:');
    const lines: unknown[] = [];
    const journal = () =>
      new ReadingDayLog(
        createReadingDayCursor(database),
        () => undefined,
        (line) => lines.push(line),
      );
    const rows = () => [{ sourceId: 'a', open: 5_000, lastReadAt: null }];
    const first = journal();
    first.record('a', { confirmed: 0, added: 0, returned: 0, closed: 0, shownClosed: 0 }, NOON);
    first.flush(NOON, rows);
    first.flush(NOON + HOUR, rows);
    journal().flush(NOON + 2 * HOUR, rows);
    expect(lines).toEqual([{ day: '2026-12-30', sources: rows() }]);
  });
});
