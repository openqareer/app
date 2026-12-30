/**
 * B918: списки городов и профессий языка из тех же материализованных списков, что у русского
 * каталога: берутся только города языка, названия — на этом языке, профессии без кириллицы и без
 * «резервов талантов».
 */
import { listingPath } from '../../shared/vacancyCatalogRoutes';
import {
  LANGUAGE_PLACES,
  languagePlace,
  REMOTE_SLUG,
  slugsOf,
  type CatalogLanguage,
} from './catalogLanguageRegions';
import type { CatalogListingSummary } from './vacancyCatalogFacets';

const CYRILLIC = /[\u0400-\u04FF]/u;
/** «Initiativbewerbung», «Banco de talentos», внутренние коды — не профессия. */
const NOT_A_ROLE =
  /initiativ|bewerberpool|talent\s*pool|banco de talentos|unsolicited|speculative|spontan|candidature|open application|\d{4}|_/iu;

export const isShownRole = (label: string): boolean => !CYRILLIC.test(label) && !NOT_A_ROLE.test(label);

function placeSummaries(
  code: CatalogLanguage,
  listings: readonly CatalogListingSummary[],
): CatalogListingSummary[] {
  const counts = new Map(
    listings.filter((listing) => !listing.role).map((listing) => [listing.place, listing.count]),
  );
  return LANGUAGE_PLACES[code].flatMap((item) => {
    const count = slugsOf(item).reduce((sum, slug) => sum + (counts.get(slug) ?? 0), 0);
    const path = listingPath(item.slug);
    return count > 0 && path ? [{ place: item.slug, placeLabel: item.name, path, count }] : [];
  });
}

/** Одна профессия на город: из одинаковых подписей остаётся самый большой список. */
function roleSummaries(
  code: CatalogLanguage,
  listings: readonly CatalogListingSummary[],
): CatalogListingSummary[] {
  const best = new Map<string, CatalogListingSummary>();
  for (const listing of listings) {
    const found = listing.role ? languagePlace(code, listing.place) : undefined;
    const label = listing.roleLabel ?? '';
    if (!found || !label || !isShownRole(label)) continue;
    const key = `${found.slug}|${label.toLowerCase()}`;
    const known = best.get(key);
    if (known && known.count >= listing.count) continue;
    best.set(key, { ...listing, place: found.slug, placeLabel: found.name });
  }
  return [...best.values()];
}

const cache = new WeakMap<
  readonly CatalogListingSummary[],
  Map<CatalogLanguage, readonly CatalogListingSummary[]>
>();

export function languageListings(
  code: CatalogLanguage,
  listings: readonly CatalogListingSummary[],
): readonly CatalogListingSummary[] {
  const byLanguage = cache.get(listings) ?? new Map();
  cache.set(listings, byLanguage);
  const known = byLanguage.get(code);
  if (known) return known;
  const built = [...placeSummaries(code, listings), ...roleSummaries(code, listings)].sort(
    (a, b) => b.count - a.count,
  );
  byLanguage.set(code, built);
  return built;
}

const counted = new WeakMap<
  readonly CatalogListingSummary[],
  { readonly remote: number; readonly value: readonly CatalogListingSummary[] }
>();

/**
 * «Удалённо» в базе почти всё русское: число этого списка — только то, что он показывает. Тот же
 * вход даёт тот же массив: по нему кешируется индекс подсказок.
 */
export function withRemoteCount(
  listings: readonly CatalogListingSummary[],
  remote: number | undefined,
): readonly CatalogListingSummary[] {
  if (remote === undefined) return listings;
  const known = counted.get(listings);
  if (known?.remote === remote) return known.value;
  const value = listings
    .flatMap((listing) => {
      if (listing.place !== REMOTE_SLUG || listing.role) return [listing];
      return remote > 0 ? [{ ...listing, count: remote }] : [];
    })
    .sort((a, b) => b.count - a.count);
  counted.set(listings, { remote, value });
  return value;
}

/** Число в шапке корня: сумма городов языка без «удалённо», где есть и вакансии других языков. */
export function cityTotal(listings: readonly CatalogListingSummary[]): number {
  return listings
    .filter((listing) => !listing.role && listing.place !== REMOTE_SLUG)
    .reduce((sum, listing) => sum + listing.count, 0);
}
