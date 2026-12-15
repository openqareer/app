import { describe, expect, it } from 'vitest';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';

const source = () => ({
  id: 'board',
  name: 'board',
  type: 'direct' as const,
  enabled: true,
  targetUrl: 'https://board.example.test/jobs',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

const engineOn = (pool: MemoryVacancyPoolStore) =>
  new MultiSourceVacancyEngine({ sources: [source()], pool, fetcher: async () => [] });

describe('состояние площадки после перезапуска', () => {
  it('расписание лежит только в планировщике и не теряется при следующей записи', async () => {
    const pool = new MemoryVacancyPoolStore();
    await engineOn(pool).syncSource('board');

    const restarted = engineOn(pool);
    const held = (restarted as unknown as { observations: Map<string, object> }).observations;
    expect(held.get('board')).not.toHaveProperty('schedule');
    await restarted.syncSource('board');

    const [saved] = pool.loadSourceStates(['board']);
    expect(saved?.observations?.schedule).toMatchObject({
      sourceId: 'board',
      consecutiveUnchangedCount: 2,
    });
  });
});
