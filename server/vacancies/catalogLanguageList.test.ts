// B918: фильтр читает базу синхронно, поэтому просмотр строк ограничен на весь запрос, а не на
// город. Недочитанный список продолжается с места остановки каждого города и не выглядит пустым.
import { describe, expect, it } from 'vitest';
import {
  decodeFrom,
  encodeFrom,
  FILTER_SCAN_BUDGET,
  languageList,
  type PlaceCursors,
} from './catalogLanguageList';
import type { CatalogEntriesPage, CatalogEntriesQuery } from './vacancyCatalogProjection';

interface Asked {
  readonly places: readonly string[];
  readonly salaryFrom?: number;
  readonly from?: PlaceCursors;
}

function read(request: Asked, page: (place: string) => Partial<CatalogEntriesPage> = () => ({})) {
  const asked: CatalogEntriesQuery[] = [];
  const list = languageList(
    {},
    (query) => {
      asked.push(query);
      return { items: [], total: 0, ...page(query.place!) };
    },
    { code: 'de', perPlace: 150, ...request },
  );
  return { asked, list: list! };
}

const CITIES = Array.from({ length: 20 }, (_, index) => `city-${index}`);
const cursor = (publishedMs: number, key: string) => ({ publishedMs, key });

describe('B918: списки языка читают базу с пределом', () => {
  it('с фильтром все города вместе просматривают не больше общего предела', () => {
    const { asked } = read({ places: CITIES, salaryFrom: 300_000 });

    expect(asked).toHaveLength(CITIES.length);
    const scanned = asked.reduce((sum, query) => sum + (query.scanCap ?? Infinity), 0);
    expect(scanned).toBeLessThanOrEqual(FILTER_SCAN_BUDGET);
  });

  it('у одного города предел не выше, чем у русского списка', () => {
    expect(read({ places: ['berlin'], salaryFrom: 300_000 }).asked[0]!.scanCap).toBe(4000);
  });

  it('без фильтра предел не задаётся: читаются свежие строки по индексу', () => {
    expect(read({ places: CITIES }).asked[0]!.scanCap).toBeUndefined();
  });
});

describe('B918: список продолжается', () => {
  const unfinished = (place: string) =>
    place === 'munich' ? { nextCursor: cursor(5, 'abc') } : {};

  it('помнит, где остановился каждый недочитанный город', () => {
    const { list } = read({ places: ['berlin', 'munich'], salaryFrom: 1 }, unfinished);

    expect(list.keys).toEqual([]);
    expect(list.next).toEqual({ munich: cursor(5, 'abc') });
  });

  it('дочитанный список продолжения не предлагает', () => {
    expect(read({ places: ['berlin'] }).list.next).toBeUndefined();
  });

  it('продолжение читает только недочитанные города, каждый со своего места', () => {
    const from = { munich: cursor(5, 'abc'), london: cursor(9, 'zzz') };
    const { asked } = read({ places: ['berlin', 'munich'], from });

    expect(asked.map((query) => [query.place, query.after])).toEqual([['munich', from.munich]]);
  });

  it('место остановки переживает адрес страницы', () => {
    const next = { berlin: cursor(1_766_000_000_000, '1a2b3c'), munich: cursor(7, 'q') };

    expect(decodeFrom(encodeFrom(next))).toEqual(next);
  });

  it.each(['', 'мусор', 'bm90LWpzb24', Buffer.from('[["b",-1,"k"]]').toString('base64url')])(
    'чужой параметр «%s» не принимается',
    (raw) => {
      expect(decodeFrom(raw)).toBeUndefined();
    },
  );
});
