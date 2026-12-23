/**
 * B569: the catalog search box suggests only cities and roles that really have
 * a public list. The index is built from the already-materialized listings
 * (place x role counts), never from the vacancy pool, and is cached by the
 * identity of that array, which the engine refreshes with maintenance.
 */
import { REMOTE_SLUG } from './catalogLanguageRegions';
import type { CatalogListingSummary } from './vacancyCatalogFacets';

/** [slug, label, count]; a role also carries its biggest city's slug. */
export type SearchEntry = readonly [string, string, number, string?];

export interface CatalogSearchIndex {
  readonly cities: readonly SearchEntry[];
  readonly roles: readonly SearchEntry[];
}

const MAX_ROLES = 1500;
const CYRILLIC = /[А-ЯЁа-яё]/u;

/** Russian names for the most common roles that sources publish only in English. */
const RU_ROLE: Readonly<Record<string, string>> = {
  accountant: 'Бухгалтер',
  'chief-accountant': 'Главный бухгалтер',
  'sales-manager': 'Менеджер по продажам',
  'project-manager': 'Менеджер проектов',
  'product-manager': 'Менеджер продукта',
  'marketing-manager': 'Менеджер по маркетингу',
  'hr-manager': 'HR-менеджер',
  lawyer: 'Юрист',
  designer: 'Дизайнер',
  'data-analyst': 'Аналитик данных',
  'business-analyst': 'Бизнес-аналитик',
  'system-administrator': 'Системный администратор',
  translator: 'Переводчик',
  'customer-support': 'Специалист поддержки',
};

/** Role name as shown to a Russian reader; the published label when it is already Russian. */
export function russianRoleLabel(slug: string, label: string): string {
  return CYRILLIC.test(label) ? label : (RU_ROLE[slug] ?? label);
}

interface Role {
  readonly label: string;
  readonly count: number;
  /** Вакансии в городах языка; на русском не считаются. */
  readonly city: number;
  readonly top: string;
  readonly topCount: number;
}

/** `locale` другого языка: подписи как в списках, без русских названий ролей. */
export function buildSearchIndex(
  listings: readonly CatalogListingSummary[],
  locale = 'ru',
): CatalogSearchIndex {
  const cities: SearchEntry[] = [];
  const roles = new Map<string, Role>();
  const local = locale !== 'ru';
  for (const listing of listings) {
    if (!listing.role) {
      cities.push([listing.place, listing.placeLabel, listing.count]);
      continue;
    }
    const published = listing.roleLabel ?? listing.role;
    const label = locale === 'ru' ? russianRoleLabel(listing.role, published) : published;
    // На другом языке профессия города главнее «удалённо»: там названия и адреса всего мира.
    const city = local && listing.place !== REMOTE_SLUG ? listing.count : 0;
    const known = roles.get(listing.role);
    const first = !known || (city > 0 && known.city === 0);
    // Город языка главнее «удалённо», среди равных главный самый большой список.
    const bigger = !first && (city > 0 || known.city === 0) && listing.count > known.topCount;
    const takesTop = first || bigger;
    roles.set(listing.role, {
      label: first ? label : known.label,
      count: (known?.count ?? 0) + listing.count,
      city: (known?.city ?? 0) + city,
      top: takesTop ? listing.place : known.top,
      topCount: takesTop ? listing.count : known.topCount,
    });
  }
  return {
    cities: cities.sort((a, b) => a[1].localeCompare(b[1], locale)),
    roles: [...roles.entries()]
      .sort(([, a], [, b]) => b.city - a.city || b.count - a.count)
      .slice(0, MAX_ROLES)
      .map(([slug, value]): SearchEntry => [slug, value.label, value.count, value.top]),
  };
}

let cached: { source: readonly CatalogListingSummary[]; index: CatalogSearchIndex } | undefined;

export function searchIndexFor(listings: readonly CatalogListingSummary[]): CatalogSearchIndex {
  if (cached?.source !== listings) cached = { source: listings, index: buildSearchIndex(listings) };
  return cached.index;
}
