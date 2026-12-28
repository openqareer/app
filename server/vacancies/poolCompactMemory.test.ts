import { describe, expect, it } from 'vitest';
import { readCompactMemory } from './poolCompactMemory';

const MB = 1024 * 1024;
const usage = (rssMb: number): NodeJS.MemoryUsage => ({
  rss: rssMb * MB,
  heapTotal: 1_100 * MB,
  heapUsed: 960 * MB,
  external: 22 * MB,
  arrayBuffers: 5 * MB,
});

describe('память для уплотнения (B878)', () => {
  it('отдаёт занятое, кучу, память вне кучи и доступное на сервере', () => {
    expect(
      readCompactMemory(
        () => usage(2_267),
        () => 1_150 * MB,
      ),
    ).toEqual({ rssMb: 2_267, heapUsedMb: 960, outsideHeapMb: 1_167, availableMb: 1_150 });
  });

  it('настоящая память читается', () => {
    expect(readCompactMemory()?.rssMb).toBeGreaterThan(0);
  });

  it('не прочиталась или пришла без числа — неизвестна, а не «хватает»', () => {
    const fails = () => {
      throw new Error('нет /proc');
    };
    expect(readCompactMemory(fails, () => 1)).toBeUndefined();
    expect(readCompactMemory(() => usage(1_700), fails)).toBeUndefined();
    expect(
      readCompactMemory(
        () => usage(1_700),
        () => 0,
      ),
    ).toBeUndefined();
    expect(
      readCompactMemory(
        () => usage(NaN),
        () => 3_500 * MB,
      ),
    ).toBeUndefined();
  });
});
