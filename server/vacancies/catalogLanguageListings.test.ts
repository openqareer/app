import { describe, expect, it } from 'vitest';
import { withRemoteCount } from './catalogLanguageListings';
import type { CatalogListingSummary } from './vacancyCatalogFacets';

const city: CatalogListingSummary = {
  place: 'berlin',
  placeLabel: 'Berlin',
  path: '/vacancies/berlin',
  count: 40,
};
const remote: CatalogListingSummary = {
  place: 'remote',
  placeLabel: 'Remote',
  path: '/vacancies/remote',
  count: 125_000,
};

describe('B918: число списка «удалённо»', () => {
  it('берётся из показанного и встаёт в порядке по числу', () => {
    expect(withRemoteCount([remote, city], 7)).toEqual([city, { ...remote, count: 7 }]);
    expect(withRemoteCount([remote, city], 0)).toEqual([city]);
  });

  it('тот же вход даёт тот же массив: по нему кешируется индекс подсказок', () => {
    const listings = [remote, city];
    const first = withRemoteCount(listings, 7);

    expect(withRemoteCount(listings, 7)).toBe(first);
    expect(withRemoteCount(listings, 8)).not.toBe(first);
  });
});
