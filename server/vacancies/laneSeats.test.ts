import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { createLaneSeatsCursor, LaneSeats, RAISED_SEATS_REST_MS } from './laneSeats';
import { HOST_RATE_LIMIT_PAUSE_MS } from './syncWave';

const NOW = Date.parse('2026-12-22T14:00:00Z');
const JOIN = 'join.com';

function failed(host: string, lastErrorMessage: string, readAtMs: number): VacancySourceConfig {
  return {
    id: `ats-${host}`,
    name: host,
    type: 'json_api',
    enabled: true,
    targetUrl: `https://${host}/jobs`,
    refreshIntervalMinutes: 180,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
    lastStatus: 'error',
    lastErrorMessage,
    lastSyncAt: new Date(readAtMs).toISOString(),
  };
}

const hostOf = (source: VacancySourceConfig): string => new URL(source.targetUrl).host;

describe('B886 · места на площадку', () => {
  it.each([
    ['www.paycomonline.net', 3],
    ['taleez.com', 8],
    ['recruiting.paylocity.com', 12],
    ['workforcenow.adp.com', 12],
    ['join.com', 10],
    ['boards-api.greenhouse.io', 16],
    ['careers.example.com', 3],
  ])('%s — %i', (host, seats) => {
    expect(new LaneSeats().perHost(host, NOW)).toBe(seats);
  });

  it.each(['429', '403', '503'])('ответ %s возвращает прежние места на сутки', (status) => {
    const seats = new LaneSeats();
    seats.learn([failed(JOIN, `vacancy_source_unreachable: ${status}`, NOW)], hostOf);

    expect(seats.perHost(JOIN, NOW)).toBe(8);
    expect(seats.perHost(JOIN, NOW + RAISED_SEATS_REST_MS - 1)).toBe(8);
    expect(seats.perHost(JOIN, NOW + RAISED_SEATS_REST_MS)).toBe(10);
    expect(seats.perHost('taleez.com', NOW)).toBe(8);
  });

  it('повторам упавших досок достаётся четверть мест', () => {
    const seats = new LaneSeats();
    expect(seats.retriesPerHost('recruiting.paylocity.com', NOW)).toBe(3);
    expect(seats.retriesPerHost('careers.example.com', NOW)).toBe(1);
    seats.learn([failed(JOIN, 'vacancy_source_unreachable: 429', NOW)], hostOf);
    expect(seats.retriesPerHost(JOIN, NOW)).toBe(2);
  });

  it('отказ ставит площадку на паузу в 15 минут', () => {
    const seats = new LaneSeats();
    seats.learn([failed('join.com', 'vacancy_source_unreachable: 403', NOW)], hostOf);

    expect(seats.isResting('join.com', NOW)).toBe(true);
    expect(seats.isResting('join.com', NOW + HOST_RATE_LIMIT_PAUSE_MS - 1)).toBe(true);
    expect(seats.isResting('join.com', NOW + HOST_RATE_LIMIT_PAUSE_MS)).toBe(false);
  });

  it('помнит отказ, даже если доску с тех пор прочитали удачно', () => {
    const seats = new LaneSeats();
    seats.learn([failed(JOIN, 'vacancy_source_unreachable: 429', NOW)], hostOf);
    seats.learn([], hostOf);

    expect(seats.perHost(JOIN, NOW + 60_000)).toBe(8);
  });

  it('узнаёт отказ из записанного состояния: перезапуск не возвращает повышенные места', () => {
    const before = NOW - 3 * 60 * 60_000;
    const afterRestart = new LaneSeats();
    afterRestart.learn([failed(JOIN, 'vacancy_source_unreachable: 429', before)], hostOf);

    expect(afterRestart.perHost(JOIN, NOW)).toBe(8);
    expect(afterRestart.isResting(JOIN, NOW)).toBe(false);
  });

  it('помнит отказ после перезапуска, даже если доску успели прочитать удачно', () => {
    const database = new DatabaseSync(':memory:');
    const before = new LaneSeats(createLaneSeatsCursor(database));
    before.learn([failed(JOIN, 'vacancy_source_unreachable: 429', NOW)], hostOf);

    const afterRestart = new LaneSeats(createLaneSeatsCursor(database));
    afterRestart.learn([], hostOf);
    expect(afterRestart.perHost(JOIN, NOW + 60_000)).toBe(8);
    expect(afterRestart.perHost(JOIN, NOW + RAISED_SEATS_REST_MS)).toBe(10);
  });

  it('таймаут, 404 и отказ чужой площадки мест не меняют', () => {
    const seats = new LaneSeats();
    seats.learn(
      [
        failed(JOIN, 'The operation was aborted due to timeout', NOW),
        failed('taleez.com', 'vacancy_source_unreachable: 404', NOW),
        failed('careers.example.com', 'vacancy_source_unreachable: 403', NOW),
      ],
      hostOf,
    );

    expect(seats.perHost(JOIN, NOW)).toBe(10);
    expect(seats.perHost('taleez.com', NOW)).toBe(8);
    expect(seats.isResting('careers.example.com', NOW)).toBe(false);
  });
});
