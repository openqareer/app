import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FeedClient } from '../freehire/feedClient';
import { buildJsonVacancy } from '../jsonVacancyRecord';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { memoryCursorStore } from './cursorStore';
import { DEFAULT_LIMITS, readPortion, type PlatformPlan } from './partitionReader';

const SOURCE = 'src-fh-jobtech';

/** Часть выдачи — отрезок номеров `[from, to)`; страница по две записи. */
type Range = readonly [number, number];
interface Answer {
  readonly items: readonly number[];
  readonly total: number;
}

function platform(
  count: number,
  broken: (range: Range, page: number) => Partial<Answer> | undefined,
  extra: Partial<PlatformPlan<Range, number>> = {},
): PlatformPlan<Range, number> {
  return {
    roots: () => [[0, count]],
    maxPages: 200,
    pageDelayMs: 0,
    idOf: String,
    async readPage(_client, range, page) {
      const [from, to] = range;
      const all = Array.from({ length: to - from }, (_, i) => from + i);
      const answer = {
        items: all.slice(page * 2, page * 2 + 2),
        total: all.length,
        ...broken(range, page),
      };
      return { ...answer, more: answer.items.length === 2 };
    },
    build: async (item, env) =>
      buildJsonVacancy({
        sourceId: SOURCE,
        context: env.context,
        externalId: String(item),
        title: 'Engineer',
        company: 'Acme',
        isRemote: false,
        description: 'Text',
        skills: [],
        url: `https://example.com/${item}`,
        publishedAt: env.context.observedAt,
      }),
    ...extra,
  };
}

let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'platform-empty-'));
});
afterEach(() => rmSync(directory, { recursive: true, force: true }));

interface Scene {
  readonly walk: () => Promise<number>;
  /** С этого обхода площадка отвечает неполно. */
  readonly spoil: () => void;
}

/** Настоящее хранилище; один опрос — один обход. Отдаёт, сколько записей осталось. */
function scene(
  count: number,
  broken: (range: Range, page: number) => Partial<Answer> | undefined,
  extra: Partial<PlatformPlan<Range, number>> = {},
  limits = DEFAULT_LIMITS,
): Scene {
  let spoiled = false;
  const plan = platform(count, (range, page) => (spoiled ? broken(range, page) : undefined), extra);
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, `${Math.random()}.db`) });
  const store = memoryCursorStore();
  let clock = Date.parse('2026-12-24T00:00:00.000Z');
  return {
    spoil: () => void (spoiled = true),
    async walk() {
      clock += 3_600_000;
      const portion = await readPortion({
        plan,
        store,
        client: { pause: async () => {} } as unknown as FeedClient,
        context: { observedAt: new Date(clock).toISOString(), sourceName: 'Test' },
        sourceId: SOURCE,
        limits,
        now: () => clock,
      });
      pool.mergeSourceSlice(SOURCE, [...portion.vacancies], portion.dropObservedBefore);
      portion.commit();
      return pool.countSourceSlice(SOURCE).total;
    },
  };
}

/** Полный обход, затем два неполных подряд: сколько записей было и сколько осталось. */
async function kept({ walk, spoil }: Scene): Promise<readonly number[]> {
  const before = await walk();
  spoil();
  await walk();
  return [before, await walk()];
}

const zero = { items: [], total: 0 };
const at = (page: number, answer: Partial<Answer>) => (_range: Range, n: number) =>
  n === page ? answer : undefined;

describe('пустая страница или счётчик 0 — обход неполный, ничего не снимается', () => {
  it.each([
    ['первая', 0],
    ['средняя', 2],
    ['последняя, даже меньше процента выдачи', 100],
  ])('%s страница пустая или со счётчиком 0, два обхода подряд', async (_name, page) => {
    for (const answer of [{ items: [] }, zero, { total: 0 }, { total: undefined }]) {
      expect(await kept(scene(201, at(page, answer)))).toEqual([201, 201]);
    }
  });

  it('одной записи меньше названного числа — не снимается ничего', async () => {
    expect(await kept(scene(201, at(100, { items: [], total: 201 })))).toEqual([201, 201]);
  });

  it('часть молчит со счётчиком 0 — её записи остаются', async () => {
    const roots = (): Range[] => [
      [0, 10],
      [10, 20],
    ];
    const silent = (range: Range) => (range[0] === 10 ? zero : undefined);
    expect(await kept(scene(20, silent, { roots }))).toEqual([20, 20]);
  });

  it('потолок: исчезнувшая карточка снята после двух обходов, на её место взята новая', async () => {
    let gone = false;
    const plan = platform(10, () => undefined, {
      async readPage(_client, _range, page) {
        const all = Array.from({ length: 10 }, (_, i) => i).filter((i) => !gone || i !== 3);
        const items = all.slice(page * 2, page * 2 + 2);
        return { items, total: all.length, more: page * 2 + 2 < all.length };
      },
    });
    const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'cap.db') });
    const store = memoryCursorStore();
    const held = () => pool.loadSourceLinks(SOURCE).map((v) => v.url.split('/').pop());
    for (let walk = 1; walk <= 4; walk += 1) {
      const clock = Date.parse('2026-12-24T00:00:00.000Z') + walk * 3_600_000;
      const known = new Set(pool.loadSourceLinks(SOURCE).map((v) => v.id));
      const portion = await readPortion({
        plan,
        store,
        client: { pause: async () => {} } as unknown as FeedClient,
        context: { observedAt: new Date(clock).toISOString(), sourceName: 'Test' },
        sourceId: SOURCE,
        limits: { ...DEFAULT_LIMITS, cap: 6 },
        held: known.size,
        getKnownVacancy: (id) => (known.has(id) ? ({} as never) : undefined),
        now: () => clock,
      });
      pool.mergeSourceSlice(SOURCE, [...portion.vacancies], portion.dropObservedBefore);
      portion.commit();
      expect(pool.countSourceSlice(SOURCE).total).toBeLessThanOrEqual(6);
      if (walk === 1) expect(held()).toContain('3');
      gone = true;
    }
    expect(held()).not.toContain('3');
    expect(held()).toContain('6');
  });

  it('доля потолка: каждая корневая часть даёт свои самые свежие и дальше не листается', async () => {
    const asked: string[] = [];
    const plan = platform(20, () => undefined, {
      roots: () => [
        [0, 10],
        [10, 20],
      ],
      dropsByWalk: false,
      newestPerRoot: true,
      async readPage(_client, [from, to], page) {
        asked.push(`${from}:${page}`);
        const all = Array.from({ length: to - from }, (_, i) => from + i);
        return { items: all.slice(page * 2, page * 2 + 2), total: all.length, more: page < 4 };
      },
    });
    const portion = await readPortion({
      plan,
      store: memoryCursorStore(),
      client: { pause: async () => {} } as unknown as FeedClient,
      context: { observedAt: '2026-12-24T00:00:00.000Z', sourceName: 'Test' },
      sourceId: SOURCE,
      limits: { ...DEFAULT_LIMITS, cap: 6 },
      now: () => Date.parse('2026-12-24T00:00:00.000Z'),
    });
    expect(portion.vacancies.map((v) => v.url.split('/').pop()).sort()).toEqual(
      ['0', '1', '2', '10', '11', '12'].sort(),
    );
    expect(asked.sort()).toEqual(['0:0', '0:1', '10:0', '10:1']);
  });

  describe('разрезанная часть', () => {
    const halves: Partial<PlatformPlan<Range, number>> = {
      maxPerPartition: 8,
      losslessSplit: true,
      split: ([from, to]) => {
        const middle = from + Math.ceil((to - from) / 2);
        return [
          [from, middle],
          [middle, to],
        ];
      },
    };

    it('по-настоящему пустая половина не мешает: сумма сходится с числом целого', async () => {
      const size = 10;
      const plan = scene(10, () => undefined, {
        ...halves,
        split: ([from, to]) =>
          to - from === size
            ? [
                [0, 6],
                [6, size],
                [size, size],
              ]
            : undefined,
      });
      expect(await plan.walk()).toBe(10);
      await plan.walk();
      expect(await plan.walk()).toBe(10);
    });

    it('записей убыло, пока читались половины: число целой переспрошено, обход целый', async () => {
      let asked = 0;
      const shrinking = (range: Range, page: number) =>
        range[0] === 0 && range[1] === 20 && page === 0 && (asked += 1) === 1
          ? { total: 22 }
          : undefined;
      const store = memoryCursorStore();
      const plan = platform(20, shrinking, halves);
      for (let poll = 0; poll < 2; poll += 1) {
        const portion = await readPortion({
          plan,
          store,
          client: { pause: async () => {} } as unknown as FeedClient,
          context: { observedAt: '2026-12-24T00:00:00.000Z', sourceName: 'Test' },
          sourceId: SOURCE,
          limits: DEFAULT_LIMITS,
          now: () => Date.parse('2026-12-24T00:00:00.000Z'),
        });
        portion.commit();
      }
      expect(store.load(SOURCE)).toMatchObject({ dirty: false, baseline: 20 });
    });

    it('половина, ответившая нулём вместо записей, не даёт снимать', async () => {
      const silent = (range: Range) => (range[0] === 10 && range[1] === 20 ? zero : undefined);
      expect(await kept(scene(20, silent, halves))).toEqual([20, 20]);
    });
  });

  it('целый обход снимает пропавшую запись после двух обходов', async () => {
    let gone = false;
    const plan = platform(10, () => undefined, {
      async readPage(_client, _range, page) {
        const all = Array.from({ length: 10 }, (_, i) => i).filter((i) => !gone || i !== 3);
        const items = all.slice(page * 2, page * 2 + 2);
        return { items, total: all.length, more: page * 2 + 2 < all.length };
      },
    });
    const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'gone.db') });
    const store = memoryCursorStore();
    const counts: number[] = [];
    for (let walk = 1; walk <= 3; walk += 1) {
      const clock = Date.parse('2026-12-24T00:00:00.000Z') + walk * 3_600_000;
      const portion = await readPortion({
        plan,
        store,
        client: { pause: async () => {} } as unknown as FeedClient,
        context: { observedAt: new Date(clock).toISOString(), sourceName: 'Test' },
        sourceId: SOURCE,
        limits: DEFAULT_LIMITS,
        now: () => clock,
      });
      pool.mergeSourceSlice(SOURCE, [...portion.vacancies], portion.dropObservedBefore);
      portion.commit();
      counts.push(pool.countSourceSlice(SOURCE).total);
      gone = true;
    }
    expect(counts).toEqual([10, 10, 9]);
  });

  it('площадка без снятия обходом (EURES) не снимает и при целом обходе', async () => {
    const whole = scene(9, () => undefined, { dropsByWalk: false, maxPerPartition: 100 });
    await whole.walk();
    await whole.walk();
    expect(await whole.walk()).toBe(9);
  });
});
