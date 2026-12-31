import type { SQLInputValue } from 'node:sqlite';
import { publicCatalogEntrySql } from './catalogTextHidden';
import { withCityCounts } from './cityEntries/cityEntriesRead';
import {
  MIN_LISTING_CARDS,
  PREFERRED_ROLE_TITLE_SQL,
  type CatalogListingRow,
} from './catalogListingsSql';

/**
 * B878: места, места с ролями и число открытых карточек окнами. Прод 25.12: `CATALOG_LISTINGS_SQL`
 * одним оператором держал снимок 303–364 с каждые 15 минут, сброс WAL не проходил, и за это время
 * он рос на 0,5–1 ГБ. Окно на 20 тыс. карточек там же — 1–4 с.
 */
const PLACE_WINDOW_SQL = (): string => `SELECT place_slug, count(*) AS seen, max(id) AS last,
       sum(shown) AS shown, max(CASE WHEN shown THEN place_label END) AS place_label
  FROM (SELECT rowid AS id, place_slug, place_label, (${publicCatalogEntrySql()}) AS shown
          FROM catalog_entries NOT INDEXED WHERE rowid > ? ORDER BY rowid LIMIT ?)
 GROUP BY place_slug`;

/**
 * Окно — целые роли по порядку `catalog_entries_role`, поэтому пара «место + роль» считается сразу
 * полностью, и редкие пары (их сотни тысяч) из базы не выходят. Первая строка — граница окна.
 */
const ROLE_WINDOW_SQL = (): string => `WITH bound(upto) AS MATERIALIZED (
  SELECT (SELECT role_slug FROM catalog_entries INDEXED BY catalog_entries_role
           WHERE status = 'active' AND role_slug > ?1 ORDER BY role_slug LIMIT 1 OFFSET ?2 - 1))
SELECT NULL AS place_slug, NULL AS place_label, upto AS role_slug, NULL AS role_label,
       NULL AS role_title, 0 AS count FROM bound
 UNION ALL
SELECT place_slug, max(place_label), role_slug, max(role_label), ${PREFERRED_ROLE_TITLE_SQL}, count(*)
  FROM catalog_entries INDEXED BY catalog_entries_role
 WHERE ${publicCatalogEntrySql()} AND place_slug IS NOT NULL
   AND role_slug > ?1 AND role_slug <= (SELECT coalesce(upto, char(1114111)) FROM bound)
 GROUP BY role_slug, place_slug
HAVING count(*) >= ${MIN_LISTING_CARDS}`;

interface PlaceWindowRow {
  readonly place_slug: string | null;
  readonly seen: number;
  readonly last: number;
  readonly shown: number;
  readonly place_label: string | null;
}

type RoleWindowRow = Omit<CatalogListingRow, 'place_slug'> & { readonly place_slug: string | null };

export type WindowRead = <T>(sql: string, params: readonly SQLInputValue[]) => Promise<T[]>;

/** Порядок SQLite (BINARY): по байтам UTF-8, а не по единицам UTF-16. */
const compareText = (a: string, b: string): number =>
  Buffer.compare(Buffer.from(a), Buffer.from(b));

function maxText(a: string | null, b: string | null): string | null {
  if (a === null || b === null) return a ?? b;
  return a === b || compareText(a, b) > 0 ? a : b;
}

interface PlaceCount {
  readonly count: number;
  readonly label: string | null;
}

async function countPlaces(
  read: WindowRead,
  windowRows: number,
): Promise<{ readonly places: CatalogListingRow[]; readonly total: number }> {
  const counts = new Map<string, PlaceCount>();
  let after = 0;
  let total = 0;
  for (let seen = windowRows; seen >= windowRows;) {
    const rows = await read<PlaceWindowRow>(PLACE_WINDOW_SQL(), [after, windowRows]);
    seen = 0;
    for (const { place_slug: place, place_label: label, ...row } of rows) {
      seen += row.seen;
      total += row.shown;
      after = Math.max(after, row.last);
      if (place === null || row.shown === 0) continue;
      const known = counts.get(place) ?? { count: 0, label: null };
      counts.set(place, { count: known.count + row.shown, label: maxText(known.label, label) });
    }
  }
  const places = [...counts]
    .filter(([, { count }]) => count >= MIN_LISTING_CARDS)
    .map(([place, { count, label }]) => ({
      place_slug: place,
      place_label: label as string,
      role_slug: null,
      role_label: null,
      role_title: null,
      count,
    }));
  return { places, total };
}

async function countRoles(read: WindowRead, windowRows: number): Promise<CatalogListingRow[]> {
  const listings: CatalogListingRow[] = [];
  for (let after: string | null = ''; after !== null;) {
    const rows: RoleWindowRow[] = await read<RoleWindowRow>(ROLE_WINDOW_SQL(), [after, windowRows]);
    after = null;
    for (const row of rows) {
      if (row.place_slug === null) after = row.role_slug;
      else listings.push({ ...row, place_slug: row.place_slug });
    }
  }
  return listings;
}

/** Каждое окно — своё короткое чтение `read`; между окнами снимок не держится. */
export async function countCatalogListingsInWindows(
  read: WindowRead,
  windowRows: number,
  citySections = false,
): Promise<{ readonly listings: CatalogListingRow[]; readonly total: number }> {
  const { places, total } = await countPlaces(read, windowRows);
  const roles = await countRoles(read, windowRows);
  const own = [...places, ...roles];
  const counted = citySections ? await withCityCounts(read, own, windowRows) : own;
  // NULL в SQLite идёт первым: место раньше своих ролей.
  const listings = [...counted].sort(
    (a, b) =>
      b.count - a.count ||
      compareText(a.place_slug, b.place_slug) ||
      compareText(a.role_slug ?? '', b.role_slug ?? ''),
  );
  return { listings, total };
}
