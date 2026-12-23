import { describe, expect, it } from 'vitest';
import type { WorkdayDescriptionReport } from '../vacancies/workdayDescriptions';
import { TextFillSummary } from './textFillSummary';

const MINUTE = 60_000;
const OPEN = { calm: true, flag: true, wal: true, room: true, walMb: 0 };

function report(loaded: number, gate = OPEN): WorkdayDescriptionReport {
  const counts = { requested: loaded, loaded, gone: 0, failed: 0, throttled: 0 };
  return { ...counts, gate, byFamily: { 'ats-oracle': counts } };
}

describe('B886: темп дочитки в журнале', () => {
  it('раз в 10 минут называет тексты за час по семействам и состояние тактов', () => {
    const summary = new TextFillSummary();
    expect(summary.record(report(50), 0)).toBeUndefined();
    expect(summary.record(report(0), 5 * MINUTE)).toBeUndefined();
    expect(summary.record(report(0, { ...OPEN, wal: false }), 10 * MINUTE)).toEqual({
      loadedByFamily: { 'ats-oracle': 50 },
      loaded: 50,
      requested: 50,
      minutes: 10,
      ticks: { worked: 1, no_requests: 1, wal: 1 },
    });
  });

  it('пауза на время переноса строк базы названа отдельно (B878)', () => {
    const summary = new TextFillSummary();
    summary.record(report(0, { ...OPEN, moving: true } as typeof OPEN), 0);
    expect(summary.record(report(0), 10 * MINUTE)?.ticks).toEqual({ moving: 1, no_requests: 1 });
  });

  it('называет, кому за час достались места, и такты без свободных мест', () => {
    const summary = new TextFillSummary();
    const lanes = (busy: Record<string, number>, given: Record<string, number>) => ({
      lanes: { max: 8, busy, given },
    });
    summary.record({ ...report(50), ...lanes({}, { 'ats-oracle': 5, 'ats-breezy': 2 }) }, 0);
    summary.record({ ...report(0), ...lanes({ 'ats-oracle': 6, 'ats-breezy': 2 }, {}) }, MINUTE);
    const last = { ...report(1), ...lanes({ 'ats-oracle': 5 }, { 'ats-oracle': 1 }) };
    expect(summary.record(last, 10 * MINUTE)).toMatchObject({
      lanesByFamily: { 'ats-oracle': 6, 'ats-breezy': 2 },
      ticks: { worked: 2, lanes_full: 1 },
    });
  });

  it('такты старше часа в счёт не идут', () => {
    const summary = new TextFillSummary();
    summary.record(report(50), 0);
    expect(summary.record(report(10), 61 * MINUTE)).toMatchObject({ loaded: 10, minutes: 60 });
  });

  it('пишет одну строку журнала за 10 минут', () => {
    const lines: string[] = [];
    const log = {
      info: (_fields: Record<string, unknown>, message: string) => lines.push(message),
    };
    const summary = new TextFillSummary();
    for (let minute = 0; minute <= 10; minute += 1) summary.log(report(1), log, minute * MINUTE);
    expect(lines).toEqual(['vacancy-text-fill-hour']);
  });
});
