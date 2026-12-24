import { describe, expect, it, vi } from 'vitest';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';

describe('B901: состояния площадок на старте обслуживания читаются один раз', () => {
  const reads = async (deferSourceStates: boolean) => {
    const pool = new MemoryVacancyPoolStore();
    const load = vi.spyOn(pool, 'loadSourceStates');
    const engine = new MultiSourceVacancyEngine({ pool, deferSourceStates });
    const atStart = load.mock.calls.length;
    await engine.restoreAsync(Date.now(), 250, { prune: false, backfill: false });
    return { atStart, total: load.mock.calls.length };
  };

  it('с отложенным чтением конструктор базу не читает', async () => {
    expect(await reads(true)).toEqual({ atStart: 0, total: 1 });
  });

  it('веб читает состояния сразу в конструкторе', async () => {
    expect((await reads(false)).atStart).toBe(1);
  });
});

describe('B886: пустое чтение на старте не пересчитывает срез', () => {
  it('пересчёт идёт после ошибки, а после пустого чтения берётся записанное число', () => {
    const pool = new MemoryVacancyPoolStore();
    const state = (sourceId: string, lastErrorMessage: string) => ({
      sourceId,
      lastStatus: 'degraded' as const,
      lastErrorMessage,
      itemsFoundTotal: 40,
      itemsActiveTotal: 40,
    });
    vi.spyOn(pool, 'loadSourceStates').mockReturnValue([
      state('src-test', 'empty_reading n=2 open=40'),
      state('src-other', 'fetch failed'),
    ]);
    const count = vi.spyOn(pool, 'countSourceSlice');
    const source = (id: string) => ({
      id,
      name: id,
      type: 'rss' as const,
      enabled: true,
      targetUrl: `https://${id}.example.test/feed`,
      refreshIntervalMinutes: 60,
      itemsFoundTotal: 0,
      itemsActiveTotal: 0,
    });

    new MultiSourceVacancyEngine({ pool, sources: [source('src-test'), source('src-other')] });

    expect(count.mock.calls.map(([id]) => id)).toEqual(['src-other']);
  });
});
