import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { FeedClient } from '../freehire/feedClient';
import { memoryCursorStore } from './cursorStore';
import { DEFAULT_LIMITS, readPortion } from './partitionReader';
import { trudvsemPlan } from './trudvsem';

/** API «Работы России»: окно по времени изменения, выдача от новых к старым, страницы по 100. */
function api() {
  const records: { id: string; changed: number }[] = [];
  const asked: { from: number; to: number; page: number }[] = [];
  let down = false;
  const client = {
    pause: async () => {},
    async getJson(raw: string) {
      if (down) throw new Error('timeout');
      const url = new URL(raw);
      const from = Date.parse(url.searchParams.get('modifiedFrom')!);
      const to = Date.parse(url.searchParams.get('modifiedTo')!);
      const page = Number(url.searchParams.get('offset'));
      asked.push({ from, to, page });
      const found = records
        .filter((r) => r.changed >= from && r.changed <= to)
        .sort((a, b) => b.changed - a.changed);
      const vacancies = found.slice(page * 100, page * 100 + 100).map((r) => ({
        vacancy: {
          id: r.id,
          'job-name': `Инженер ${r.id}`,
          company: { name: 'ООО Ромашка' },
          duty: 'Работа',
          vac_url: `https://trudvsem.ru/vacancy/card/1/${r.id}`,
          'creation-date': new Date(r.changed).toISOString().slice(0, 10),
          // Как у площадки: местное время с поясом без двоеточия.
          date_modify: new Date(r.changed + 3 * 3_600_000).toISOString().slice(0, 19) + '+0300',
        },
      }));
      return { meta: { total: found.length }, results: found.length ? { vacancies } : {} };
    },
  } as unknown as FeedClient;
  return {
    client,
    asked,
    add(prefix: string, count: number, newest: number, stepMs = 1_000) {
      for (let i = 0; i < count; i += 1)
        records.push({ id: `${prefix}${i}`, changed: newest - i * stepMs });
    },
    setDown: (value: boolean) => (down = value),
  };
}

const HOUR = 3_600_000;
const START = Date.parse('2026-12-25T09:00:00Z');

/** Только свежее окно: основной обход пуст. */
const freshOnly: typeof trudvsemPlan = { ...trudvsemPlan, roots: () => [] };

function reader(source: ReturnType<typeof api>, plan = freshOnly, limits = {}, held = () => 0) {
  const store = memoryCursorStore();
  const known = new Map<string, UnifiedVacancy>();
  return async (nowMs: number) => {
    const result = await readPortion({
      plan,
      store,
      client: source.client,
      context: { observedAt: new Date(nowMs).toISOString(), sourceName: 'ТрудВсем' },
      sourceId: 'src-trudvsem',
      limits: { ...DEFAULT_LIMITS, ...limits },
      held: held() + known.size,
      getKnownVacancy: (id) => known.get(id),
      now: () => nowMs,
    });
    for (const v of result.vacancies) known.set(v.id, v);
    result.commit();
    return result.vacancies.map((v) => v.id.replace('src-trudvsem:', ''));
  };
}

describe('«Работа России»: свежее от последнего прочитанного времени', () => {
  it('выгрузка, опоздавшая на сутки, читается, а не выпадает из двух часов', async () => {
    const source = api();
    const read = reader(source);
    source.add('a', 3, START - 20 * HOUR);
    expect(await read(START)).toEqual(['a0', 'a1', 'a2']);
    // Опубликовано через сутки с временем изменения вскоре после прочитанного.
    source.add('b', 2, START - 19 * HOUR);
    expect(await read(START + 6 * HOUR)).toEqual(expect.arrayContaining(['b0', 'b1']));
    expect(source.asked.at(-1)?.from).toBe(START - 20 * HOUR - 10 * 60_000);
  });

  it('пустой ответ и отказ не двигают прочитанное время', async () => {
    const source = api();
    const read = reader(source);
    source.add('a', 1, START - HOUR);
    await read(START);
    const mark = START - HOUR - 10 * 60_000;
    await read(START + 10 * HOUR);
    expect(source.asked.at(-1)?.from).toBe(mark);
    source.setDown(true);
    expect(await read(START + 20 * HOUR)).toEqual([]);
    source.setDown(false);
    await read(START + 30 * HOUR);
    expect(source.asked.at(-1)?.from).toBe(mark);
  });

  it('что не влезло в опрос, дочитывается следующим — после новых', async () => {
    const source = api();
    const read = reader(source, freshOnly, { maxItems: 200 });
    source.add('a', 250, START - HOUR, 60_000);
    const first = await read(START);
    expect(first).toHaveLength(100);
    expect(first[0]).toBe('a0');
    const rest = [...(await read(START + HOUR)), ...(await read(START + 2 * HOUR))];
    expect(new Set([...first, ...rest]).size).toBe(250);
  });

  it('под потолком основной обход берёт самые свежие', async () => {
    const source = api();
    const plan = { ...trudvsemPlan, fresh: undefined, maxPerPartition: 150 };
    source.add('old', 200, Date.parse('2022-03-01T00:00:00Z'));
    source.add('new', 200, START - HOUR);
    const read = reader(source, plan, { cap: 1_000 }, () => 900);
    const taken = await read(START);
    expect(taken).toHaveLength(100);
    expect(taken.every((id) => id.startsWith('new'))).toBe(true);
  });
});
