import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { PoliteScheduler } from './politeScheduler';

const source = (id: string) => ({
  id,
  name: id,
  type: 'direct' as const,
  enabled: true,
  targetUrl: `https://${id}.example.test/jobs`,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

describe('запись состояния площадки и память', () => {
  afterEach(() => vi.restoreAllMocks());

  it('пишет расписание только своей площадки, не копируя расписания всего реестра', async () => {
    // На проде 220 тысяч площадок: копия всего реестра на каждый опрос — heap OOM.
    const exportAll = vi.spyOn(PoliteScheduler.prototype, 'exportState');
    const pool = new MemoryVacancyPoolStore();
    const engine = new MultiSourceVacancyEngine({
      sources: [source('first'), source('second')],
      pool,
      fetcher: async () => [],
    });

    await engine.syncSource('first');

    expect(exportAll).not.toHaveBeenCalled();
    const [saved] = pool.loadSourceStates(['first']);
    expect(saved?.observations?.schedule).toMatchObject({
      sourceId: 'first',
      consecutiveFailures: 0,
    });
    expect(saved?.observations?.schedule?.lastAttemptAtMs).toEqual(expect.any(Number));
  });
});

describe('PoliteScheduler.exportSourceState', () => {
  it('отдаёт копию расписания одной площадки и null для незнакомой', () => {
    const scheduler = new PoliteScheduler();
    scheduler.recordAttempt('a', { success: true, nowMs: 1_000 });

    const state = scheduler.exportSourceState('a');

    expect(state).toEqual(scheduler.exportState().a);
    expect(state).not.toBe(scheduler.exportSourceState('a'));
    expect(scheduler.exportSourceState('missing')).toBeNull();
  });
});
