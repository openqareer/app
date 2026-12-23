/**
 * B918: куда ведёт «Найти» в поиске каталога. Решает сервер: исход не зависит от того, успел ли
 * браузер скачать список подсказок, и профессия без города не уводит в чужой город.
 */
import { REMOTE_SLUG, type CatalogLanguage } from './catalogLanguageRegions';
import { isRussianPlace } from './catalogSectionFacts';
import type { CatalogListingSummary } from './vacancyCatalogFacets';
import type { CatalogSearchIndex, SearchEntry } from './vacancyCatalogSearch';

export interface SearchAsked {
  readonly role: string;
  /** Выбрано из подсказок. */
  readonly roleSlug?: string;
  readonly city: string;
  readonly citySlug?: string;
  /** Страница уже ищет этот текст в названиях. */
  readonly keepTitle?: boolean;
}

export type SearchTarget =
  | { readonly ask: 'city' }
  | { readonly place?: string; readonly role?: string; readonly title?: string };

export interface SearchCatalog {
  readonly index: CatalogSearchIndex;
  readonly cityNames: (entry: SearchEntry) => readonly string[];
  readonly roleNames: (entry: SearchEntry) => readonly string[];
  /** Где открыть профессию, когда город не выбран; `undefined` — своего списка нет. */
  readonly homePlace: (role: string) => string | undefined;
  readonly hasList: (place: string, role: string) => boolean;
}

/** «Developpeur» находит «Développeur», «приемщик» — «приёмщик»; «й» остаётся. Как в скрипте. */
const fold = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .normalize('NFD')
    .replace(/([a-z])[\u0300-\u036f]+/g, '$1')
    .normalize('NFC');

const fromSlug = (slug: string): string => slug.replace(/-/g, ' ');

interface Lookup {
  readonly slugs: ReadonlySet<string>;
  readonly byName: ReadonlyMap<string, string>;
}

const lookups = new WeakMap<readonly SearchEntry[], Lookup>();

/** Городов десятки тысяч: имена разбираются один раз на список. */
function lookupOf(
  entries: readonly SearchEntry[],
  names: (entry: SearchEntry) => readonly string[],
): Lookup {
  const known = lookups.get(entries);
  if (known) return known;
  const byName = new Map<string, string>();
  for (const entry of entries) {
    for (const name of names(entry).map(fold)) {
      if (!byName.has(name)) byName.set(name, entry[0]);
    }
  }
  const built = { slugs: new Set(entries.map((entry) => entry[0])), byName };
  lookups.set(entries, built);
  return built;
}

const found = (lookup: Lookup, slug: string | undefined, text: string): string | undefined =>
  slug && lookup.slugs.has(slug) ? slug : lookup.byName.get(fold(text));

/** Одна профессия содержит набранное — это она. */
function onlyFit({ index, roleNames }: SearchCatalog, typed: string): string | undefined {
  const low = fold(typed);
  if (low.length < 3) return undefined;
  const fits = index.roles.filter((entry) =>
    roleNames(entry).some((name) => fold(name).includes(low)),
  );
  return fits.length === 1 ? fits[0]![0] : undefined;
}

export function resolveSearch(asked: SearchAsked, catalog: SearchCatalog): SearchTarget {
  const typed = asked.role.trim();
  const cityText = asked.city.trim();
  const { index } = catalog;
  const city = cityText
    ? found(lookupOf(index.cities, catalog.cityNames), asked.citySlug, cityText)
    : undefined;
  if (cityText && !city && index.cities.length > 0) return { ask: 'city' };
  const at = city ? { place: city } : {};
  const titled = typed ? { ...at, title: typed } : at;
  if (!typed) return at;
  if (asked.keepTitle) return titled;
  const role =
    found(lookupOf(index.roles, catalog.roleNames), asked.roleSlug, typed) ??
    onlyFit(catalog, typed);
  if (!role) return titled;
  const place = city ?? catalog.homePlace(role);
  return place && catalog.hasList(place, role) ? { place, role } : titled;
}

/** Самый большой список профессии среди своих мест. */
function largestPlace(
  listings: readonly CatalogListingSummary[],
  own: (place: string) => boolean,
): (role: string) => string | undefined {
  return (role) =>
    listings
      .filter((listing) => listing.role === role && own(listing.place))
      .reduce<CatalogListingSummary | undefined>(
        (best, listing) => (!best || listing.count > best.count ? listing : best),
        undefined,
      )?.place;
}

const published = (listings: readonly CatalogListingSummary[], place: string, role: string) =>
  listings.some((listing) => listing.place === place && listing.role === role);

/** Название русское, а набирают и латиницей из адреса: «product manager», «moscow». */
const bothSpellings = (entry: SearchEntry): readonly string[] => [entry[1], fromSlug(entry[0])];

/** Русская страница: своё — это «удалённо» и города России. */
export function russianSearchCatalog(
  listings: readonly CatalogListingSummary[],
  index: CatalogSearchIndex,
  /** Есть ли вакансии в списке, которого нет среди опубликованных. */
  hasShortList: (place: string, role: string) => boolean,
): SearchCatalog {
  return {
    index,
    cityNames: bothSpellings,
    roleNames: bothSpellings,
    homePlace: largestPlace(listings, (place) => place === REMOTE_SLUG || isRussianPlace(place)),
    hasList: (place, role) => published(listings, place, role) || hasShortList(place, role),
  };
}

/** Города страны языка. */
const HOME_CITIES: Readonly<Record<CatalogLanguage, readonly string[]>> = {
  en: ['new-york', 'san-francisco', 'chicago', 'austin', 'los-angeles', 'boston', 'seattle'],
  de: [
    'berlin',
    'munich',
    'hamburg',
    'frankfurt-am-main',
    'cologne',
    'stuttgart',
    'hannover',
    'dresden',
    'bremen',
    'leipzig',
    'essen',
    'dortmund',
    'dusseldorf',
    'nuremberg',
    'deutschland',
  ],
  es: ['madrid', 'barcelona', 'valencia', 'seville', 'bilbao', 'malaga'],
  'pt-br': [
    'rio-de-janeiro',
    'belo-horizonte',
    'porto-alegre',
    'campinas',
    'curitiba',
    'fortaleza',
    'brasil',
    'sao-paulo',
    'salvador',
    'recife',
    'brasilia',
    'florianopolis',
  ],
  fr: [
    'paris',
    'lyon',
    'toulouse',
    'marseille',
    'nantes',
    'bordeaux',
    'lille',
    'montpellier',
    'strasbourg',
    'rennes',
    'nice',
    'grenoble',
  ],
};

/** Другой язык: сначала города его страны, потом «удалённо». `listings` — списки этого языка. */
export function languageSearchCatalog(
  code: CatalogLanguage,
  listings: readonly CatalogListingSummary[],
  index: CatalogSearchIndex,
): SearchCatalog {
  const home = new Set(HOME_CITIES[code]);
  const inCountry = largestPlace(listings, (place) => home.has(place));
  const remote = largestPlace(listings, (place) => place === REMOTE_SLUG);
  return {
    index,
    cityNames: bothSpellings,
    roleNames: (entry) => [entry[1]],
    homePlace: (role) => inCountry(role) ?? remote(role),
    hasList: (place, role) => published(listings, place, role),
  };
}
