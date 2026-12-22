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
