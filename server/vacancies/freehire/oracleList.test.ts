import { beforeEach, describe, expect, it } from 'vitest';
import { createFeedClient, resetFeedHostBackoff } from './feedClient';
import { atsBoardFeed, resetOracleCursors } from './atsFamilies';
import { ORACLE_FULL_READ_BOARDS } from './oracleList';

const ctx = { observedAt: '2026-12-24T00:00:00.000Z', sourceName: 'x' };
const LISTED = [...ORACLE_FULL_READ_BOARDS][0]!;
const OTHER = 'other.fa.ocs.oraclecloud.com/CX';

interface Page {
  readonly total?: number;
  readonly ids: readonly number[];
}

const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);
/** Доска из `size` вакансий; за смещением `cap` площадка отвечает пусто и `total 0`. */
const board =
  (size: number, cap = 10_000) =>
  (offset: number): Page =>
    offset >= cap
      ? { total: 0, ids: [] }
      : { total: size, ids: range(offset, Math.min(offset + 100, size, cap)) };

async function read(boardKey: string, page: (offset: number) => Page | 'fail') {
  const offsets: number[] = [];
  const client = createFeedClient({
    fetchImpl: (async (input: string | URL | Request) => {
      const offset = Number(String(input).match(/offset=(\d+)/)?.[1]);
      offsets.push(offset);
      const answer = page(offset);
      if (answer === 'fail') return new Response('', { status: 404 });
      const requisitionList = answer.ids.map((id) => ({ Id: String(id), Title: 'T' }));
      return new Response(
        JSON.stringify({ items: [{ TotalJobsCount: answer.total, requisitionList }] }),
      );
    }) as typeof fetch,
    sleep: async () => {},
  });
  const entry = { provider: 'oracle' as const, board: boardKey, company: 'Big', jobs: 0 };
  const reading = await atsBoardFeed(entry).list(client, ctx, 'ats-oracle-big');
  const count = new Set(reading.vacancies.map((vacancy) => vacancy.id)).size;
  // Повторы из перекрытия страниц наружу не отдаются: строк столько же, сколько номеров.
  expect(reading.vacancies.length).toBe(count);
  return { count, partial: reading.partial, offsets };
}

beforeEach(() => {
  resetOracleCursors();
  resetFeedHostBackoff();
});

describe('B911: доска Oracle из списка читается целиком за один опрос', () => {
  it('в списке десять досок', () => {
    expect(ORACLE_FULL_READ_BOARDS.size).toBe(10);
  });

  it('раздел узнаётся в любом регистре', async () => {
    const upper = LISTED.replace(/[^/]+$/, (site) => site.toUpperCase());
    expect((await read(upper, board(2_500))).partial).toBe(false);
  });

  it('полный срез за один опрос, страницы с перекрытием в 10 строк', async () => {
    const result = await read(LISTED, board(2_500));
    expect([result.count, result.partial]).toEqual([2_500, false]);
    expect(result.offsets.slice(0, 3)).toEqual([0, 90, 180]);
  });

  it('вакансия, закрытая во время листания, не уносит соседнюю между страницами', async () => {
    const shifted = (offset: number): Page => {
      const ids = offset === 0 ? range(0, 100) : range(1, 300).slice(offset, offset + 100);
      return { total: offset === 0 ? 300 : 299, ids };
    };
    const result = await read(LISTED, shifted);
    expect([result.count, result.partial]).toEqual([300, false]);
  });

  it.each([
    ['ответ без счётчика', (o: number): Page => ({ ...board(500)(o), total: o ? undefined : 500 })],
    [
      'пустая страница раньше конца',
      (o: number): Page => (o ? { total: 500, ids: [] } : board(500)(o)),
    ],
    ['ошибка на второй странице', (o: number) => (o ? ('fail' as const) : board(500)(o))],
    ['уникальных меньше счётчика', (o: number): Page => ({ total: 500, ids: board(400)(o).ids })],
  ])('%s — чтение частичное', async (_, page) => {
    expect((await read(LISTED, page)).partial).toBe(true);
  });

  it('доска на 9 500 вакансий читается полностью: предел считается по смещению', async () => {
    const result = await read(LISTED, board(9_500));
    expect([result.count, result.partial]).toEqual([9_500, false]);
  });

  it('ошибка посередине: прочитанное отдаётся без повторов', async () => {
    const result = await read(LISTED, (o) => (o >= 900 ? 'fail' : board(2_000)(o)));
    expect([result.count, result.partial]).toEqual([910, true]);
  });

  it('5 000 из 9 000, затем пусто со счётчиком 0: частичное', async () => {
    const result = await read(LISTED, board(9_000, 5_000));
    expect([result.count, result.partial]).toEqual([5_000, true]);
  });

  it.each([LISTED, OTHER])('первая страница пустая со счётчиком 0: частичное (%s)', async (key) => {
    const result = await read(key, () => ({ total: 0, ids: [] }));
    expect([result.count, result.partial]).toEqual([0, true]);
  });

  it('счётчик 0 на непустой странице не делает чтение полным', async () => {
    const result = await read(LISTED, (o) => ({ total: 0, ids: board(150)(o).ids }));
    expect(result.partial).toBe(true);
  });

  it('счётчик 0 на непустой странице посередине: сравнение с прежним ненулевым', async () => {
    const page = (o: number): Page => ({ total: o ? 0 : 500, ids: board(500)(o).ids });
    const result = await read(LISTED, page);
    expect([result.count, result.partial]).toEqual([500, false]);
  });

  it('дальше 10 000 площадка не отдаёт: доска остаётся частичной', async () => {
    const result = await read(LISTED, board(12_000));
    expect([result.count, result.partial]).toEqual([10_000, true]);
    expect(Math.max(...result.offsets)).toBeLessThan(10_000);
  });
});

describe('B911: остальные доски Oracle читаются порциями, как прежде', () => {
  it('доска, помещающаяся в один опрос, читается полностью', async () => {
    const result = await read(OTHER, board(1_200));
    expect([result.count, result.partial]).toEqual([1_200, false]);
  });

  it('круг из двух опросов остаётся частичным, следующий начинается с начала', async () => {
    const first = await read(OTHER, board(1_600));
    expect(first.partial).toBe(true);
    const second = await read(OTHER, board(1_600));
    expect(second.partial).toBe(true);
    expect((await read(OTHER, board(1_600))).offsets[0]).toBe(0);
  });

  it('закрытые между опросами не заменяют в счёте пропущенные живые', async () => {
    await read(OTHER, board(1_600));
    const alive = range(50, 1_600);
    const result = await read(OTHER, (o) => ({ total: 1_550, ids: alive.slice(o, o + 100) }));
    expect(result.partial).toBe(true);
  });

  it('вакансия, закрытая во время листания, не уносит соседнюю между страницами', async () => {
    const result = await read(OTHER, (offset) => {
      const ids = offset === 0 ? range(0, 100) : range(1, 300).slice(offset, offset + 100);
      return { total: offset === 0 ? 300 : 299, ids };
    });
    expect([result.count, result.partial]).toEqual([300, false]);
  });

  it('5 000 из 9 000, затем пусто и 0: порции остаются частичными, круг начинается заново', async () => {
    let last = await read(OTHER, board(9_000, 5_000));
    for (let poll = 1; poll < 4; poll += 1) {
      last = await read(OTHER, board(9_000, 5_000));
      expect(last.partial).toBe(true);
    }
    expect(last.offsets.at(-1)).toBeGreaterThanOrEqual(5_000);
    expect((await read(OTHER, board(9_000, 5_000))).offsets[0]).toBe(0);
  });

  it('пустой ответ без счётчика за 10 000 не делает чтение полным, круг начинается заново', async () => {
    let last = await read(OTHER, board(10_500));
    for (let poll = 1; poll < 7; poll += 1) last = await read(OTHER, board(10_500));
    expect(last.partial).toBe(true);
    expect((await read(OTHER, board(10_500))).offsets[0]).toBe(0);
  });

  it('ответ без счётчика — частичное чтение', async () => {
    expect((await read(OTHER, () => ({ ids: [1, 2] }))).partial).toBe(true);
  });
});
