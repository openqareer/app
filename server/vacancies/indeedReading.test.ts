import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';

const NOW = Date.parse('2026-12-31T06:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const source = (id: string): VacancySourceConfig => ({
  id,
  name: id,
  type: 'json_api',
  enabled: true,
  targetUrl: `https://${id}.example.test/`,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

const vacancy = (id: string, publishedMs: number): UnifiedVacancy => ({
  id,
  fingerprint: id,
  title: 'COO',
  company: 'CMT Digital',
  description: 'Описание',
  requiredSkills: [],
  url: `https://example.test/${id}`,
  provenance: {
    sourceType: 'json_api',
    sourceId: 'src-indeed',
    sourceUrl: `https://example.test/${id}`,
    observedAt: new Date(publishedMs).toISOString(),
  },
  publishedAt: new Date(publishedMs).toISOString(),
  status: 'active',
});

describe('Indeed читается по своему часу (19.12–30.12 не читался ни разу)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it('не ждёт очереди за площадками, которые не читали дольше', async () => {
    const read: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources: [source('src-indeed'), ...Array.from({ length: 40 }, (_, i) => source(`src-b${i}`))],
      fetcher: async (from) => {
        read.push(from.id);
        return [vacancy(`${from.id}-${read.length}`, Date.now())];
      },
    });
    await engine.syncSource('src-indeed', undefined, NOW);
    read.length = 0;

    vi.setSystemTime(NOW + 2 * HOUR);
    await engine.syncDue(Date.now());
    await engine.sideReads();

    expect(read).toContain('src-indeed');
  });

  it('не приостанавливается по выдаче из одних старых вакансий', async () => {
    let calls = 0;
    const engine = new MultiSourceVacancyEngine({
      sources: [source('src-indeed')],
      fetcher: async () => {
        calls += 1;
        return [vacancy(`old${calls}`, NOW - 200 * DAY)];
      },
    });
    await engine.syncSource('src-indeed', undefined, NOW);
    expect(engine.getSourceHealth('src-indeed', NOW)?.liveness.pausedBecause).toBeNull();

    vi.setSystemTime(NOW + 2 * HOUR);
    await engine.syncDue(Date.now());
    await engine.sideReads();

    expect(calls).toBe(2);
  });
});
