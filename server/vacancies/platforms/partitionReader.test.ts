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
    ...extra,
  };
}

function reader(p: PlatformPlan<Part, string>, limits = {}) {
  const store = memoryCursorStore();
  let clock = Date.parse(context.observedAt);
  return (overrides: Partial<Parameters<typeof readPortion<Part, string>>[0]> = {}) => {
    clock += 3_600_000;
    return readPortion({
      plan: p,
      store,
      client,
      context,
      sourceId: 'src-test',
      limits: { ...DEFAULT_LIMITS, ...limits },
      now: () => clock,
      ...overrides,
    });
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

  it('потолок вакансий обрывает обход без снятия', async () => {
    const read = reader(plan({ a: 10 }), { cap: 4 });
    expect(ids(await read())).toEqual(['a0', 'a1', 'a2', 'a3']);
    expect((await read()).dropObservedBefore).toBeUndefined();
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
