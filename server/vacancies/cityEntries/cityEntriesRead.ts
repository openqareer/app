/** B978: чтение раздела города вместе с карточками, для которых этот город не главный. */
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { hideNoTextMode, publicCatalogEntrySql } from '../catalogTextHidden';
import type { CatalogListingRow } from '../catalogListingsSql';
import type { WindowRead } from '../catalogListingWindows';
import type { CatalogEntriesQuery } from '../vacancyCatalogProjection';
import { citySectionsOn } from './cityEntriesTable';

/** Строки идут по ключу `(город, дата, карточка)`; карточка подтягивается по своему адресу. */
export const CITY_ENTRIES_FROM = `catalog_city_entries c
  CROSS JOIN catalog_entries ON catalog_entries.entry_key = c.entry`;
export const CITY_ENTRIES_ORDER = 'c.ms DESC, c.entry ASC';

export interface SectionConditions {
  readonly where: readonly string[];
  readonly params: readonly SQLInputValue[];
}

/** Условия раздела для строк «не главный город»; без города — `undefined`. */
export function cityEntriesWhere(
  database: DatabaseSync,
  { role, after }: Pick<CatalogEntriesQuery, 'role' | 'after'>,
  place: string | undefined,
): SectionConditions | undefined {
  if (!place || !citySectionsOn(database)) return undefined;
  const where = ['c.city = ?', 'c.shown = 1'];
  const params: SQLInputValue[] = [place];
  if (role) {
    where.push('c.role = ?');
    params.push(role);
  }
  if (after) {
    where.push('c.ms <= ? AND (c.ms < ? OR c.entry > ?)');
    params.push(after.publishedMs, after.publishedMs, after.key);
  }
  return { where: [...where, publicCatalogEntrySql()], params };
}

/** Условие «в одном из городов» для чтения по ключам названия, а не по разделу. */
export function inCitiesSql(database: DatabaseSync, cities: readonly string[]): SectionConditions {
  const marks = cities.map(() => '?').join(',');
  const main = `place_slug IN (${marks})`;
  if (!citySectionsOn(database)) return { where: [main], params: [...cities] };
  const also = `EXISTS (SELECT 1 FROM catalog_city_entries c WHERE c.entry = catalog_entries.entry_key
    AND c.shown = 1 AND c.city IN (${marks}))`;
  return { where: [`(${main} OR ${also})`], params: [...cities, ...cities] };
}

/** Проверка уже прочитанной карточки: есть ли у неё один из городов сверх главного. */
export function alsoInCities(
  database: DatabaseSync,
  cities: readonly string[],
): (entryKey: string) => boolean {
  if (cities.length === 0 || !citySectionsOn(database)) return () => false;
  const found = database.prepare(
    `SELECT 1 FROM catalog_city_entries
      WHERE entry = ? AND shown = 1 AND city IN (SELECT value FROM json_each(?))`,
  );
  const wanted = JSON.stringify(cities);
  return (entryKey) => found.get(entryKey, wanted) !== undefined;
}

/** Несколько списков «новые первыми» одним; карточка из двух списков выходит один раз. */
export function* mergeNewest<T>(
  sources: readonly Iterator<T>[],
  newer: (a: T, b: T) => boolean,
): Generator<T> {
  const heads = sources.map((source) => source.next());
  let previous: T | undefined;
  for (;;) {
    let best = -1;
    heads.forEach((head, at) => {
      if (!head.done && (best < 0 || newer(head.value, heads[best]!.value as T))) best = at;
    });
    if (best < 0) return;
    const row = heads[best]!.value as T;
    heads[best] = sources[best]!.next();
    if (previous !== undefined && !newer(previous, row)) continue;
    previous = row;
    yield row;
  }
}

interface DatedRow {
  readonly published_ms: number;
  readonly entry_key: string;
}

/** Страница раздела: `main` уже прочитаны по главному городу, к ним добавлены остальные. */
export function newestAlsoInCity<T extends DatedRow>(
  database: DatabaseSync,
  query: CatalogEntriesQuery,
  columns: string,
  main: T[],
  limit: number,
): T[] {
  const also = cityEntriesWhere(database, query, query.place);
  if (!also) return main;
  const rows = database
    .prepare(
      `SELECT ${columns} FROM ${CITY_ENTRIES_FROM}
        WHERE ${also.where.join(' AND ')} ORDER BY ${CITY_ENTRIES_ORDER} LIMIT ?`,
    )
    .all(...also.params, limit) as unknown as T[];
  const newer = (a: T, b: T): boolean =>
    a.published_ms > b.published_ms ||
    (a.published_ms === b.published_ms && a.entry_key < b.entry_key);
  return [...mergeNewest([main.values(), rows.values()], newer)].slice(0, limit);
}

/** Сколько карточек раздел получает сверх главного города. */
export function countAlsoInCity(database: DatabaseSync, query: CatalogEntriesQuery): number {
  const also = cityEntriesWhere(database, { role: query.role }, query.place);
  if (!also) return 0;
  const row = database
    .prepare(`SELECT count(*) AS n FROM ${CITY_ENTRIES_FROM} WHERE ${also.where.join(' AND ')}`)
    .get(...also.params) as { n: number };
  return row.n;
}

interface FacetedRow {
  readonly publishedMs: number;
  readonly entryKey: string;
}

/** Строки раздела по одной, новые первыми: чтение остановится, как только хватит страницы. */
export function* newestInSection<T extends FacetedRow>(
  database: DatabaseSync,
  query: CatalogEntriesQuery,
  sql: { readonly columns: string; readonly joins: string },
  main: SectionConditions,
): Generator<T> {
  const read = (from: string, { where, params }: SectionConditions, order: string) =>
    database
      .prepare(
        `SELECT ${sql.columns} FROM ${from} ${sql.joins}
          WHERE ${where.join(' AND ')} ORDER BY ${order}`,
      )
      .iterate(...params) as unknown as IterableIterator<T>;
  const also = cityEntriesWhere(database, query, query.place);
  const sources = [
    read(
      'catalog_entries',
      main,
      'catalog_entries.published_ms DESC, catalog_entries.entry_key ASC',
    ),
    ...(also ? [read(CITY_ENTRIES_FROM, also, CITY_ENTRIES_ORDER)] : []),
  ];
  try {
    yield* mergeNewest(
      sources,
      (a, b) =>
        a.publishedMs > b.publishedMs ||
        (a.publishedMs === b.publishedMs && a.entryKey < b.entryKey),
    );
  } finally {
    sources.forEach((source) => source.return?.());
  }
}

const COUNTS_WINDOW_SQL = `WITH bound(upto) AS MATERIALIZED (
  SELECT (SELECT city FROM catalog_city_entries WHERE city > ?1 ORDER BY city LIMIT 1 OFFSET ?2 - 1))
SELECT upto AS city, NULL AS role, -1 AS count FROM bound
 UNION ALL
SELECT city, role, count(*) FROM catalog_city_entries
 WHERE shown = 1 AND city > ?1 AND city <= (SELECT coalesce(upto, char(1114111)) FROM bound)
 GROUP BY city, role`;

/**
 * Скрытые карточки без текста (`catalog_text_hidden`) в счёт раздела не входят. Окно — столько-то
 * скрытых карточек по порядку `cluster_id`; первая строка — его граница.
 */
const HIDDEN_WINDOW_SQL = `WITH bound(upto) AS MATERIALIZED (
  SELECT (SELECT cluster_id FROM catalog_text_hidden
           WHERE cluster_id > ?1 ORDER BY cluster_id LIMIT 1 OFFSET ?2 - 1))
SELECT upto AS city, NULL AS role, -1 AS count FROM bound
 UNION ALL
SELECT c.city, c.role, count(*) FROM catalog_text_hidden h
 CROSS JOIN catalog_entries e ON e.cluster_id = h.cluster_id
 CROSS JOIN catalog_city_entries c ON c.entry = e.entry_key AND c.shown = 1
 WHERE h.cluster_id > ?1 AND h.cluster_id <= (SELECT coalesce(upto, char(1114111)) FROM bound)
 GROUP BY c.city, c.role`;

interface CountRow {
  readonly city: string | null;
  readonly role: string | null;
  readonly count: number;
}

const listKey = (place: string, role: string | null): string => `${place}|${role ?? ''}`;

/**
 * Число карточек раздела с учётом не главных городов. Новых разделов это не заводит: дополняются
 * только те, что уже есть. Окно — целые города, снимок между окнами не держится.
 */
export async function withCityCounts(
  read: WindowRead,
  listings: readonly CatalogListingRow[],
  windowRows: number,
): Promise<CatalogListingRow[]> {
  const extra = new Map(
    listings.map((row) => [listKey(row.place_slug, row.role_slug), 0] as [string, number]),
  );
  const add = (key: string, count: number): void => {
    const known = extra.get(key);
    if (known !== undefined) extra.set(key, known + count);
  };
  const addRow = (city: string, role: string | null, count: number): void => {
    add(listKey(city, null), count);
    if (role !== null) add(listKey(city, role), count);
  };
  const addWindows = async (sql: string, sign: 1 | -1): Promise<void> => {
    for (let after: string | null = ''; after !== null;) {
      const rows: CountRow[] = await read<CountRow>(sql, [after, windowRows]);
      after = null;
      for (const { city, role, count } of rows) {
        if (count < 0) after = city;
        else addRow(city!, role, sign * count);
      }
    }
  };
  await addWindows(COUNTS_WINDOW_SQL, 1);
  if (hideNoTextMode(process.env.OPENQAREER_HIDE_NO_TEXT) === 'on') {
    await addWindows(HIDDEN_WINDOW_SQL, -1);
  }
  return listings.map((row) => ({
    ...row,
    main_count: row.count,
    count: row.count + extra.get(listKey(row.place_slug, row.role_slug))!,
  }));
}
