import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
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

  // Полный проход раз в сутки; его день берётся из сохранённого времени прошлого опроса.
  it.each([
    ['2026-12-27T10:00:00.000Z', 1],
    ['2026-12-26T23:50:00.000Z', 2],
  ])('after a poll at %s reads %i page(s)', async (lastSyncAt, pages) => {
    const seen = answer({ [first]: body(1, page(2)), [page(2)]: body(2, null) });
    const read = fetcher(Date.parse('2026-12-27T12:00:00.000Z'));

    const reading = await read({ ...registered('src-arbeitnow'), lastSyncAt });

    expect(seen).toHaveLength(pages);
    expect(reading).toMatchObject({ partial: true });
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
