import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { CATALOG_LISTINGS_TABLE } from '../vacancies/catalogTotalsTable';
import { saveListingTotal } from './catalogSitemapSteps';
import {
  checkListings as compare,
  expectedListings,
  SitemapListingsRejected,
} from './sitemapListingsCheck';
import type { ListingCount } from './catalogListingHistory';

const NOW = new Date('2026-12-30T12:00:00.000Z');
const HOUR = 60 * 60_000;

/** `total` списков на пороге и по одному чуть ниже него: они в счёт не идут. */
const lists = (total: number) => [
  ...Array.from({ length: total }, (_, i) =>
    i % 2 ? { place: `p${i}`, count: 10 } : { place: `p${i}`, role: 'cook', count: 5 },
  ),
  { place: 'small', count: 9 },
  { place: 'small', role: 'cook', count: 4 },
];

function base(
  catalog?: { total: number; ageMs?: number },
  previous?: number,
  previousAgeMs = 6 * HOUR,
): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  if (catalog) {
    database.exec(CATALOG_LISTINGS_TABLE);
    database
      .prepare('INSERT INTO catalog_listings VALUES (1, ?, ?)')
      .run(
        JSON.stringify(lists(catalog.total)),
        new Date(NOW.getTime() - (catalog.ageMs ?? 0)).toISOString(),
      );
  }
  if (previous !== undefined) saveListingTotal(database, previous, NOW.getTime() - previousAgeMs);
  return database;
}

const checkListings = (database: DatabaseSync, counts: readonly ListingCount[], now: Date) =>
  compare(expectedListings(database, now), counts);

describe('сверка числа списков перед записью карты (B1000)', () => {
  it('свежий каталог: до 1 % проходит, больше — карта остаётся прежней', () => {
    const database = base({ total: 2_000 }, 1);
    expect(checkListings(database, lists(1_980), NOW)).toEqual({
      ...{ built: 1_980, against: 'catalog', expected: 2_000 },
    });
    expect(() => checkListings(database, lists(1_979), NOW)).toThrow(
      expect.objectContaining({ name: 'SitemapListingsRejected' }),
    );
    expect(() => checkListings(database, lists(2_021), NOW)).toThrow(/2021 listings.*2000/u);
  });

  it('разделы городов (B978): сравнивается число по главному городу, а не по всем', () => {
    const database = base({ total: 500 });
    const cities = [
      ...lists(500).map((row) => ({ ...row, mainCount: row.count, count: row.count * 3 })),
      // По всем городам список на пороге, по главному — нет.
      ...Array.from({ length: 100 }, (_, i) => ({ place: `c${i}`, count: 40, mainCount: 3 })),
    ];
    database.prepare('UPDATE catalog_listings SET listings_json = ?').run(JSON.stringify(cities));
    expect(checkListings(database, lists(500), NOW)).toEqual({
      ...{ built: 500, against: 'catalog', expected: 500 },
    });
    expect(() => checkListings(database, lists(602), NOW)).toThrow(SitemapListingsRejected);
  });

  it('каталог старше 2 часов: сверка с прошлой картой, до 5 %', () => {
    const database = base({ total: 10, ageMs: 2 * HOUR + 1 }, 2_000);
    expect(checkListings(database, lists(1_900), NOW)).toMatchObject({ against: 'previous' });
    expect(() => checkListings(database, lists(1_899), NOW)).toThrow(SitemapListingsRejected);
  });

  it('оба числа устарели: карта выходит с пометкой, а не встаёт навсегда', () => {
    const stale = { total: 10, ageMs: 9 * HOUR };
    expect(() => checkListings(base(stale, 2_000, 24 * HOUR), lists(50), NOW)).toThrow();
    expect(checkListings(base(stale, 2_000, 24 * HOUR + 1), lists(50), NOW).against).toBe('none');
  });

  it('сверить не с чем: карта выходит с пометкой', () => {
    const check = { built: 50, against: 'none', expected: null };
    expect(checkListings(base(), lists(50), NOW)).toEqual(check);
    expect(checkListings(base({ total: 9, ageMs: 3 * HOUR }), lists(50), NOW)).toEqual(check);
  });

  it('повреждённая строка каталога — как устаревшая', () => {
    const database = base({ total: 2_000 }, 60);
    database.exec("UPDATE catalog_listings SET listings_json = '[{'");
    expect(checkListings(database, lists(50), NOW)).toMatchObject({ against: 'previous' });
  });

  it('в маленьком каталоге десяток списков туда-сюда — не сбой', () => {
    expect(checkListings(base({ total: 12 }), lists(2), NOW).against).toBe('catalog');
    expect(() => checkListings(base({ total: 13 }), lists(2), NOW)).toThrow();
  });
});
