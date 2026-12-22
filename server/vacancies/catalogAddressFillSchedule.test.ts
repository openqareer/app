import { describe, expect, it } from 'vitest';
import { CRITICAL_FREE_MB } from './diskGuard';
import { ADDRESS_FILL_MIN_ROOM_MB, addressFillMode, fillWait } from './catalogAddressFillSchedule';

describe('B897: ворота дозаполнения адресов', () => {
  it('запас диска 5 ГБ, как у приёма пула', () => {
    expect(ADDRESS_FILL_MIN_ROOM_MB).toBe(5 * 1024);
    expect(ADDRESS_FILL_MIN_ROOM_MB).toBe(CRITICAL_FREE_MB);
  });

  it('ждёт при закрытых воротах WAL или нехватке диска, иначе идёт', () => {
    expect(fillWait(false, true)).toBe('wal');
    expect(fillWait(true, false)).toBe('disk');
    expect(fillWait(false, false)).toBe('wal');
    expect(fillWait(true, true)).toBeNull();
  });

  it('флаг: off и count, остальное — пишет', () => {
    expect(addressFillMode('off')).toBe('off');
    expect(addressFillMode('count')).toBe('count');
    expect(addressFillMode(undefined)).toBe('on');
  });
});
