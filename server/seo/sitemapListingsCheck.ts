/**
 * B1000: число списков перед записью карты сверяется с `catalog_listings`. Её отдельно считает другое
 * задание по тому же правилу видимости; здесь к ней применяется тот же порог размера списка.
 * Если то задание встало, сверка идёт с прошлой картой, а журнал получает предупреждение: из-за чужой
 * поломки карта не должна перестать обновляться.
 */
import type { DatabaseSync } from 'node:sqlite';
import { INDEXED_PLACE_MIN, INDEXED_PLACE_ROLE_MIN, listingQualifies } from './catalogIndexing';
import type { ListingCount } from './catalogListingHistory';
import { savedListingTotal } from './catalogSitemapSteps';

/** Прод 30.12: за 6 часов число списков изменилось на 17 из 20 695, это 0,08 %. */
const CATALOG_TOLERANCE = 0.01;
/** Прошлой карте не меньше 6 часов, и между ними могли прийти новые источники. */
const PREVIOUS_TOLERANCE = 0.05;
/** В маленьком каталоге процент меньше одного списка. */
const ALWAYS_ALLOWED = 10;
const CATALOG_MAX_AGE_MS = 2 * 60 * 60_000;

export interface ListingsCheck {
  readonly built: number;
  /** С чем сверено; `none` — сверить не с чем, карта записана без сверки. */
  readonly against: 'catalog' | 'previous' | 'none';
  readonly expected: number | null;
}

/** Имя ошибки уходит из потока в журнал. */
export class SitemapListingsRejected extends Error {
  constructor({ built, against, expected }: ListingsCheck) {
    super(`sitemap kept: ${built} listings, ${against} has ${expected}`);
    this.name = 'SitemapListingsRejected';
  }
}

export function qualifyingTotal(counts: readonly ListingCount[]): number {
  return counts.filter((row) => listingQualifies(row.count, row.role !== undefined)).length;
}

/**
 * Null: строки нет, она повреждена или старше двух часов. Карта считает вакансию один раз, в главном
 * городе, а `count` при разделах городов (B978) — во всех, поэтому сравнивается `mainCount`.
 */
function catalogTotal(database: DatabaseSync, now: Date): number | null {
  const exists = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_listings'")
    .get();
  if (!exists) return null;
  const row = database
    .prepare(
      `SELECT computed_at, CASE WHEN json_valid(listings_json) THEN
                (SELECT count(*) FROM json_each(listings_json)
                  WHERE coalesce(value ->> 'mainCount', value ->> 'count')
                        >= iif(value ->> 'role' IS NULL, ?, ?)) END AS total
         FROM catalog_listings WHERE id = 1`,
    )
    .get(INDEXED_PLACE_MIN, INDEXED_PLACE_ROLE_MIN) as
    { computed_at: string; total: number | null } | undefined;
  if (!row || !(now.getTime() - Date.parse(row.computed_at) <= CATALOG_MAX_AGE_MS)) return null;
  return row.total;
}

const within = (built: number, expected: number, tolerance: number): boolean =>
  Math.abs(built - expected) <= Math.max(ALWAYS_ALLOWED, expected * tolerance);

export type ExpectedListings = Pick<ListingsCheck, 'against' | 'expected'>;

/** Читается до подсчёта: разбор JSON каталога и таблица групп вместе не уложились бы в +100 МБ. */
export function expectedListings(database: DatabaseSync, now: Date): ExpectedListings {
  const catalog = catalogTotal(database, now);
  if (catalog !== null) return { against: 'catalog', expected: catalog };
  const previous = savedListingTotal(database, now.getTime());
  return { against: previous === null ? 'none' : 'previous', expected: previous };
}

/** Бросает, если расхождение больше допуска: прежняя карта остаётся как есть. */
export function checkListings(
  { against, expected }: ExpectedListings,
  counts: readonly ListingCount[],
): ListingsCheck {
  const check: ListingsCheck = { built: qualifyingTotal(counts), against, expected };
  const tolerance = against === 'catalog' ? CATALOG_TOLERANCE : PREVIOUS_TOLERANCE;
  if (expected !== null && !within(check.built, expected, tolerance)) {
    throw new SitemapListingsRejected(check);
  }
  return check;
}
