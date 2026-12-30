import { describe, expect, it } from 'vitest';
import { capNewRecords, INDEED_NEW_PER_DAY } from './bigAggregator';

const NOW = Date.parse('2026-12-31T06:00:00.000Z');
const rows = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: `v${from + i}` }));

describe('прирост Indeed за сутки под пределом: место на диске ограничено', () => {
  const known = (id: string) => id === 'v0';

  it('известные проходят всегда, новые — до предела суток', () => {
    const spent = { day: '2026-12-31', count: INDEED_NEW_PER_DAY - 2 };
    const got = capNewRecords(rows(0, 5), known, spent, NOW);
    expect(got.kept.map((row) => row.id)).toEqual(['v0', 'v1', 'v2']);
    expect(got.newToday).toEqual({ day: '2026-12-31', count: INDEED_NEW_PER_DAY });
  });

  it('на следующие сутки счёт начинается заново', () => {
    const spent = { day: '2026-12-30', count: INDEED_NEW_PER_DAY };
    expect(capNewRecords(rows(1, 3), known, spent, NOW).newToday.count).toBe(3);
  });
});
