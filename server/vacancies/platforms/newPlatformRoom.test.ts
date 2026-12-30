import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useReadingPositions } from '../readingPosition';
import { platformCap } from './flags';
import { hasPlatformRoom, takePlatformRoom } from './newPlatformRoom';

const T0 = Date.UTC(2026, 11, 31, 10);
const room = (held: number, cap = 10_000, nowMs = T0) =>
  takePlatformRoom('trudvsem', { cap, held, perRead: 3_000, nowMs });

describe('место под новые площадки', () => {
  beforeEach(() => useReadingPositions(':memory:'));
  afterEach(() => vi.unstubAllEnvs());

  it('за сутки новые площадки вместе берут не больше 5 000', () => {
    expect(room(0).cap).toBe(3_000);
    const korea = { cap: 500, held: 0, perRead: 3_000, nowMs: T0 };
    expect(takePlatformRoom('jobkorea', korea).cap).toBe(500);
    expect(room(3_000).cap).toBe(4_500);
    expect(room(4_500).cap).toBe(4_500);
    expect(room(4_500, 10_000, T0 + 86_400_000).cap).toBe(7_500);
  });

  it('у «Работы России» занято 18 087: новых до 10 000 всего, 5 000 в сутки', () => {
    const cap = platformCap('trudvsem', {});
    const day = (n: number) => T0 + n * 86_400_000;
    expect(room(18_087, cap).cap).toBe(21_087);
    expect(room(21_087, cap).cap).toBe(23_087);
    expect(room(23_087, cap).cap).toBe(23_087);
    expect(room(23_087, cap, day(1)).cap).toBe(26_087);
    expect(room(26_087, cap, day(1)).cap).toBe(28_000);
    expect(room(28_000, cap, day(2)).cap).toBe(28_000);
  });

  it('не взятое возвращается в сутки', () => {
    room(0).settle(100);
    expect(room(100).cap).toBe(3_100);
    expect(room(3_100).cap).toBe(5_000);
  });

  it('потолок площадки не превышается, лишнее уже записанное не трогается', () => {
    expect(room(9_900).cap).toBe(10_000);
    expect(room(12_000).cap).toBe(10_000);
  });

  it('ноль в настройке останавливает новые, прежние площадки не меняются', () => {
    vi.stubEnv('OPENQAREER_PLATFORMS_NEW_CARDS_PER_DAY', '0');
    expect(room(700).cap).toBe(700);
    const jobtech = { cap: 52_000, held: 0, perRead: 3_000, nowMs: T0 };
    expect(takePlatformRoom('jobtech', jobtech).cap).toBe(52_000);
  });

  it('меньше 12,5 ГБ на диске — новых нет', () => {
    expect(hasPlatformRoom(12_799)).toBe(false);
    expect(hasPlatformRoom(12_800)).toBe(true);
    expect(hasPlatformRoom(undefined)).toBe(true);
  });
});
