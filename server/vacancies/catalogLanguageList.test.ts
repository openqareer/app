// B918: фильтр читает базу синхронно, поэтому просмотр строк ограничен на весь запрос, а не на город.
import { describe, expect, it } from 'vitest';
import { FILTER_SCAN_BUDGET, languageList } from './catalogLanguageList';
import type { CatalogEntriesQuery } from './vacancyCatalogProjection';

function queriesFor(places: readonly string[], filter: { salaryFrom?: number }) {
  const asked: CatalogEntriesQuery[] = [];
  languageList(
    {},
    (query) => {
      asked.push(query);
      return { items: [], total: 0 };
    },
    { code: 'de', places, perPlace: 150, ...filter },
  );
  return asked;
}

const CITIES = Array.from({ length: 20 }, (_, index) => `city-${index}`);

describe('B918: списки языка читают базу с пределом', () => {
  it('с фильтром все города вместе просматривают не больше общего предела', () => {
    const asked = queriesFor(CITIES, { salaryFrom: 300_000 });

    expect(asked).toHaveLength(CITIES.length);
    const scanned = asked.reduce((sum, query) => sum + (query.scanCap ?? Infinity), 0);
    expect(scanned).toBeLessThanOrEqual(FILTER_SCAN_BUDGET);
  });

  it('у одного города предел не выше, чем у русского списка', () => {
    expect(queriesFor(['berlin'], { salaryFrom: 300_000 })[0]!.scanCap).toBe(4000);
  });

  it('без фильтра предел не задаётся: читаются свежие строки по индексу', () => {
    expect(queriesFor(CITIES, {})[0]!.scanCap).toBeUndefined();
  });
});
