import { describe, expect, it } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';

const NOW = Date.parse('2026-12-30T00:00:00.000Z');
const HOUR = 60 * 60_000;

const source = (id: string, enabled = true): VacancySourceConfig => ({
  id,
  name: id,
  type: 'rss',
  enabled,
  targetUrl: `https://example.test/${id}`,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

const sources = () => [
  source('src-fh-xing'),
  source('src-fh-shine', false),
  source('src-not-a-platform'),
];
const xing = (at: number) => ({
  sourceId: 'src-fh-xing',
  name: 'src-fh-xing',
  lastReadAt: new Date(at).toISOString(),
});

describe('B886: площадка не читалась больше суток', () => {
  it('пустое чтение без ошибки считается, отчёт — раз в час и после перезапуска', async () => {
    const pool = new MemoryVacancyPoolStore();
    const engine = new MultiSourceVacancyEngine({
      sources: sources(),
      pool,
      fetcher: async () => [],
    });
    await engine.syncSource('src-fh-xing', undefined, NOW);

    expect(engine.reportStalePlatforms(NOW + HOUR)).toEqual([]);
    expect(engine.reportStalePlatforms(NOW + 25 * HOUR)).toEqual([xing(NOW)]);
    expect(engine.reportStalePlatforms(NOW + 25.5 * HOUR)).toEqual([]);

    const restarted = new MultiSourceVacancyEngine({ sources: sources(), pool });
    expect(restarted.reportStalePlatforms(NOW + 25.5 * HOUR)).toEqual([]);
    expect(restarted.reportStalePlatforms(NOW + 26 * HOUR)).toEqual([xing(NOW)]);
  });

  it('чтение с ошибкой не считается', async () => {
    let fails = false;
    const engine = new MultiSourceVacancyEngine({
      sources: sources(),
      fetcher: async () => {
        if (fails) throw new Error('vacancy_source_unreachable: 503');
        return [];
      },
    });
    await engine.syncSource('src-fh-xing', undefined, NOW);
    fails = true;
    await engine.syncSource('src-fh-xing', undefined, NOW + 23 * HOUR);

    expect(engine.reportStalePlatforms(NOW + 25 * HOUR)).toEqual([xing(NOW)]);
  });
});
