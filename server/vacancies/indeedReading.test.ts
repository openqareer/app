import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { emptySourceObservations } from './sourceHealthVerdict';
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

describe('крупный агрегатор читается по своему расписанию (Indeed стоял с 19.12)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  /** Состояние из базы 30.12: 129 004 открытых, в последнем улове три старых. */
  function engineWith(id: string) {
    const read: string[] = [];
    const pool = new MemoryVacancyPoolStore();
    const last = new Date(NOW - 2 * HOUR).toISOString();
    pool.saveSourceState({
      sourceId: id,
      lastSyncAt: last,
      lastStatus: 'healthy',
      itemsFoundTotal: 129_004,
      itemsActiveTotal: 129_004,
      observations: {
        ...emptySourceObservations(),
        firstReadingAt: last,
        lastReadingAt: last,
        lastReadingSucceeded: true,
        lastNonEmptyReadingAt: last,
        census: {
          total: 3,
          fresherThan30Days: 0,
          fresherThan90Days: 0,
          fresherThan180Days: 0,
          withEmployer: 3,
          withLink: 3,
          withDate: 3,
        },
      },
    });
    const engine = new MultiSourceVacancyEngine({
      pool,
      sources: [source(id), ...Array.from({ length: 40 }, (_, i) => source(`src-b${i}`))],
      fetcher: async (from) => {
        read.push(from.id);
        return [1, 2, 3].map((i) => vacancy(`${from.id}-old${i}`, NOW - 200 * DAY));
      },
    });
    return { engine, read };
  }

  it.each(['src-indeed', 'src-arbeitnow'])(
    '%s не ждёт очереди и не встаёт из-за трёх старых записей в выдаче',
    async (id) => {
      const { engine, read } = engineWith(id);
      expect(engine.getSourceHealth(id, NOW)?.liveness.pausedBecause).toBeNull();
      await engine.syncDue(NOW);
      await engine.sideReads();
      expect(read).toContain(id);
    },
  );
});
