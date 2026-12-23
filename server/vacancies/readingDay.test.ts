import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { createReadingDayCursor, ReadingDayLog, type ReadingDayLine } from './readingDay';

const NOON = Date.parse('2026-12-22T12:00:00Z');
const HOUR = 60 * 60_000;
const counts = (over = {}) => ({
  confirmed: 0,
  added: 0,
  returned: 0,
  closed: 0,
  shownClosed: 0,
  ...over,
});

function journal(database = new DatabaseSync(':memory:')) {
  const lines: ReadingDayLine[] = [];
  return {
    database,
    lines,
    log: new ReadingDayLog(createReadingDayCursor(database), (line) => lines.push(line)),
  };
}

describe('B886 · суточный журнал чтения', () => {
  it('складывает по площадкам и пишет накопленное раз в час', () => {
    const { log, lines } = journal();
    log.record('ats_paycom', counts({ confirmed: 5, closed: 1 }), NOON);
    log.record('ats_paycom', counts({ confirmed: 2, returned: 3 }), NOON);
    log.record('ats_join', counts({ added: 4, shownClosed: 1 }), NOON);
    log.flush(NOON);
    log.record('ats_join', counts({ added: 1 }), NOON + 60_000);
    log.flush(NOON + 60_000);
    log.flush(NOON + HOUR);

    expect(lines).toHaveLength(2);
    expect(lines[0]).toEqual({
      day: '2026-12-22',
      finished: false,
      total: { readings: 3, confirmed: 7, added: 4, returned: 3, closed: 1, shownClosed: 1 },
      platforms: {
        ats_paycom: { readings: 2, ...counts({ confirmed: 7, returned: 3, closed: 1 }) },
        ats_join: { readings: 1, ...counts({ added: 4, shownClosed: 1 }) },
      },
    });
    expect(lines[1]!.total.added).toBe(5);
  });

  it('перезапуск продолжает те же сутки', () => {
    const first = journal();
    first.log.record('ats_join', counts({ confirmed: 5 }), NOON);
    first.log.flush(NOON);
    const second = journal(first.database);
    second.log.record('ats_join', counts({ confirmed: 1 }), NOON + 60_000);
    second.log.flush(NOON + 60_000);
    second.log.flush(NOON + HOUR);

    expect(second.lines.map(({ total }) => total.confirmed)).toEqual([6]);
  });

  it('на смене суток UTC закрывает прошедшие и начинает новые', () => {
    const { log, lines } = journal();
    log.record('ats_join', counts({ closed: 2 }), NOON);
    log.flush(NOON);
    log.record('ats_join', counts({ closed: 7 }), NOON + 13 * HOUR);
    log.flush(NOON + 13 * HOUR);

    expect(lines.map(({ day, finished, total }) => [day, finished, total.closed])).toEqual([
      ['2026-12-22', false, 2],
      ['2026-12-22', true, 2],
      ['2026-12-23', false, 7],
    ]);
  });

  it('чтение, начатое до полуночи, не возвращает прошедшие сутки', () => {
    const { log, lines } = journal();
    log.record('ats_join', counts({ closed: 2 }), NOON + 12 * HOUR + 60_000);
    log.record('ats_join', counts({ closed: 3 }), NOON + 12 * HOUR - 60_000);
    log.flush(NOON + 13 * HOUR);

    expect(lines.map(({ day, total }) => [day, total.closed])).toEqual([['2026-12-23', 5]]);
  });

  it('без чтений ничего не пишет', () => {
    const { log, lines } = journal();
    log.flush(NOON);
    expect(lines).toEqual([]);
  });
});
