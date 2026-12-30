import { describe, expect, it } from 'vitest';
import { isReadingOverdue } from './readingOverdue';

const NOW = Date.parse('2026-12-31T06:00:00.000Z');
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
const read = { lastStatus: 'healthy', refreshIntervalMinutes: 60 } as const;

describe('«healthy» без чтения дольше двух промежутков не показывается', () => {
  it('два промежутка ещё в сроке, больше — уже нет', () => {
    expect(isReadingOverdue({ ...read, lastSyncAt: ago(120) }, NOW)).toBe(false);
    expect(isReadingOverdue({ ...read, lastSyncAt: ago(121) }, NOW)).toBe(true);
  });

  it('второй канал компании читается вдвое реже', () => {
    expect(isReadingOverdue({ ...read, channelTier: 2, lastSyncAt: ago(240) }, NOW)).toBe(false);
  });

  it('ошибка и ни разу не читанный имеют свои состояния', () => {
    expect(isReadingOverdue({ ...read, lastStatus: 'error', lastSyncAt: ago(999) }, NOW)).toBe(
      false,
    );
    expect(isReadingOverdue(read, NOW)).toBe(false);
  });
});
