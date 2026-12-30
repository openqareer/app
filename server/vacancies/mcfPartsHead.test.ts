import { beforeEach, describe, expect, it } from 'vitest';
import { createFeedClient, resetFeedHostBackoff } from './freehire/feedClient';
import { myCareersFutureParts } from './freehire/myCareersFutureFeed';
import {
  HEAD_MAX_PAGES,
  MAX_REFUSAL_HOLD_MS,
  MCF_MIN_GAP_MS,
} from './freehire/myCareersFutureLimits';
import { memoryWalkStore, type WalkStore } from './freehire/walkStore';

const HOUR = 60 * 60 * 1000;
const context = { observedAt: '2026-12-29T00:00:00.000Z', sourceName: 'MyCareersFuture' };
const full = (prefix: string) => Array.from({ length: 100 }, (_, i) => `${prefix}-${i}`);
const jobId = (name: string) => `src-fh-mycareersfuture:${name}`;

type Reply = readonly string[] | { readonly status: number; readonly retryAfter?: string } | 'cut';

/** Список площадки: ответ по номеру страницы и номеру запроса; время идёт только паузами. */
function site(answer: (page: number, call: number) => Reply, total: number) {
  const clock = { now: 0 };
  const pages: number[] = [];
  const starts: number[] = [];
  const client = createFeedClient({
    fetchImpl: (async (input: string | URL | Request) => {
      const page = Number(new URL(String(input)).searchParams.get('page'));
      pages.push(page);
      starts.push(clock.now);
      const reply = answer(page, pages.length);
      if (reply === 'cut') return new Response('{"results":[{"uu');
      if ('status' in reply) {
        const headers = reply.retryAfter ? { 'retry-after': reply.retryAfter } : undefined;
        return new Response('', { status: reply.status, headers });
      }
      const results = reply.map((uuid) => ({
        uuid,
        title: 'Engineer',
        postedCompany: { name: 'Example' },
      }));
      return new Response(JSON.stringify({ results, total }));
    }) as typeof fetch,
    sleep: async (ms) => void (clock.now += ms),
    robots: null,
    retries: 0,
  });
  return { client, pages, starts, now: () => clock.now };
}

const LIST = [full('a'), full('b'), ['c']];
const stable = (page: number): Reply => LIST[page] ?? [];
const open = (list: ReturnType<typeof site>, store: WalkStore) =>
  myCareersFutureParts(context, { client: list.client, store, partSize: 100, now: list.now });

async function walk(list: ReturnType<typeof site>, store: WalkStore = memoryWalkStore()) {
  const reading = open(list, store);
  const read: string[] = [];
  for (;;) {
    const step = await reading.next();
    if (step.done) return { read, end: step.value, store };
    read.push(...step.value.vacancies.map(({ id }) => id));
    step.value.commit();
  }
}

beforeEach(resetFeedHostBackoff);

describe('дочитывание первых страниц', () => {
  it('берёт вакансию, добавленную во время обхода, и останавливается на странице без новых', async () => {
    // Второй запрос первой страницы: сверху появилась новая, остальные сдвинулись.
    const list = site(
      (page, call) => (call > 3 && page === 0 ? ['new', ...full('a').slice(0, 99)] : stable(page)),
      202,
    );
    const { read, end } = await walk(list);
    expect(read).toContain(jobId('new'));
    expect(list.pages).toEqual([0, 1, 2, 0, 1]);
    expect(end.complete).toBe(true);
  });

  it('за пределом страниц обход не полный и начинается заново без отдыха', async () => {
    const list = site((page, call) => (call > 3 ? full(`n${call}`) : stable(page)), 201);
    const { end, store } = await walk(list);
    expect(list.pages).toHaveLength(3 + HEAD_MAX_PAGES);
    expect(end.complete).toBe(false);
    expect(store.load()).toBeUndefined();
    expect(store.restingUntil()).toBeUndefined();
  });

  it('отказ страницы при дочитывании: не полный, следующее чтение дочитывает, а не обходит', async () => {
    const store = memoryWalkStore();
    const broken = site((page, call) => (call > 3 ? { status: 502 } : stable(page)), 201);
    expect((await walk(broken, store)).end.complete).toBe(false);
    expect(store.load()?.headPage).toBe(0);

    const healed = site(stable, 201);
    expect((await walk(healed, store)).end.complete).toBe(true);
    expect(healed.pages).toEqual([0]);
  });

  it('перезапуск во время дочитывания продолжает с его страницы', async () => {
    const store = memoryWalkStore();
    const shifted = site((page, call) => (call > 3 ? full(`n${page}`) : stable(page)), 401);
    const reading = open(shifted, store);
    for (let part = 0; part < 5; part += 1) {
      const step = await reading.next();
      if (!step.done) step.value.commit();
    }
    const resumedFrom = store.load()!.headPage!;
    expect(resumedFrom).toBeGreaterThan(0);

    const after = site((page) => full(`n${Math.max(0, page - 1)}`), 401);
    await walk(after, store);
    expect(after.pages).toEqual([...Array(resumedFrom + 1).keys()]);
  });

  it('после паузы берёт и добавленное сверху, и то, до чего не дошло', async () => {
    const store = memoryWalkStore();
    const head = [full('n0'), full('n1'), full('n2')];
    const broken = site((page, call) => {
      if (call <= 3) return stable(page);
      return page < 2 ? head[page]! : { status: 502 };
    }, 501);
    await walk(broken, store);
    expect(store.load()?.headPage).toBe(2);

    // За паузу сверху добавилась сотня: всё прежнее съехало на страницу.
    const later = [full('late'), ...head, full('a')];
    const { read, end } = await walk(
      site((page) => later[page]!, 601),
      store,
    );
    expect(read).toContain(jobId('late-0'));
    expect(read).toContain(jobId('n2-0'));
    expect(end.complete).toBe(true);
  });

  it('страница, что не читается сутки, не держит место вечно', async () => {
    const store = memoryWalkStore();
    store.save({ startedMs: 0, nextPage: 1, listed: full('a'), savedMs: 0 });
    const list = site((page) => (page === 1 ? { status: 502 } : stable(page)), 201);
    await walk(list, store);
    expect(store.load()?.savedMs).toBe(0);
  });

  it('долгий Retry-After место не теряет', async () => {
    const store = memoryWalkStore();
    const held = site(
      (page) => (page === 1 ? { status: 429, retryAfter: '90000' } : stable(page)),
      201,
    );
    await walk(held, store);
    const after = myCareersFutureParts(context, {
      client: site(stable, 201).client,
      store,
      partSize: 100,
      now: () => store.restingUntil()!,
    });
    const step = await after.next();
    expect(step.done ? [] : step.value.vacancies.map(({ id }) => id)).toContain(jobId('b-0'));
  });
});

describe('отказ площадки и темп', () => {
  it.each([429, 403])('%i останавливает без повторов и держит час', async (status) => {
    const list = site((page) => (page === 1 ? { status } : stable(page)), 201);
    const { end, store } = await walk(list);
    expect(list.pages).toEqual([0, 1]);
    expect(end.complete).toBe(false);
    expect(store.load()?.nextPage).toBe(1);
    expect(store.restingUntil()).toBe(list.starts[1]! + HOUR);
  });

  it('ждёт по Retry-After, если он дольше часа', async () => {
    const list = site(() => ({ status: 429, retryAfter: '7200' }), 201);
    const store = memoryWalkStore();
    await expect(walk(list, store)).rejects.toThrow('429');
    expect(list.pages).toEqual([0]);
    expect(store.restingUntil()).toBe(2 * HOUR);
  });

  it('непомерный Retry-After держит не дольше двух суток', async () => {
    const list = site(() => ({ status: 429, retryAfter: '999999999999' }), 201);
    const store = memoryWalkStore();
    await expect(walk(list, store)).rejects.toThrow('429');
    expect(store.restingUntil()).toBe(MAX_REFUSAL_HOLD_MS);
  });

  it('503 повторяет, как и раньше', async () => {
    const list = site((page, call) => (call === 2 ? { status: 503 } : stable(page)), 201);
    expect((await walk(list)).end.complete).toBe(true);
    expect(list.pages).toEqual([0, 1, 1, 2, 0]);
  });

  it('оборванная страница: повторы, потом стоп, место остаётся', async () => {
    const list = site((page) => (page === 1 ? 'cut' : stable(page)), 201);
    const { end, store } = await walk(list);
    expect(list.pages).toEqual([0, 1, 1, 1]);
    expect(end.complete).toBe(false);
    expect(store.load()?.nextPage).toBe(1);
    expect(store.restingUntil()).toBeUndefined();
  });

  it('между началами запросов не меньше трёх секунд', async () => {
    const list = site(stable, 201);
    await walk(list);
    const gaps = list.starts.slice(1).map((at, i) => at - list.starts[i]!);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(MCF_MIN_GAP_MS);
  });

  it('полный обход начинает сутки отдыха', async () => {
    const list = site(stable, 201);
    const { store } = await walk(list);
    expect(store.restingUntil()).toBe(list.now() + 24 * HOUR);
    expect(store.load()).toBeUndefined();
  });
});
