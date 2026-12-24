import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { NetworkBackoff } from './textFillFailures';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const NOW = Date.parse('2026-12-24T08:00:00.000Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const OPENED = -1;
const STUCK = 'src-company-site-stuck';
const HEALTHY = 'src-company-site-healthy';
const PAGE = 'Полное описание вакансии со всеми разделами. '.repeat(8).trim();

const cleanups: (() => void)[] = [];
beforeEach(() => void vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  vi.useRealTimers();
});

function card(sourceId: string, n: number): UnifiedVacancy {
  const url = `https://${sourceId}.example.com/job/${n}`;
  const at = new Date(NOW - n * MINUTE).toISOString();
  return {
    id: `${sourceId}:${n}`,
    fingerprint: `${sourceId}:${n}`,
    title: `Role ${n}`,
    company: 'Acme',
    description: 'Инженер',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'career_site', sourceId, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}
const cards = (sourceId: string, count: number) =>
  Array.from({ length: count }, (_, index) => card(sourceId, index + 1));

/** Карточка 1 застрявшего сайта не отвечает по сети, всё остальное отдаёт текст. */
function open(options: { outage?: boolean; maxInFlight?: number; stuckCards?: number } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'net-backoff-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  store.mergeSourceSlice(STUCK, cards(STUCK, options.stuckCards ?? 1));
  store.mergeSourceSlice(HEALTHY, cards(HEALTHY, 30));
  const asked: string[] = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId, limit, excludeIds) => {
        const ids = store.peekDetailTextPriority(sourceId, limit, excludeIds);
        const head = store.reloadVacanciesWithoutFullText(sourceId, ids);
        return head.length > 0
          ? head
          : store.loadVacanciesWithoutFullText(sourceId, limit, excludeIds);
      },
      mergeSourceSlice: (sourceId, vacancies) => store.mergeSourceSlice(sourceId, vacancies),
      markExpired: (ids, atIso) => store.markExpired(ids, atIso),
      textAbsent: (vacancies) => store.markTextAbsent(vacancies),
      sourcesWithPriority: (sinceMs) => store.sourcesWithDetailTextPriority(sinceMs),
      prioritySettled: (ids) => store.settleDetailTextPriority(ids),
      sourcesNeedingText: () => new Set([STUCK, HEALTHY]),
    },
    sourceIds: () => [STUCK, HEALTHY],
    fetchDetail: async (url) => {
      asked.push(url.replace('https://', '').replace('.example.com/job/', ' '));
      if (options.outage || (url.startsWith(`https://${STUCK}.`) && url.endsWith('/1'))) {
        throw new TypeError('fetch failed');
      }
      return { status: 200, payload: PAGE };
    },
    sleep: async () => undefined,
    random: () => 0,
    familyPerTick: 3,
    maxInFlight: options.maxInFlight ?? 8,
  });
  const steps = async (count: number) => {
    let report = await backfill.step();
    for (let index = 1; index < count; index += 1) {
      vi.setSystemTime(Date.now() + MINUTE);
      report = await backfill.step();
    }
    vi.setSystemTime(Date.now() + MINUTE);
    return report;
  };
  const database = (store as unknown as { database: DatabaseSync }).database;
  const has = (table: string, id: string) =>
    database.prepare(`SELECT 1 FROM ${table} WHERE id = ?`).get(id) !== undefined;
  const stuckAsked = (n = 1) => asked.filter((item) => item === `${STUCK} ${n}`).length;
  return { store, asked, steps, has, stuckAsked };
}
const first = `${STUCK}:1`;

describe('B911: отказ сети не держит место вечно', () => {
  it('три отказа подряд снимают только приоритет', async () => {
    const { store, steps, has } = open();
    store.requestDetailTextPriority([first], 0, NOW - HOUR);
    await steps(2);
    expect(store.sourcesWithDetailTextPriority()).toEqual([STUCK]);
    await steps(3);
    expect(store.sourcesWithDetailTextPriority()).toEqual([]);
    expect(store.getVacancy(first)?.status).toBe('active');
    expect(has('vacancy_text_need', first)).toBe(true);
    expect(has('vacancy_text_absent', first)).toBe(false);
  });

  it('даже когда заняты все места, карточка уступает их другому сайту семейства', async () => {
    const { store, asked, steps } = open({ maxInFlight: 1 });
    store.requestDetailTextPriority([first], 0, NOW - HOUR);
    for (let hour = 0; hour < 3; hour += 1) {
      await steps(1);
      vi.setSystemTime(Date.now() + HOUR);
    }
    expect(store.sourcesWithDetailTextPriority()).toEqual([]);
    await steps(8);
    expect(asked.filter((item) => item.startsWith(HEALTHY)).length).toBeGreaterThanOrEqual(5);
  });

  it('отказ у всех хостов разом приоритет не снимает', async () => {
    const { store, steps } = open({ outage: true });
    store.requestDetailTextPriority([first], 0, NOW - HOUR);
    await steps(10);
    expect(store.sourcesWithDetailTextPriority()).toEqual([STUCK]);
  });

  it('в обычной очереди повтор откладывается, а доска читает остальные карточки', async () => {
    const { steps, stuckAsked } = open({ stuckCards: 4 });
    await steps(8);
    expect(stuckAsked(1)).toBe(3);
    expect(stuckAsked(2)).toBe(1);
    await steps(40);
    expect(stuckAsked(1)).toBe(3);
    vi.setSystemTime(Date.now() + HOUR);
    await steps(3);
    expect(stuckAsked(1)).toBe(4);
  });

  it('человек открыл карточку снова: она опять первая и спрашивается сразу', async () => {
    const { store, steps, stuckAsked } = open();
    store.requestDetailTextPriority([first], 0, NOW - HOUR);
    await steps(5);
    const before = stuckAsked();
    vi.setSystemTime(Date.now() + HOUR);
    store.requestDetailTextPriority([first], OPENED);
    expect(store.sourcesWithDetailTextPriority()).toEqual([STUCK]);
    await steps(1);
    expect(stuckAsked()).toBe(before + 1);
  });

  it('такт называет число мест, занятых приоритетом', async () => {
    const { store, steps } = open();
    store.requestDetailTextPriority([first], 0, NOW - HOUR);
    expect((await steps(1)).lanes?.priority).toBe(1);
    expect((await steps(6)).lanes?.priority).toBe(0);
  });
});

describe('B911: счёт отказов сети', () => {
  const HELD = 'ats-a';
  const failTimes = (backoff: NetworkBackoff, times: number, at = NOW) =>
    Array.from({ length: times }, () => {
      backoff.answered('ats-b', 'b:1');
      return backoff.failed(HELD, 'a:1', at);
    });

  it('откладывает на час, потом на шесть, потом на сутки', () => {
    const backoff = new NetworkBackoff();
    expect(failTimes(backoff, 3)).toEqual([false, false, true]);
    expect(backoff.deferred(HELD, NOW + HOUR - 1)).toEqual(['a:1']);
    expect(backoff.deferred(HELD, NOW + HOUR)).toEqual([]);
    expect(failTimes(backoff, 1, NOW + HOUR)).toEqual([true]);
    expect(backoff.deferred(HELD, NOW + 7 * HOUR - 1)).toEqual(['a:1']);
    expect(failTimes(backoff, 1, NOW + 7 * HOUR)).toEqual([true]);
    expect(backoff.deferred(HELD, NOW + 31 * HOUR - 1)).toEqual(['a:1']);
    expect(failTimes(backoff, 1, NOW + 31 * HOUR)).toEqual([true]);
    expect(backoff.deferred(HELD, NOW + 55 * HOUR)).toEqual([]);
  });

  it('долгий сбой у нас не откладывает карточки, сколько бы он ни длился', () => {
    const backoff = new NetworkBackoff();
    const sources = Array.from({ length: 12 }, (_, index) => `ats-${index}`);
    const results = Array.from({ length: 6 }, (_, hour) =>
      sources.map((source) => backoff.failed(source, `${source}:1`, NOW + hour * HOUR)),
    ).flat();
    expect(results).not.toContain(true);
  });

  it('повторное открытие человеком снимает паузу', () => {
    const backoff = new NetworkBackoff();
    failTimes(backoff, 3);
    backoff.reopen(HELD);
    expect(backoff.deferred(HELD, NOW)).toEqual([]);
  });

  it('успех между отказами обнуляет счёт', () => {
    const backoff = new NetworkBackoff();
    failTimes(backoff, 2);
    backoff.answered(HELD, 'a:1');
    expect(failTimes(backoff, 2)).toEqual([false, false]);
  });

  it('без ответов от других отказ считается раз в час', () => {
    const backoff = new NetworkBackoff();
    const results = Array.from({ length: 5 }, () => backoff.failed(HELD, 'a:1', NOW));
    expect(results).toEqual([false, false, false, false, false]);
    expect(backoff.failed(HELD, 'a:1', NOW + HOUR)).toBe(false);
    expect(backoff.failed(HELD, 'a:1', NOW + 2 * HOUR)).toBe(true);
  });
});
