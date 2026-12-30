import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import { MAX_READ_MS, useReadingPositions } from './readingPosition';
import { MultiSourceVacancyEngine, type SourceReading } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const refuse = () => {
  throw new Error('the fetcher must not reach any platform in this test');
};
const fetcher = (nowMs = 0) =>
  buildMultiSourceFetcher(refuse, refuse, undefined, { sleep: async () => {}, now: () => nowMs });
const registered = (id: string): VacancySourceConfig => ({
  ...DEFAULT_VACANCY_SOURCES.find((source) => source.id === id)!,
});
const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
const titles = (reading: unknown) =>
  (reading as Extract<SourceReading, { vacancies: unknown }>).vacancies.map((item) => item.title);

beforeEach(() => useReadingPositions(':memory:'));
afterEach(() => vi.unstubAllGlobals());

describe('Arbeitnow pages', () => {
  const page = (n: number) => `https://www.arbeitnow.com/api/job-board-api?page=${n}`;
  const job = (n: number) => ({
    slug: `role-${n}`,
    title: `Role ${n}`,
    company_name: 'Acme',
    description: 'text',
    url: `https://www.arbeitnow.com/jobs/companies/acme/role-${n}`,
    created_at: Math.floor(Date.now() / 1000),
  });
  const answer = (pages: Record<string, () => Response>): string[] => {
    const seen: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      seen.push(url);
      return (pages[url] ?? (() => new Response('nope', { status: 404 })))();
    });
    return seen;
  };
  const first = 'https://www.arbeitnow.com/api/job-board-api';
  const body = (n: number, next: string | null) => () => json({ data: [job(n)], links: { next } });

  it('follows links.next to the end and still only adds: the feed is a rolling window', async () => {
    const seen = answer({
      [first]: body(1, page(2)),
      [page(2)]: body(2, page(3)),
      [page(3)]: body(3, null),
    });

    const reading = await fetcher()(registered('src-arbeitnow'));

    expect(seen).toEqual([first, page(2), page(3)]);
    expect(titles(reading)).toEqual(['Role 1', 'Role 2', 'Role 3']);
    expect(reading).toMatchObject({ partial: true });
  });

  it.each([429, 403])('stops at the first %i and keeps what it has read', async (status) => {
    const seen = answer({
      [first]: body(1, page(2)),
      [page(2)]: () => new Response('slow down', { status }),
    });

    const reading = await fetcher()(registered('src-arbeitnow'));

    // На 403 общий путь чтения спрашивает ту же страницу ещё раз; дальше по ленте не идём.
    expect([...new Set(seen)]).toEqual([first, page(2)]);
    expect(seen.length).toBeLessThanOrEqual(3);
    expect(titles(reading)).toEqual(['Role 1']);
    expect(reading).toMatchObject({ partial: true });
  });

  const NOON = Date.parse('2026-12-27T12:00:00.000Z');
  const HOUR = 60 * 60 * 1000;
  /** Опросы одним источником с общими часами: что спросил каждый. */
  const polling = (sleep: (ms: number) => Promise<void> = async () => {}) => {
    const clock = { now: NOON };
    const read = buildMultiSourceFetcher(refuse, refuse, undefined, {
      sleep,
      now: () => clock.now,
    });
    const poll = async (seen: string[], at?: number) => {
      clock.now = at ?? clock.now + 2 * HOUR;
      seen.length = 0;
      const reading = await read(registered('src-arbeitnow'));
      return { asked: [...seen], reading };
    };
    return { clock, poll };
  };
  const threePages = (third: () => Response) =>
    answer({ [first]: body(1, page(2)), [page(2)]: body(2, page(3)), [page(3)]: third });
  const down = () => new Response('boom', { status: 500 });

  it('обрыв дальней страницы: следующий опрос читает первую и продолжает с места обрыва', async () => {
    let broken = true;
    const seen = threePages(() => (broken ? down() : body(3, null)()));
    const { poll } = polling();

    const cut = await poll(seen);
    broken = false;
    const resumed = await poll(seen);
    const after = await poll(seen);

    expect(cut.asked).toEqual([first, page(2), page(3)]);
    expect(titles(cut.reading)).toEqual(['Role 1', 'Role 2']);
    expect(resumed.asked).toEqual([first, page(3)]);
    expect(titles(resumed.reading)).toEqual(['Role 1', 'Role 3']);
    expect(after.asked).toEqual([first]);
    for (const { reading } of [cut, resumed, after])
      expect(reading).toMatchObject({ partial: true });
  });

  it('не больше трёх попыток дочитать ленту в сутки; на следующие сутки проход заново', async () => {
    const seen = threePages(down);
    const { poll } = polling();

    const day = [await poll(seen), await poll(seen), await poll(seen), await poll(seen)];
    const next = await poll(seen, NOON + 24 * HOUR);

    expect(day.map(({ asked }) => asked)).toEqual([
      [first, page(2), page(3)],
      [first, page(3)],
      [first, page(3)],
      [first],
    ]);
    expect(next.asked).toEqual([first, page(2), page(3)]);
  });

  it('дочитанная лента до конца суток читается только первой страницей', async () => {
    const seen = threePages(body(3, null));
    const { poll } = polling();

    await poll(seen);
    const sameDay = await poll(seen);
    const nextDay = await poll(seen, NOON + 24 * HOUR);

    expect(sameDay.asked).toEqual([first]);
    expect(nextDay.asked).toEqual([first, page(2), page(3)]);
  });

  it('срок чтения вышел: прочитанное отдаётся, остаток дочитывает следующий опрос', async () => {
    const seen = threePages(body(3, null));
    let slow = true;
    const { clock, poll } = polling(async () => {
      if (slow) clock.now += MAX_READ_MS;
    });

    const cut = await poll(seen);
    slow = false;
    const resumed = await poll(seen);

    expect(cut.asked).toEqual([first]);
    expect(resumed.asked).toEqual([first, page(2), page(3)]);
  });

  it('место обрыва переживает перезапуск службы', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'arbeitnow-'));
    const database = join(dir, 'pool.db');
    useReadingPositions(database);
    let broken = true;
    const seen = threePages(() => (broken ? down() : body(3, null)()));
    await polling().poll(seen);

    useReadingPositions(database);
    broken = false;
    const resumed = await polling().poll(seen, NOON + 2 * HOUR);

    expect(resumed.asked).toEqual([first, page(3)]);
    useReadingPositions(':memory:');
    rmSync(dir, { recursive: true, force: true });
  });

  it('после сбоя в начале суток следующий опрос читает всю ленту, после удачного — первую', async () => {
    let clock = Date.parse('2026-12-28T00:10:00.000Z');
    let down = true;
    const seen: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      seen.push(url);
      if (down) return new Response('boom', { status: 500 });
      return url === first ? body(1, page(2))() : body(2, null)();
    });
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const engine = new MultiSourceVacancyEngine({
      sources: [registered('src-arbeitnow')],
      pool,
      fetcher: buildMultiSourceFetcher(refuse, refuse, undefined, {
        sleep: async () => {},
        now: () => clock,
      }),
    });
    const poll = async () => {
      seen.length = 0;
      await engine.syncSource('src-arbeitnow', undefined, clock);
      clock += 2 * 60 * 60 * 1000;
      return [...seen];
    };

    await poll();
    down = false;

    expect(await poll()).toEqual([first, page(2)]);
    expect(await poll()).toEqual([first]);
    pool.close();
  });

  it('does not follow a next link to another host', async () => {
    const seen = answer({ [first]: body(1, 'https://elsewhere.example/api?page=2') });

    await fetcher()(registered('src-arbeitnow'));

    expect(seen).toEqual([first]);
  });

  it('stops at the page limit', async () => {
    let n = 1;
    const seen: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      seen.push(url);
      n += 1;
      return json({ data: [job(n)], links: { next: page(n) } });
    });

    await fetcher()(registered('src-arbeitnow'));

    expect(seen).toHaveLength(30);
  });
});
