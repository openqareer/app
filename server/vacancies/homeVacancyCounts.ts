/**
 * B888: counts of the landing's «Вакансии» block, taken from the catalog's own
 * materialized lists (the same ones the search box reads). A link without a
 * public list has no entry, so the page prints no number rather than 0.
 */
import {
  HOME_VACANCY_CITIES,
  HOME_VACANCY_ROLES,
  HOME_VACANCY_ROLE_PLACE,
  homePairKey,
  type HomeVacancyCounts,
} from '../../shared/landingVacancyLinks';
import type { CatalogListingSummary } from './vacancyCatalogFacets';

export function homeVacancyCounts(listings: readonly CatalogListingSummary[]): HomeVacancyCounts {
  const cityWanted = new Set(HOME_VACANCY_CITIES.map(([slug]) => slug));
  const pairWanted = new Set(
    HOME_VACANCY_ROLES.map(([slug]) => homePairKey(HOME_VACANCY_ROLE_PLACE, slug)),
  );
  const cities: Record<string, number> = {};
  const pairs: Record<string, number> = {};
  for (const listing of listings) {
    if (!listing.role) {
      if (cityWanted.has(listing.place)) cities[listing.place] = listing.count;
      continue;
    }
    const key = homePairKey(listing.place, listing.role);
    if (pairWanted.has(key)) pairs[key] = listing.count;
  }
  return { cities, pairs };
}
