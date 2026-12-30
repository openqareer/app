import type { DatabaseSync } from 'node:sqlite';
import type { CatalogEntryRow } from './vacancyCatalogProjection';

/**
 * Больше строк за раз формат не получают: чтения по 50 000 карточек (обход всего каталога) его
 * не показывают. Наибольшее окно страницы — удалённые на других языках, 3000.
 */
export const FORMAT_ROWS_CAP = 3000;

/**
 * B954: в `catalog_entries` формата нет, он лежит в фасетах. Прочитанные строки получают «гибрид»
 * и «на месте» оттуда же, по чему их отбирает фильтр, — поиском по первичному ключу.
 */
export function withFacetFormats(
  db: DatabaseSync,
  rows: readonly CatalogEntryRow[],
): CatalogEntryRow[] {
  if (rows.length === 0 || rows.length > FORMAT_ROWS_CAP) return [...rows];
  const found = db
    .prepare(
      `SELECT cluster_id AS id, work_format AS format FROM catalog_entry_facets
        WHERE cluster_id IN (SELECT value FROM json_each(?))
          AND work_format IN ('hybrid', 'office')`,
    )
    .all(JSON.stringify(rows.map((row) => row.clusterId))) as unknown as {
    id: string;
    format: 'hybrid' | 'office';
  }[];
  const formats = new Map(found.map((row) => [row.id, row.format]));
  return rows.map((row) => {
    const format = row.isRemote ? undefined : formats.get(row.clusterId);
    return format ? { ...row, statedWorkFormat: format } : row;
  });
}
