import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { missedStore } from './freehire/missedStore';
import { myCareersFutureParts } from './freehire/myCareersFutureFeed';
import { fileWalkStore, memoryWalkStore, type WalkStore } from './freehire/walkStore';
import { createFeedClient } from './freehire/feedClient';
import { createMyCareersFutureCardProbe } from './platforms/myCareersFutureCard';
import { checkUnseenLinks, UnseenLinkWalk } from './unseenLinkCheck';
import type { VacancyPoolStore } from './vacancyPoolStore';

const HOUR = 60 * 60 * 1000;
const context = { observedAt: '2026-12-25T00:00:00.000Z', sourceName: 'MyCareersFuture' };
const link = (id: string) => ({
  id: `src-fh-mycareersfuture:${id}`,
  url: `https://www.mycareersfuture.gov.sg/job/${id}`,
});
const ids = (...names: string[]) => new Set(names.map((name) => link(name).id));

/** Список площадки: `pages` — номера по страницам, `total` — сколько она называет. */
function site(pages: readonly (readonly string[] | 'refused')[], total: number) {
  return createFeedClient({
    fetchImpl: (async (input: string | URL | Request) => {
      const page = Number(new URL(String(input)).searchParams.get('page'));
      const names = pages[page] ?? [];
      if (names === 'refused') return new Response('', { status: 403 });
      const results = names.map((uuid) => ({
        uuid,
        title: 'Engineer',
        postedCompany: { name: 'Example' },
      }));
      return new Response(JSON.stringify({ results, total }));
    }) as typeof fetch,
    sleep: async () => {},
    robots: null,
    retries: 0,
  });
}

const full = (prefix: string) => Array.from({ length: 100 }, (_, i) => `${prefix}-${i}`);

async function walk(client: ReturnType<typeof site>) {
  const reading = myCareersFutureParts(context, {
    client,
    partSize: 100,
    store: memoryWalkStore(),
  });
  const sizes: number[] = [];
  for (;;) {
    const step = await reading.next();
    if (step.done) return { sizes, complete: step.value.complete };
    sizes.push(step.value.vacancies.length);
  }
}

describe('MyCareersFuture порциями', () => {
  it('отдаёт порции и считает чтение полным', async () => {
    const result = await walk(site([full('a'), full('b'), ['c']], 201));
    expect(result).toEqual({ sizes: [100, 100, 1], complete: true });
  });

  it('обрыв посреди списка: прочитанное отдано, чтение неполное', async () => {
    const result = await walk(site([full('a'), 'refused'], 250));
    expect(result).toEqual({ sizes: [100], complete: false });
  });

  it('сдвиг страниц: повторы не считаются, недостача против числа площадки — неполное', async () => {
    const result = await walk(site([full('a'), full('a'), ['c']], 201));
    expect(result).toEqual({ sizes: [100, 1], complete: false });
  });

  it('объявления без названия компании не делают полное чтение неполным', async () => {
    const client = createFeedClient({
      fetchImpl: (async () =>
        new Response(
          JSON.stringify({
            results: [{ uuid: 'x', title: 'Engineer' }],
            total: 1,
          }),
        )) as typeof fetch,
      sleep: async () => {},
      robots: null,
    });
    expect(await walk(client)).toEqual({ sizes: [], complete: true });
  });

  it('пустая страница раньше конца — неполное чтение', async () => {
    expect((await walk(site([full('a'), []], 5_000))).complete).toBe(false);
  });
});

describe('перезапуск посреди обхода', () => {
  const dir = mkdtempSync(join(tmpdir(), 'walk-'));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const list = () => site([full('a'), full('b'), ['c']], 201);
  const start = (store: WalkStore, nowMs: number) =>
    myCareersFutureParts(context, { client: list(), partSize: 100, store, now: () => nowMs });

  async function rest(reading: ReturnType<typeof start>) {
    const read: string[] = [];
    for (;;) {
      const step = await reading.next();
      if (step.done) return { read, end: step.value };
      read.push(...step.value.vacancies.map(({ id }) => id));
      step.value.commit();
    }
  }

  it('продолжает с записанной порции, помнит начало и номера', async () => {
    const path = join(dir, 'walk.json');
    const first = await start(fileWalkStore(path), 1_000).next();
    if (!first.done) first.value.commit();
    const { read, end } = await rest(start(fileWalkStore(path), 5_000));
    expect(read).toHaveLength(101);
    expect(read[0]).toBe(link('b-0').id);
    expect(end).toMatchObject({ complete: true, startedMs: 1_000 });
    expect(end.seen.size).toBe(201);
    expect(fileWalkStore(path).load()).toBeUndefined();
  });

  it('порция без записи читается заново', async () => {
    const store = memoryWalkStore();
    await start(store, 1_000).next();
    expect((await rest(start(store, 5_000))).read).toHaveLength(201);
  });

  it('обход, брошенный на сутки, начинается заново', async () => {
    const store = memoryWalkStore();
    store.save({ startedMs: 0, nextPage: 2, listed: ['z'], savedMs: 0 });
    const { read, end } = await rest(start(store, 25 * HOUR));
    expect(read).toHaveLength(201);
    expect(end.startedMs).toBe(25 * HOUR);
  });
});

describe('пометки «не увидели»', () => {
  const dir = mkdtempSync(join(tmpdir(), 'missed-'));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const live = [link('a'), link('b')];

  it('один пропуск не ведёт к вопросу; два с разницей в час — ведут и переживают перезапуск', () => {
    const path = join(dir, 'missed.json');
    const store = missedStore(path);
    expect(store.finishWalk(0, live, ids('a'))).toEqual({ once: 1, due: 0 });
    expect(store.finishWalk(HOUR - 1, live, ids('a'))).toEqual({ once: 1, due: 0 });
    expect(store.due()).toEqual([]);
    expect(store.finishWalk(HOUR, live, ids('a'))).toEqual({ once: 0, due: 1 });
    expect(missedStore(path).due()).toEqual([link('b')]);
  });

  it('увиденная снова начинает счёт заново', () => {
    const store = missedStore();
    store.finishWalk(0, live, ids('a'));
    store.finishWalk(HOUR, live, ids('a', 'b'));
    expect(store.finishWalk(2 * HOUR, live, ids('a'))).toEqual({ once: 1, due: 0 });
  });
});

describe('карточка MyCareersFuture', () => {
  const answer = (status: number, body: unknown) =>
    createMyCareersFutureCardProbe({
      fetchImpl: (async () => new Response(JSON.stringify(body), { status })) as typeof fetch,
    })(link('ab12').url);

  it('снята — только «Closed» и «номера нет»', async () => {
    expect(await answer(200, { status: { jobStatus: 'Closed' } })).toEqual({
      status: 200,
      pageSignal: 'closed',
    });
    expect(await answer(404, { message: 'UUID is not found in the database.' })).toEqual({
      status: 404,
    });
  });

  it('открыта заново — открыта, даже с датой удаления', async () => {
    const body = { status: { jobStatus: 'Re-open' }, metadata: { deletedAt: '2026-12-12' } };
    expect(await answer(200, body)).toEqual({ status: 200 });
  });

  it('чужой 404, отказ и незнакомый статус — не ответ о вакансии', async () => {
    for (const reply of [answer(404, {}), answer(500, {}), answer(200, {})]) {
      expect(await reply).toHaveProperty('error');
    }
  });

  async function check(jobStatus: string) {
    const missed = missedStore();
    missed.finishWalk(0, [link('ab12')], new Set());
    missed.finishWalk(HOUR, [link('ab12')], new Set());
    const expired: string[] = [];
    const seen: string[] = [];
    const pool = {
      loadUnseenLinks: () => [],
      markExpired: (gone: readonly string[]) => expired.push(...gone),
      markSeen: (open: readonly string[]) => seen.push(...open),
    } as unknown as VacancyPoolStore;
    const card = createMyCareersFutureCardProbe({
      fetchImpl: (async () =>
        new Response(JSON.stringify({ status: { jobStatus } }))) as typeof fetch,
    });
    const result = await checkUnseenLinks(
      pool,
      async () => ({ error: 'страницу не спрашиваем' }),
      ['src-fh-mycareersfuture'],
      new UnseenLinkWalk(0, () => 0, undefined, missed),
      // Позже начальной отметки «спрашивали» на срок повтора.
      24 * HOUR,
      undefined,
      card,
    );
    return { result, expired, seen, left: missed.due() };
  }

  it('два пропуска и закрытая карточка — снята одним ответом', async () => {
    const { expired, result, left } = await check('Closed');
    expect(expired).toEqual([link('ab12').id]);
    expect(result.goneLinks).toEqual([link('ab12')]);
    expect(left).toEqual([]);
  });

  it('два пропуска и открытая карточка — остаётся, пометка снята', async () => {
    const { expired, seen, left } = await check('Open');
    expect(expired).toEqual([]);
    expect(seen).toEqual([link('ab12').id]);
    expect(left).toEqual([]);
  });
});
