/**
 * Фильтр каталога `?company=` по ключам `company_token`. Просмотр свежих карточек подряд до
 * редкой компании не доставал: пустая таблица с «Показать ещё». Замер прода 23.12: по словам
 * названия вакансии Google находятся за 0,17 с; новый индекс не нужен.
 */
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { companyNameTokens } from './vacancyDeduplicator';

/** Названия из одних слов чаще этого («group», «health») по ключам не ищутся: запрос идёт в веб. */
export const COMPANY_KEY_CAP = 10_000;

export interface CompanyCatalogRow {
  readonly entryKey: string;
  readonly publishedMs: number;
  readonly company: string;
  readonly title: string;
  readonly workFormat: string | null;
  readonly salaryMonthRub: number | null;
}

const KEY = "kind = 'company_token' AND key = ?";

function keyRows(database: DatabaseSync, key: string): number {
  const row = database
    .prepare(`SELECT count(*) AS n FROM (SELECT 1 FROM vacancy_cluster_keys WHERE ${KEY} LIMIT ?)`)
    .get(key, COMPANY_KEY_CAP + 1) as { n: number };
  return row.n;
}

/** Карточки, у которых есть все `keys`; первый — самый редкий, по нему идёт чтение. */
function rowsByKeys(
  database: DatabaseSync,
  keys: readonly string[],
  where: readonly string[],
  params: readonly SQLInputValue[],
): CompanyCatalogRow[] {
  const [driver = '', ...rest] = keys;
  const also = rest.map(
    () =>
      `EXISTS (SELECT 1 FROM vacancy_cluster_keys w WHERE w.kind = 'company_token' AND w.key = ?
         AND w.cluster_id = k.cluster_id)`,
  );
  // CROSS JOIN держит порядок чтения: без него SQLite шёл по всему каталогу (прод: 14–23 с).
  return database
    .prepare(
      `SELECT catalog_entries.entry_key AS entryKey, catalog_entries.published_ms AS publishedMs,
              catalog_entries.company AS company, catalog_entries.title AS title,
              f.work_format AS workFormat,
              f.salary_month_rub AS salaryMonthRub
         FROM vacancy_cluster_keys k
         CROSS JOIN catalog_entries ON catalog_entries.cluster_id = k.cluster_id
         LEFT JOIN catalog_entry_facets f ON f.cluster_id = catalog_entries.cluster_id
        WHERE k.kind = 'company_token' AND k.key = ? AND ${[...also, ...where].join(' AND ')}`,
    )
    .all(driver, ...rest, ...params) as unknown as CompanyCatalogRow[];
}

const newestFirst = (a: CompanyCatalogRow, b: CompanyCatalogRow): number =>
  b.publishedMs - a.publishedMs || (a.entryKey < b.entryKey ? -1 : 1);

/**
 * Карточки компании с этим названием (`wanted` — в нижнем регистре), новые первыми.
 * `null` — по ключам не ищется: в названии нет слов или все слишком частые.
 */
export function readCompanyCatalogRows(
  database: DatabaseSync,
  wanted: string,
  where: readonly string[],
  params: readonly SQLInputValue[],
): CompanyCatalogRow[] | null {
  const words = companyNameTokens(wanted)
    .map((word) => ({ word, rows: keyRows(database, word) }))
    .sort((a, b) => a.rows - b.rows);
  const rarest = words[0];
  if (!rarest || rarest.rows > COMPANY_KEY_CAP) return null;
  const found = rowsByKeys(
    database,
    words.map(({ word }) => word),
    where,
    params,
  );
  // После переименования ключи хранят прежнее, часто слитное написание.
  const joined = companyNameTokens(wanted).join('');
  if (words.length > 1 && keyRows(database, joined) <= COMPANY_KEY_CAP) {
    found.push(...rowsByKeys(database, [joined], where, params));
  }
  const unique = new Map(found.map((row) => [row.entryKey, row]));
  return [...unique.values()]
    .filter((row) => row.company.toLowerCase() === wanted)
    .sort(newestFirst);
}
