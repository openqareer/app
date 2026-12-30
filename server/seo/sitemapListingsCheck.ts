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

/** Null: строки нет, она повреждена или старше двух часов. */
function catalogTotal(database: DatabaseSync, now: Date): number | null {
  const exists = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_listings'")
    .get();
  if (!exists) return null;
  const row = database
    .prepare(
      `SELECT computed_at, CASE WHEN json_valid(listings_json) THEN
                (SELECT count(*) FROM json_each(listings_json)
                  WHERE value ->> 'count' >= iif(value ->> 'role' IS NULL, ?, ?)) END AS total
         FROM catalog_listings WHERE id = 1`,
    )
    .get(INDEXED_PLACE_MIN, INDEXED_PLACE_ROLE_MIN) as
    { computed_at: string; total: number | null } | undefined;
  if (!row || !(now.getTime() - Date.parse(row.computed_at) <= CATALOG_MAX_AGE_MS)) return null;
  return row.total;
}

const within = (built: number, expected: number, tolerance: number): boolean =>
  Math.abs(built - expected) <= Math.max(ALWAYS_ALLOWED, expected * tolerance);

/** Бросает, если расхождение больше допуска: прежняя карта остаётся как есть. */
export function checkListings(
  database: DatabaseSync,
  counts: readonly ListingCount[],
  now: Date,
): ListingsCheck {
  const built = qualifyingTotal(counts);
  const catalog = catalogTotal(database, now);
  const expected = catalog ?? savedListingTotal(database, now.getTime());
  if (expected === null) return { built, against: 'none', expected };
  const check: ListingsCheck = {
    built,
    against: catalog === null ? 'previous' : 'catalog',
    expected,
  };
  const tolerance = catalog === null ? PREVIOUS_TOLERANCE : CATALOG_TOLERANCE;
  if (!within(built, expected, tolerance)) throw new SitemapListingsRejected(check);
  return check;
}
