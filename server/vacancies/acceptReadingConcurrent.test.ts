import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import type { VacancyPoolStore } from './vacancyPoolStore';

/**
 * B761: между счётом среза и записью в acceptReading появилась пауза (счёт идёт в потоке).
 * Волна и ручной запуск одной площадки не должны принять улов дважды и решить об отказе
 * от замены по устаревшему числу.
 */
const source: VacancySourceConfig = {
  id: 'src-big',
  name: 'Big',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://big.example/api',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

const card = (index: number): UnifiedVacancy => ({
  id: `big-${index}`,
  fingerprint: `fp-${index}`,
  title: `Role ${index}`,
  company: 'Company',
  description: '',
  requiredSkills: [],
  url: `https://big.example/${index}`,
  provenance: {
    sourceType: 'json_api',
    sourceId: source.id,
    sourceUrl: `https://big.example/${index}`,
    observedAt: new Date().toISOString(),
  },
  publishedAt: new Date().toISOString(),
  status: 'active',
});

describe('B761: параллельный приём одной площадки', () => {
  it('волна и ручной запуск читают площадку один раз, отказ от замены один и по свежему числу', async () => {
    const pool: VacancyPoolStore = new MemoryVacancyPoolStore();
    let stored = 300;
    let countCalls = 0;
    // Счёт идёт в «потоке» с паузой, как на проде: между счётом и записью цикл свободен.
    pool.countSourceSliceAsync = async () => {
      countCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 20));
      return { total: stored, active: stored };
    };
    const original = pool.mergeSourceSlice.bind(pool);
    pool.mergeSourceSlice = (...args) => {
      stored += 5;
      return original(...args);
    };
    let fetches = 0;
    const engine = new MultiSourceVacancyEngine({
      sources: [source],
      pool,
      fetcher: async () => {
        fetches += 1;
        return Array.from({ length: 10 }, (_, i) => card(i));
      },
    });

    const [wave, manual] = await Promise.all([engine.syncDue(), engine.syncSource(source.id)]);

    expect(fetches).toBe(1);
    const refused = [...wave, manual].filter((outcome) => outcome.replaceRefused);
    expect(refused.length).toBeGreaterThan(0);
    for (const outcome of refused)
      expect(outcome.replaceRefused).toEqual({ existing: 300, fetched: 10 });
    // Один приём: счёт перед отказом и счёт после записи, не по два на каждый запуск.
    expect(countCalls).toBe(2);

    // Следующий приём считает уже по новому числу: 305 записей, улов 10 — снова отказ, но existing новый.
    const next = await engine.syncSource(source.id);
    expect(next.replaceRefused).toEqual({ existing: 305, fetched: 10 });
  });
});
