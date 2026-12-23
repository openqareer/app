/**
 * Поиск списка каталога по названию вакансии (`?title=`) по ключам `title_token`. Замер прода
 * 23.12: 0,002–0,6 с, пока у самого редкого слова не больше `TITLE_KEY_CAP` карточек; частые слова
 * читаются обычным просмотром свежих вакансий (до 0,5 с). Новый индекс не нужен.
 */
import type { DatabaseSync } from 'node:sqlite';
import { publicCatalogEntrySql } from './catalogTextHidden';
import type { CatalogEntriesQuery } from './vacancyCatalogProjection';
import { titleSearchTokens } from './vacancyDeduplicator';

export const TITLE_KEY_CAP = 2_000;
/** Один запрос читает все города сразу: страница языка спрашивает их по одному. */
const TTL_MS = 60_000;
const MAX_REMEMBERED = 20;

export interface TitleCatalogRow {
  readonly entryKey: string;
  readonly publishedMs: number;
  readonly company: string;
  readonly title: string;
  readonly placeSlug: string | null;
  readonly roleSlug: string | null;
  readonly workFormat: string | null;
  readonly salaryMonthRub: number | null;
}

type Scope = Pick<CatalogEntriesQuery, 'place' | 'role' | 'after'>;

const KEY = "kind = 'title_token' AND key = ?";

function keyRows(database: DatabaseSync, key: string): number {
  const row = database
    .prepare(`SELECT count(*) AS n FROM (SELECT 1 FROM vacancy_cluster_keys WHERE ${KEY} LIMIT ?)`)
    .get(key, TITLE_KEY_CAP + 1) as { n: number };
  return row.n;
}

function readByKeys(database: DatabaseSync, keys: readonly string[]): TitleCatalogRow[] {
  const [driver = '', ...rest] = keys;
  const also = rest.map(
    () =>
      `EXISTS (SELECT 1 FROM vacancy_cluster_keys w WHERE w.kind = 'title_token' AND w.key = ?
         AND w.cluster_id = k.cluster_id)`,
  );
  // CROSS JOIN держит порядок чтения от редкого слова, как у поиска по компании.
  return database
    .prepare(
      `SELECT catalog_entries.entry_key AS entryKey, catalog_entries.published_ms AS publishedMs,
              catalog_entries.company AS company, catalog_entries.title AS title,
              catalog_entries.place_slug AS placeSlug, catalog_entries.role_slug AS roleSlug,
              f.work_format AS workFormat, f.salary_month_rub AS salaryMonthRub
         FROM vacancy_cluster_keys k
         CROSS JOIN catalog_entries ON catalog_entries.cluster_id = k.cluster_id
         LEFT JOIN catalog_entry_facets f ON f.cluster_id = catalog_entries.cluster_id
        WHERE ${["k.kind = 'title_token' AND k.key = ?", ...also, publicCatalogEntrySql()].join(' AND ')}
        ORDER BY catalog_entries.published_ms DESC, catalog_entries.entry_key ASC`,
    )
    .all(driver, ...rest) as unknown as TitleCatalogRow[];
}

interface Remembered {
  readonly at: number;
  readonly rows: readonly TitleCatalogRow[];
}

const memory = new WeakMap<DatabaseSync, Map<string, Remembered>>();

function remembered(database: DatabaseSync, keys: readonly string[]): readonly TitleCatalogRow[] {
  const byTitle = memory.get(database) ?? new Map<string, Remembered>();
  memory.set(database, byTitle);
  const id = keys.join(' ');
  const known = byTitle.get(id);
  if (known && Date.now() - known.at < TTL_MS) return known.rows;
  const rows = readByKeys(database, keys);
  if (byTitle.size >= MAX_REMEMBERED) byTitle.delete(byTitle.keys().next().value!);
  byTitle.set(id, { at: Date.now(), rows });
  return rows;
}

const inScope = (row: TitleCatalogRow, { place, role, after }: Scope): boolean =>
  (!place || row.placeSlug === place) &&
  (!role || row.roleSlug === role) &&
  (!after ||
    row.publishedMs < after.publishedMs ||
    (row.publishedMs === after.publishedMs && row.entryKey > after.key));

/** `null` — все слова слишком частые: тогда список читают подряд и отбирают `titleMatches`. */
export function readTitleCatalogRows(
  database: DatabaseSync,
  title: string,
  scope: Scope,
): TitleCatalogRow[] | null {
  const words = titleSearchTokens(title)
    .map((word) => ({ word, rows: keyRows(database, word) }))
    .sort((a, b) => a.rows - b.rows);
  const rarest = words[0];
  if (!rarest) return [];
  if (rarest.rows > TITLE_KEY_CAP) return null;
  const keys = words.map(({ word }) => word);
  return remembered(database, keys).filter((row) => inScope(row, scope));
}

/** Все слова запроса есть в названии; запрос без единого слова не подходит ни к чему. */
export function titleMatches(title: string, wanted: string): boolean {
  const words = new Set(titleSearchTokens(title));
  const asked = titleSearchTokens(wanted);
  return asked.length > 0 && asked.every((word) => words.has(word));
}
