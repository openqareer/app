import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { HostSilence } from './hostSilence';
import { TextFillSummary } from '../maintenance/textFillSummary';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { reasonForError } from './textFillFailures';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const NOW = Date.parse('2026-12-30T08:00:00.000Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DEAD = 'src-company-site-dead';
const LIVE = 'src-company-site-live';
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

/** Мёртвый сайт молчит (пока `state.deadAnswers` не вернёт его), живой отдаёт текст. */
function open() {
  const directory = mkdtempSync(join(tmpdir(), 'host-silence-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  for (const sourceId of [DEAD, LIVE]) {
    store.mergeSourceSlice(
      sourceId,
      Array.from({ length: 50 }, (_, index) => card(sourceId, index + 1)),
    );
  }
  const asked: string[] = [];
  const state = { deadAnswers: false };
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId, limit, excludeIds) =>
        store.loadVacanciesWithoutFullText(sourceId, limit, excludeIds),
      mergeSourceSlice: (sourceId, vacancies) => store.mergeSourceSlice(sourceId, vacancies),
      markExpired: (ids, atIso) => store.markExpired(ids, atIso),
      textAbsent: (vacancies) => store.markTextAbsent(vacancies),
      sourcesNeedingText: () => new Set([DEAD, LIVE]),
    },
    sourceIds: () => [DEAD, LIVE],
    fetchDetail: async (url) => {
      asked.push(url);
      if (url.startsWith(`https://${DEAD}.`) && !state.deadAnswers) {
        throw new TypeError('fetch failed');
      }
      return { status: 200, payload: PAGE };
    },
    sleep: async () => undefined,
    random: () => 0,
    familyPerTick: 3,
    maxInFlight: 8,
  });
  const run = async (minutes: number) => {
    let report = await backfill.step();
    for (let index = 1; index < minutes; index += 1) {
      vi.setSystemTime(Date.now() + MINUTE);
      report = await backfill.step();
    }
    vi.setSystemTime(Date.now() + MINUTE);
    return report;
  };
  const askedOf = (sourceId: string) =>
    asked.filter((url) => url.startsWith(`https://${sourceId}.`));
  return { run, askedOf, state };
}

describe('B911: сайт, который не отвечает, ждёт целиком', () => {
  it('50 карточек мёртвого сайта тратят не больше трёх мест за час, живой читается', async () => {
    const { run, askedOf } = open();
    const report = await run(55);
    expect(askedOf(DEAD)).toHaveLength(3);
    expect(new Set(askedOf(DEAD)).size).toBe(3);
    expect(askedOf(LIVE).length).toBeGreaterThanOrEqual(40);
    expect(report.pausedHosts).toBe(1);
  });

  it('после часа хватает одной пробы, и хост ждёт шесть часов', async () => {
    const { run, askedOf } = open();
    await run(55);
    vi.setSystemTime(Date.now() + HOUR);
    await run(30);
    expect(askedOf(DEAD)).toHaveLength(4);
    vi.setSystemTime(Date.now() + 6 * HOUR);
    await run(30);
    expect(askedOf(DEAD)).toHaveLength(5);
  });

  it('ответ хоста снимает счёт: сайт читается в обычном темпе', async () => {
    const { run, askedOf, state } = open();
    await run(10);
    state.deadAnswers = true;
    vi.setSystemTime(Date.now() + HOUR);
    const before = askedOf(DEAD).length;
    const report = await run(20);
    expect(askedOf(DEAD).length - before).toBeGreaterThanOrEqual(10);
    expect(report.pausedHosts).toBeUndefined();
  });
});

describe('B911: хосты на паузе видны в сводке', () => {
  it('сводка называет их число из последнего такта', () => {
    const summary = new TextFillSummary();
    const tick = { requested: 0, loaded: 0, gone: 0, failed: 0, throttled: 0 };
    summary.record({ ...tick, pausedHosts: 3 }, NOW);
    expect(summary.record({ ...tick, pausedHosts: 2 }, NOW + 10 * MINUTE)?.pausedHosts).toBe(2);
  });
});

describe('B911: счёт молчания хоста', () => {
  const failCards = (silence: HostSilence, host: string, count: number, at = NOW) =>
    Array.from({ length: count }, (_, index) => silence.failed(host, 's', `${host}:${index}`, at));

  it('три разные карточки: час, потом шесть, потом сутки', () => {
    const silence = new HostSilence();
    expect(failCards(silence, 'a', 3)).toEqual([0, 0, HOUR]);
    expect(silence.failed('a', 's', 'a:9', NOW + HOUR)).toBe(6 * HOUR);
    expect(silence.failed('a', 's', 'a:10', NOW + 7 * HOUR)).toBe(24 * HOUR);
    expect(silence.failed('a', 's', 'a:11', NOW + 31 * HOUR)).toBe(24 * HOUR);
  });

  it('одна и та же карточка хост не останавливает', () => {
    const silence = new HostSilence();
    const waits = Array.from({ length: 5 }, () => silence.failed('a', 's', 'a:1', NOW));
    expect(waits).toEqual([0, 0, 0, 0, 0]);
  });

  it('ответ снимает счёт и срок', () => {
    const silence = new HostSilence();
    failCards(silence, 'a', 3);
    silence.answered('a');
    expect(silence.paused(NOW)).toBe(0);
    expect(failCards(silence, 'a', 3)).toEqual([0, 0, HOUR]);
  });

  it('молчат больше восьми хостов разом — это наша сеть, паузы нет', () => {
    const silence = new HostSilence();
    const hosts = Array.from({ length: 12 }, (_, index) => `host-${index}`);
    const waits = Array.from({ length: 6 }, (_, round) =>
      hosts.map((host) => silence.failed(host, 's', `${host}:${round}`, NOW)),
    ).flat();
    expect(waits.every((wait) => wait === 0)).toBe(true);
    expect(silence.paused(NOW)).toBe(0);
  });
});

describe('B911: причины отказа соединения названы', () => {
  const coded = (code: string) =>
    reasonForError(Object.assign(new TypeError('fetch failed'), { cause: { code } }));

  it.each([
    ['UND_ERR_CONNECT_TIMEOUT', 'timeout'],
    ['UND_ERR_HEADERS_TIMEOUT', 'timeout'],
    ['UND_ERR_BODY_TIMEOUT', 'timeout'],
    ['EHOSTUNREACH', 'unreachable'],
    ['ENETUNREACH', 'unreachable'],
    ['ECONNABORTED', 'reset'],
    ['HPE_INVALID_CONSTANT', 'bad_http'],
  ])('%s → %s', (code, reason) => expect(coded(code)).toBe(reason));
});
