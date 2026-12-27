/**
 * B889: формат работы и месячная зарплата в рублях для строк каталога, записанных до таблицы
 * `catalog_entry_facets`, и пересчёт зарплаты при смене недели курсов ЦБ.
 *
 * Два прохода по ключу строки, пачками, с курсором в `catalog_facets_backfill_state`:
 * - `catalog-facets-fill-v1`: все строки, один раз;
 * - `catalog-facets-rates-<неделя курса>`: строки с зарплатой, раз в неделю (курс меняется
 *   медленно, порог фильтра приблизительный).
 * Пишутся только изменившиеся строки. Кластеры не читаются, схема каталога не меняется.
 *
 * Конец прохода: `completed = 1` у обоих ключей; в журнале `catalog-facets-backfill-completed`.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { CurrencyRates } from '../../shared/currencyRates';
import {
  ensureCatalogEntryFacets,
  facetsOf,
  upsertCatalogEntryFacets,
} from '../data/catalogEntryFacets';

export const CATALOG_FACETS_FILL_KEY = 'catalog-facets-fill-v1';

const STATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS catalog_facets_backfill_state (
  key TEXT PRIMARY KEY,
  cursor TEXT NOT NULL,
  completed INTEGER NOT NULL CHECK (completed IN (0, 1)),
  updated_at INTEGER NOT NULL
) STRICT`;

/** Ключ недельного пересчёта по дате курса ЦБ (неделя от понедельника). */
export function ratesPassKey(rates: CurrencyRates | undefined): string | undefined {
  if (!rates) return undefined;
  const at = Date.parse(rates.date);
  if (!Number.isFinite(at)) return undefined;
  const week = Math.floor((at / 86_400_000 + 3) / 7);
  return `catalog-facets-rates-${week}`;
}

function readState(database: DatabaseSync, key: string): { cursor: string; completed: boolean } {
  database.exec(STATE_TABLE_SQL);
  const row = database
    .prepare('SELECT cursor, completed FROM catalog_facets_backfill_state WHERE key = ?')
    .get(key) as { cursor: string; completed: number } | undefined;
  return { cursor: row?.cursor ?? '', completed: row?.completed === 1 };
}

function writeState(database: DatabaseSync, key: string, cursor: string, done: boolean): void {
  database
    .prepare(
      `INSERT INTO catalog_facets_backfill_state (key, cursor, completed, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET cursor = excluded.cursor,
         completed = excluded.completed, updated_at = excluded.updated_at`,
    )
    .run(key, cursor, done ? 1 : 0, Math.floor(Date.now() / 1000));
}

interface SourceRow {
  readonly clusterId: string;
  readonly title: string;
  readonly summary: string;
  readonly location: string | null;
  readonly isRemote: number;
  readonly salaryLabel: string | null;
}

export interface FacetsBatchResult {
  readonly scanned: number;
  readonly written: number;
  readonly completed: boolean;
}

/** Строки, у которых посчитанные значения отличаются от записанных. */
function changedFacets(
  database: DatabaseSync,
  rows: readonly SourceRow[],
  rates: CurrencyRates | undefined,
): { id: string; next: ReturnType<typeof facetsOf> }[] {
  const known = database.prepare(
    'SELECT work_format AS workFormat, salary_month_rub AS salaryMonthRub, salary_mid_rub AS salaryMidRub FROM catalog_entry_facets WHERE cluster_id = ?',
  );
  return rows.flatMap((row) => {
    const computed = facetsOf(
      { ...row, isRemote: row.isRemote === 1, salaryLabel: row.salaryLabel },
      rates,
    );
    const current = known.get(row.clusterId) as
      | { workFormat: string; salaryMonthRub: number | null; salaryMidRub: number | null }
      | undefined;
    // B954: формата из поля площадки в строке карточки нет — записанный не стирается.
    const keep =
      computed.workFormat === 'unknown' &&
      (current?.workFormat === 'hybrid' || current?.workFormat === 'office');
    const next = keep
      ? { ...computed, workFormat: current.workFormat as 'hybrid' | 'office' }
      : computed;
    const same =
      current?.workFormat === next.workFormat &&
      current.salaryMonthRub === next.salaryMonthRub &&
      current.salaryMidRub === next.salaryMidRub;
    return same ? [] : [{ id: row.clusterId, next }];
  });
}

function runPass(
  database: DatabaseSync,
  key: string,
  onlySalaried: boolean,
  limit: number,
  rates: CurrencyRates | undefined,
): FacetsBatchResult {
  const state = readState(database, key);
  if (state.completed) return { scanned: 0, written: 0, completed: true };
  ensureCatalogEntryFacets(database);
  const rows = database
    .prepare(
      `SELECT cluster_id AS clusterId, title, summary, location, is_remote AS isRemote,
              salary_label AS salaryLabel
         FROM catalog_entries
        WHERE cluster_id > ? ${onlySalaried ? "AND salary_label IS NOT NULL AND salary_label <> ''" : ''}
        ORDER BY cluster_id LIMIT ?`,
    )
    .all(state.cursor, limit) as unknown as SourceRow[];
  if (rows.length === 0) {
    writeState(database, key, state.cursor, true);
    return { scanned: 0, written: 0, completed: true };
  }
  const changes = changedFacets(database, rows, rates);
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const change of changes) upsertCatalogEntryFacets(database, change.id, change.next);
    writeState(database, key, rows[rows.length - 1]!.clusterId, false);
    database.exec('COMMIT');
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
  return { scanned: rows.length, written: changes.length, completed: false };
}

/** Одна пачка: сначала полное заполнение, потом недельный пересчёт зарплаты. */
export function runCatalogFacetsBatch(
  database: DatabaseSync,
  limit: number,
  rates: CurrencyRates | undefined,
): FacetsBatchResult {
  const fill = runPass(database, CATALOG_FACETS_FILL_KEY, false, limit, rates);
  if (!fill.completed) return fill;
  const weekly = ratesPassKey(rates);
  if (!weekly) return fill;
  return runPass(database, weekly, true, limit, rates);
}
