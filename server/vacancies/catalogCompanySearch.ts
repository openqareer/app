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

/** Общий срок запроса вышел: чтение обрывается, ничего не возвращая. */
export type Expired = () => boolean;
const never: Expired = () => false;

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
  expired: Expired,
): CompanyCatalogRow[] | null {
  const [driver = '', ...rest] = keys;
  const also = rest.map(
    () =>
      `EXISTS (SELECT 1 FROM vacancy_cluster_keys w WHERE w.kind = 'company_token' AND w.key = ?
         AND w.cluster_id = k.cluster_id)`,
  );
  // CROSS JOIN держит порядок чтения: без него SQLite шёл по всему каталогу (прод: 14–23 с).
  const found = database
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
    .iterate(driver, ...rest, ...params) as unknown as IterableIterator<CompanyCatalogRow>;
  const rows: CompanyCatalogRow[] = [];
  for (const row of found) {
    if (expired()) return null;
    rows.push(row);
  }
  return rows;
}

const newestFirst = (a: CompanyCatalogRow, b: CompanyCatalogRow): number =>
  b.publishedMs - a.publishedMs || (a.entryKey < b.entryKey ? -1 : 1);

/**
 * Карточки компании с этим названием (`wanted` — в нижнем регистре), новые первыми.
 * `null` — по ключам не ищется: в названии нет слов, все слишком частые или не успели.
 */
export function readCompanyCatalogRows(
  database: DatabaseSync,
  wanted: string,
  where: readonly string[],
  params: readonly SQLInputValue[],
  expired: Expired = never,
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
    expired,
  );
  if (!found) return null;
  // После переименования ключи хранят прежнее, часто слитное написание.
  const joined = companyNameTokens(wanted).join('');
  if (words.length > 1 && keyRows(database, joined) <= COMPANY_KEY_CAP) {
    const renamed = rowsByKeys(database, [joined], where, params, expired);
    if (!renamed) return null;
    found.push(...renamed);
  }
  const unique = new Map(found.map((row) => [row.entryKey, row]));
  return [...unique.values()]
    .filter((row) => row.company.toLowerCase() === wanted)
    .sort(newestFirst);
}
