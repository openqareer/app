import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { needsReread, parseRereadSince, REREAD_SEATS } from './onceReread';
import { emptySourceObservations } from './sourceHealthVerdict';

const HOUR_MS = 60 * 60 * 1000;
const NOW = Date.parse('2026-12-22T18:00:00.000Z');
const SINCE = '2026-12-22T17:00:00Z';
const SINCE_MS = Date.parse(SINCE);

const source = (id: string, items = 0, readAgoMs = 2 * HOUR_MS): VacancySourceConfig => ({
  id,
  name: id,
  type: 'career_site',
  enabled: true,
  targetUrl: `https://${id}.example/jobs`,
  refreshIntervalMinutes: 720,
  itemsFoundTotal: items,
  itemsActiveTotal: items,
  channelTier: 1,
  lastSyncAt: new Date(NOW - readAgoMs).toISOString(),
});

describe('B886 — кого перечитать один раз', () => {
  it('сайт компании, у которого вакансии были, а теперь ноль', () => {
    const site = source('src-company-site-acme');
    expect(needsReread(site, true, SINCE_MS)).toBe(true);
    expect(needsReread(site, false, SINCE_MS)).toBe(false);
  });

  it('перечитанный после назначенного момента второй раз не берётся', () => {
    expect(needsReread(source('src-company-site-acme', 0, HOUR_MS / 2), true, SINCE_MS)).toBe(
      false,
    );
  });

  it.each([
    'src-company-site-acme',
    'ats-personio-acme',
    'ats-successfactors-jobs.acme.com',
    'ats-peopleforce-acme',
  ])('%s с вакансиями — пока не прочитан сборщиком, который берёт полный текст', (id) => {
    const before = { ...source(id, 7), lastSyncAt: '2026-12-21T10:00:00.000Z' };
    expect(needsReread(before, true, SINCE_MS)).toBe(true);
    const after = { ...before, lastSyncAt: '2026-12-22T05:00:00.000Z' };
    expect(needsReread(after, true, SINCE_MS)).toBe(false);
  });

  it('доска Teamtailor — только упёршаяся в первую сотню вакансий', () => {
    const board = (items: number, at: string) => ({
      ...source('ats-teamtailor-acme', items),
      lastSyncAt: at,
    });
    expect(needsReread(board(100, '2026-12-21T10:00:00.000Z'), true, SINCE_MS)).toBe(true);
    expect(needsReread(board(99, '2026-12-21T10:00:00.000Z'), true, SINCE_MS)).toBe(false);
    expect(needsReread(board(340, '2026-12-22T06:00:00.000Z'), true, SINCE_MS)).toBe(false);
  });

  it('пустая доска площадки ждёт обычного опроса', () => {
    expect(needsReread(source('ats-personio-acme', 0, 90 * HOUR_MS), true, SINCE_MS)).toBe(false);
  });

  it('другие площадки не трогает', () => {
    expect(needsReread(source('ats-greenhouse-acme', 5, 90 * HOUR_MS), true, SINCE_MS)).toBe(false);
    expect(needsReread(source('src-company-li-acme', 0, 90 * HOUR_MS), true, SINCE_MS)).toBe(false);
  });

  it('момент — только полное время UTC; пусто и off выключают', () => {
    expect(parseRereadSince(SINCE)).toBe(SINCE_MS);
    for (const raw of [undefined, '', 'off', 'on', '2026-12-22', '2026-13-40T00:00:00Z']) {
      expect(parseRereadSince(raw)).toBeUndefined();
    }
  });
});

describe('B886 — разовое перечитывание в волне', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const engineOf = (sources: VacancySourceConfig[], rereadSinceMs?: number) => {
    const pool = new MemoryVacancyPoolStore();
    for (const { id, lastSyncAt, itemsFoundTotal } of sources) {
      const readAt = lastSyncAt ?? new Date(NOW).toISOString();
      pool.saveSourceState({
        sourceId: id,
        lastSyncAt: readAt,
        lastStatus: 'healthy',
        itemsFoundTotal,
        itemsActiveTotal: itemsFoundTotal,
        observations: {
          ...emptySourceObservations(),
          lastNonEmptyReadingAt: '2026-12-10T00:00:00.000Z',
          schedule: {
            sourceId: id,
            consecutiveFailures: 0,
            lastAttemptAtMs: Date.parse(readAt),
            lastSuccessAtMs: Date.parse(readAt),
            lastStatusCode: 200,
            retryAfterUntilMs: null,
            hourlyRequestTimestamps: [],
            consecutiveUnchangedCount: 0,
            crawlDelaySeconds: null,
            robotsVerdict: 'allowed',
          },
        },
      });
    }
    const read: string[] = [];
    const engine = new MultiSourceVacancyEngine({
      sources,
      pool,
      fetcher: async ({ id }) => {
        read.push(id);
        return [];
      },
      ...(rereadSinceMs === undefined ? {} : { rereadSinceMs }),
    });
    return { engine, read };
  };

  it('обнулённый сайт читается, не дожидаясь своего срока, и ровно один раз', async () => {
    const { engine, read } = engineOf([source('src-company-site-acme')], SINCE_MS);
    await engine.syncDue(NOW);
    await engine.syncDue(NOW + 60_000);
    expect(read).toEqual(['src-company-site-acme']);
    expect(engine.getLastTickStats().rereadsLeft).toBe(0);
  });

  it('без назначенного момента и до него всё идёт по прежнему расписанию', async () => {
    for (const since of [undefined, NOW + HOUR_MS]) {
      const { engine, read } = engineOf([source('src-company-site-acme')], since);
      await engine.syncDue(NOW);
      expect(read).toEqual([]);
    }
  });

  it('занимает не больше своих мест, остальные достаются обычному опросу', async () => {
    const lost = Array.from({ length: REREAD_SEATS + 10 }, (_, i) =>
      source(`src-company-site-l${i}`),
    );
    const regular = Array.from({ length: 5 }, (_, i) => source(`ats-lever-r${i}`, 4, 90 * HOUR_MS));
    const { engine, read } = engineOf([...regular, ...lost], SINCE_MS);
    await engine.syncDue(NOW);
    expect(read.filter((id) => id.includes('-site-l'))).toHaveLength(REREAD_SEATS);
    expect(read.filter((id) => id.includes('-lever-r'))).toHaveLength(5);
    expect(engine.getLastTickStats().rereadsLeft).toBe(10);
  });

  it('в начале полосы каждый третий опрос обычный: медленный такт не отдаёт всё перечитыванию', async () => {
    const lost = Array.from({ length: REREAD_SEATS }, (_, i) => source(`src-company-site-l${i}`));
    const regular = Array.from({ length: 60 }, (_, i) =>
      source(`ats-lever-r${i}`, 4, 90 * HOUR_MS),
    );
    const { engine, read } = engineOf([...lost, ...regular], SINCE_MS);
    await engine.syncDue(NOW);
    expect(read.slice(0, 90).filter((id) => id.startsWith('ats-lever-'))).toHaveLength(30);
    expect(new Set(read).size).toBe(REREAD_SEATS + 60);
  });

  it('места делятся поровну между сайтами и площадками', async () => {
    const many = (prefix: string, items: number) =>
      Array.from({ length: REREAD_SEATS }, (_, i) => ({
        ...source(`${prefix}${i}`, items, 90 * HOUR_MS),
        // Обычный срок не подошёл: в полосе только перечитывание.
        refreshIntervalMinutes: 30 * 24 * 60,
      }));
    const { engine, read } = engineOf(
      [...many('src-company-site-', 0), ...many('ats-personio-', 9)],
      SINCE_MS,
    );
    await engine.syncDue(NOW);
    expect(read).toHaveLength(REREAD_SEATS);
    expect(read.filter((id) => id.startsWith('ats-personio-'))).toHaveLength(REREAD_SEATS / 2);
  });
});
