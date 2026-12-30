import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { FeedClient } from '../freehire/feedClient';
import { buildJsonVacancy } from '../jsonVacancyRecord';
import { memoryCursorStore } from './cursorStore';
import { DEFAULT_LIMITS, readPortion, type PlatformPlan } from './partitionReader';

interface Part {
  readonly name: string;
}

const client = { pause: async () => {} } as unknown as FeedClient;
const context = { observedAt: '2026-12-24T00:00:00.000Z', sourceName: 'Test' };

const vacancy = (id: string): UnifiedVacancy =>
  buildJsonVacancy({
    sourceId: 'src-test',
    context,
    externalId: id,
    title: 'Engineer',
    company: 'Acme',
    isRemote: false,
    description: 'Text',
    skills: [],
    url: `https://example.com/${id}`,
    publishedAt: context.observedAt,
  });

/** `parts` — сколько записей в каждой части; страница по две. */
function plan(
  parts: Record<string, number>,
  extra: Partial<PlatformPlan<Part, string>> & { fail?: () => boolean } = {},
): PlatformPlan<Part, string> {
  return {
    roots: () =>
      Object.keys(parts)
        .map((name) => ({ name }))
        .reverse(),
    maxPages: 100,
    pageDelayMs: 0,
    async readPage(_client, part, page) {
      if (extra.fail?.()) throw new Error('boom');
      const total = parts[part.name] ?? 0;
      const items = Array.from({ length: total }, (_, i) => `${part.name}${i}`).slice(
        page * 2,
        page * 2 + 2,
      );
      return { items, total, more: page * 2 + 2 < total };
    },
    build: async (item) => vacancy(item),
    idOf: (item) => item,
    ...extra,
  };
}

function reader(p: PlatformPlan<Part, string>, limits = {}) {
  const store = memoryCursorStore();
  let clock = Date.parse(context.observedAt) + 5_000;
  /** `written: false` — запись улова упала, `commit` движок не вызвал. */
  return async (
    overrides: Partial<Parameters<typeof readPortion<Part, string>>[0]> = {},
    written = true,
  ) => {
    clock += 3_600_000 - 5_000;
    // Опрос помечает карточки временем своего начала, часы читателя идут чуть позже.
    const observedAt = new Date(clock).toISOString();
    clock += 5_000;
    const portion = await readPortion({
      plan: p,
      store,
      client,
      context: { ...context, observedAt },
      sourceId: 'src-test',
      limits: { ...DEFAULT_LIMITS, ...limits },
      now: () => clock,
      ...overrides,
    });
    if (written) portion.commit?.();
    return portion;
  };
}

const ids = (result: { vacancies: readonly UnifiedVacancy[] }) =>
  result.vacancies.map((v) => v.id.replace('src-test:', ''));

describe('чтение площадки порциями', () => {
  it('отдаёт порцию и продолжает с того же места, чтение всегда частичное', async () => {
    const read = reader(plan({ a: 3, b: 3 }), { maxItems: 3 });
    const first = await read();
    const second = await read();
    expect(ids(first)).toEqual(['a0', 'a1', 'a2']);
    expect(ids(second)).toEqual(['b0', 'b1', 'b2']);
    expect(first.partial).toBe(true);
    expect(first.dropObservedBefore).toBeUndefined();
  });

  it('после неудачи дочитывает с той же страницы и отдаёт прочитанное', async () => {
    let calls = 0;
    const read = reader(plan({ a: 6 }, { fail: () => ++calls === 2 }));
    expect(ids(await read())).toEqual(['a0', 'a1']);
    expect(ids(await read())).toEqual(['a2', 'a3', 'a4', 'a5']);
  });

  it('отказ на первой же странице — отказ площадки, а не пустой успех', async () => {
    const read = reader(plan({ a: 2 }, { fail: () => true }));
    await expect(read()).rejects.toThrow('boom');
  });

  it('снимает только после двух полных чистых обходов и только старше начала прошлого', async () => {
    const read = reader(plan({ a: 2 }));
    const first = await read();
    const second = await read();
    const third = await read();
    expect(first.dropObservedBefore).toBeUndefined();
    expect(second.dropObservedBefore).toBe('2026-12-24T01:00:00.000Z');
    expect(third.dropObservedBefore).toBe('2026-12-24T02:00:00.000Z');
  });

  it('пропущенная после пяти отказов часть запрещает снятие', async () => {
    let failing = false;
    const p = plan({ a: 2, b: 2 });
    const wrapped: PlatformPlan<Part, string> = {
      ...p,
      readPage: (c, part, page) => {
        if (failing && part.name === 'a') return Promise.reject(new Error('down'));
        return p.readPage(c, part, page);
      },
    };
    const read = reader(wrapped);
    await read();
    failing = true;
    for (let i = 0; i < 4; i += 1) await expect(read()).rejects.toThrow('down');
    await expect(read()).rejects.toThrow('down');
    const after = await read();
    expect(ids(after)).toEqual(['b0', 'b1']);
    expect(after.dropObservedBefore).toBeUndefined();
  });

  it('дробит часть, которую площадка целиком не отдаёт', async () => {
    const sizes: Record<string, number> = { big: 100, x: 2, y: 2 };
    const p = plan(sizes, {
      roots: () => [{ name: 'big' }],
      maxPerPartition: 10,
      split: (part) => (part.name === 'big' ? [{ name: 'x' }, { name: 'y' }] : undefined),
    });
    expect(ids(await reader(p)()).sort()).toEqual(['x0', 'x1', 'y0', 'y1']);
  });

  it('неделимая переполненная часть читается краем и ничего не снимает', async () => {
    const read = reader(plan({ a: 20 }, { maxPerPartition: 10, maxPages: 2 }));
    await read();
    const second = await read();
    expect(ids(second)).toHaveLength(4);
    expect(second.dropObservedBefore).toBeUndefined();
  });

  it('предел — на карточки площадки: сверх него новые не берутся, взятые обновляются', async () => {
    const read = reader(plan({ a: 10 }), { cap: 4 });
    const known = (id: string) => (id === 'src-test:a7' ? vacancy('a7') : undefined);
    const result = await read({ held: 2, getKnownVacancy: known });
    expect(ids(result)).toEqual(['a0', 'a1', 'a7']);
  });

  it('пустой ответ не подтверждает снятие, сколько бы раз ни пришёл', async () => {
    const sizes: Record<string, number> = { a: 4 };
    const read = reader(plan(sizes));
    await read();
    sizes.a = 0;
    for (let i = 0; i < 3; i += 1) expect((await read()).dropObservedBefore).toBeUndefined();
  });

  it('обвал числа записей начинает отсчёт двух полных обходов заново', async () => {
    const sizes: Record<string, number> = { a: 10 };
    const read = reader(plan(sizes));
    await read();
    await read();
    sizes.a = 4;
    expect((await read()).dropObservedBefore).toBeUndefined();
    sizes.a = 10;
    expect((await read()).dropObservedBefore).toBeUndefined();
    expect((await read()).dropObservedBefore).toBeDefined();
  });

  it('пустая страница посреди выдачи при большем total — обход не чистый', async () => {
    const p = plan({ a: 6 });
    let holes = false;
    const read = reader({
      ...p,
      readPage: async (c, part, page) =>
        holes && page === 1 ? { items: [], total: 6, more: false } : p.readPage(c, part, page),
    });
    await read();
    holes = true;
    expect((await read()).dropObservedBefore).toBeUndefined();
  });

  it('дробление без потерь обход не пачкает, дробление выборками — пачкает', async () => {
    for (const lossless of [true, false]) {
      const p = plan(
        { big: 4, x: 2, y: 2 },
        {
          roots: () => [{ name: 'big' }],
          maxPerPartition: 3,
          split: (part) => (part.name === 'big' ? [{ name: 'x' }, { name: 'y' }] : undefined),
          losslessSplit: lossless,
        },
      );
      const read = reader(p);
      await read();
      expect(Boolean((await read()).dropObservedBefore)).toBe(lossless);
    }
  });

  it('полное свежее окно не останавливает основной обход', async () => {
    const p = plan({ fresh: 40, a: 4 }, { roots: () => [{ name: 'a' }] });
    const fresh = { part: () => ({ name: 'fresh' }), changedAt: () => undefined };
    const read = reader({ ...p, fresh }, { maxItems: 8 });
    expect(ids(await read())).toEqual(expect.arrayContaining(['a0', 'a1', 'a2', 'a3']));
  });

  it('запись упала — место не сдвинулось, порция читается заново', async () => {
    const read = reader(plan({ a: 8 }), { maxItems: 2 });
    expect(ids(await read())).toEqual(['a0', 'a1']);
    expect(ids(await read({}, false))).toEqual(['a2', 'a3']);
    expect(ids(await read())).toEqual(['a2', 'a3']);
    expect(ids(await read())).toEqual(['a4', 'a5']);
  });

  it('счётчик отказов на первой странице помнится: мёртвая часть пропускается', async () => {
    const p = plan({ dead: 2, a: 2 }, { roots: () => [{ name: 'a' }, { name: 'dead' }] });
    const read = reader({
      ...p,
      readPage: async (c, part, page) => {
        if (part.name === 'dead') throw new Error('boom');
        return p.readPage(c, part, page);
      },
    });
    for (let i = 0; i < 5; i += 1) await expect(read()).rejects.toThrow('boom');
    expect(ids(await read())).toEqual(['a0', 'a1']);
  });

  it('отмена уходит наверх и не считается неудачей площадки', async () => {
    const abort = Object.assign(new Error('stop'), { name: 'AbortError' });
    const p = plan({ a: 4 });
    const read = reader({
      ...p,
      readPage: async (c, part, page) => {
        if (page === 1) throw abort;
        return p.readPage(c, part, page);
      },
    });
    await expect(read()).rejects.toThrow('stop');
  });

  it('квота карточек откладывает страницу на следующий опрос', async () => {
    const seen = new Set<string>();
    const p = plan(
      { a: 4 },
      {
        build: async (item, env) => {
          if (!seen.has(item)) {
            if (!env.takeDetail()) return 'defer';
            seen.add(item);
          }
          return vacancy(item);
        },
      },
    );
    const read = reader(p, { maxDetails: 3 });
    expect(ids(await read())).toEqual(['a0', 'a1', 'a2']);
    expect(ids(await read())).toEqual(['a2', 'a3']);
  });
});
