import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useReadingPositions } from '../readingPosition';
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
