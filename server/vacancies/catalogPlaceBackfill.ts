/**
 * Раздел места у строк каталога, записанных до правила городов-тёзок («Moscow, ID» больше не
 * Москва). Проход по ключу строки пачками, с курсором в таблице состояния: после перезапуска идёт
 * дальше. Место считается по колонкам `location` и `is_remote`, кластеры не читаются. Под
 * блокировкой записи только `UPDATE` изменившихся строк (их единицы), схема не меняется.
 *
 * Конец прохода: обе строки `catalog_place_backfill_state` (`…:entries`, `…:archive`) имеют
 * `completed = 1`; в журнале — `catalog-place-backfill-completed`.
 */
import type { DatabaseSync } from 'node:sqlite';
import { catalogPlaceOf } from './vacancyCatalogFacets';
import type { CatalogEntry } from './vacancyCatalogPage';

/** v2: «UNAVAILABLE» больше не город (B904), строки раздела пересчитываются тем же проходом. */
export const CATALOG_PLACE_BACKFILL_KEY = 'catalog-place-homonym-v2';

const STATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS catalog_place_backfill_state (
  key TEXT PRIMARY KEY,
  cursor TEXT NOT NULL,
  completed INTEGER NOT NULL CHECK (completed IN (0, 1)),
  updated_at INTEGER NOT NULL
) STRICT`;

interface Target {
  readonly table: 'catalog_entries' | 'catalog_archive_cards';
  readonly keyColumn: 'cluster_id' | 'entry_key';
  readonly suffix: 'entries' | 'archive';
}

const TARGETS: readonly Target[] = [
  { table: 'catalog_entries', keyColumn: 'cluster_id', suffix: 'entries' },
  { table: 'catalog_archive_cards', keyColumn: 'entry_key', suffix: 'archive' },
];

interface Row {
  readonly id: string;
  readonly location: string;
  readonly isRemote: number;
  readonly slug: string | null;
  readonly label: string | null;
}

export interface PlaceBatchResult {
  readonly scanned: number;
  readonly updated: number;
  readonly completed: boolean;
}

function tableExists(database: DatabaseSync, table: string): boolean {
  return Boolean(
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table),
  );
}

function readState(database: DatabaseSync, key: string): { cursor: string; completed: boolean } {
  database.exec(STATE_TABLE_SQL);
  const row = database
    .prepare('SELECT cursor, completed FROM catalog_place_backfill_state WHERE key = ?')
    .get(key) as { cursor: string; completed: number } | undefined;
  return { cursor: row?.cursor ?? '', completed: row?.completed === 1 };
}

function writeState(database: DatabaseSync, key: string, cursor: string, done: boolean): void {
  database
    .prepare(
      `INSERT INTO catalog_place_backfill_state (key, cursor, completed, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET cursor = excluded.cursor,
         completed = excluded.completed, updated_at = excluded.updated_at`,
    )
    .run(key, cursor, done ? 1 : 0, Math.floor(Date.now() / 1000));
}

function runTarget(database: DatabaseSync, target: Target, limit: number, key: string) {
  const stateKey = `${key}:${target.suffix}`;
  const state = readState(database, stateKey);
  if (state.completed || !tableExists(database, target.table)) {
    return { scanned: 0, updated: 0, completed: true };
  }
  // Тёзка без запятой в строке места невозможен: хвост места и есть признак.
  const rows = database
    .prepare(
      `SELECT ${target.keyColumn} AS id, location, is_remote AS isRemote,
              place_slug AS slug, place_label AS label
         FROM ${target.table}
        WHERE ${target.keyColumn} > ? AND location LIKE '%,%'
        ORDER BY ${target.keyColumn} LIMIT ?`,
    )
    .all(state.cursor, limit) as unknown as Row[];
  if (rows.length === 0) {
    writeState(database, stateKey, state.cursor, true);
    return { scanned: 0, updated: 0, completed: true };
  }
  const changes = rows.flatMap((row) => {
    const place = catalogPlaceOf({
      location: row.location,
      isRemote: row.isRemote === 1,
    } as CatalogEntry);
    const slug = place?.slug ?? null;
    const label = place?.label ?? null;
    return slug === row.slug && label === row.label ? [] : [{ row, slug, label }];
  });
  const update = database.prepare(
    `UPDATE ${target.table} SET place_slug = ?, place_label = ?
      WHERE ${target.keyColumn} = ? AND location = ?`,
  );
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const change of changes) {
      update.run(change.slug, change.label, change.row.id, change.row.location);
    }
    writeState(database, stateKey, rows[rows.length - 1]!.id, false);
    database.exec('COMMIT');
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
  return { scanned: rows.length, updated: changes.length, completed: false };
}

/** Одна пачка: сначала строки каталога, потом архивные карточки. */
export function runCatalogPlaceBackfillBatch(
  database: DatabaseSync,
  limit: number,
  key = CATALOG_PLACE_BACKFILL_KEY,
): PlaceBatchResult {
  let scanned = 0;
  let updated = 0;
  for (const target of TARGETS) {
    const result = runTarget(database, target, limit, key);
    scanned += result.scanned;
    updated += result.updated;
    if (!result.completed) return { scanned, updated, completed: false };
  }
  return { scanned, updated, completed: true };
}
