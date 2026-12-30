import type { DatabaseSync } from 'node:sqlite';
import { dropAbsorbRedirect } from '../absorbRedirects/absorbRedirects';
import { tableExists } from '../clusterSplit';
import { restoreRows, ROWID, type Row } from '../clusterSplitJournal';

/**
 * B910: журнал склейки. На каждую ушедшую карточку одна строка: прежние строки её и главной,
 * что записано главной и какие переходы переставлены. По нему склейка откатывается целиком.
 * `absorbed_by`: главную уже поглотило обычное сведение, откат оставил склейку как есть (B959).
 */
const CARD_MERGE_JOURNAL_TABLE = `
CREATE TABLE IF NOT EXISTS card_merge_journal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  step_id TEXT NOT NULL,
  node TEXT NOT NULL,
  gone_card TEXT NOT NULL,
  main_card TEXT NOT NULL,
  gone_rows_json TEXT NOT NULL,
  main_rows_json TEXT NOT NULL,
  main_after_json TEXT NOT NULL,
  moved_redirects_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  absorbed_by TEXT
) STRICT;
`;

/** Журнал первой пробы (#2477) мог появиться без `absorbed_by`. */
export function ensureCardMergeJournal(db: DatabaseSync): void {
  db.exec(CARD_MERGE_JOURNAL_TABLE);
  const columns = db.prepare('PRAGMA table_info(card_merge_journal)').all() as { name: string }[];
  if (!columns.some(({ name }) => name === 'absorbed_by')) {
    db.exec('ALTER TABLE card_merge_journal ADD COLUMN absorbed_by TEXT');
  }
}

export interface MergeJournalRow {
  readonly id: number;
  readonly step_id: string;
  readonly node: string;
  readonly gone_card: string;
  readonly main_card: string;
  readonly gone_rows_json: string;
  readonly main_rows_json: string;
  readonly main_after_json: string;
  readonly moved_redirects_json: string;
}

export type CardRows = Readonly<Record<string, readonly Row[]>>;

/**
 * Строки карточки, которые склейка снимает или переписывает. `catalog_entries` раньше отметок
 * о тексте: её удаление уносит их триггером. Выжимки (`catalog_ru_summaries`) склейка не трогает.
 */
const CARD_TABLES: readonly {
  readonly table: string;
  readonly column: string;
  readonly rowid?: true;
}[] = [
  { table: 'vacancy_clusters', column: 'id', rowid: true },
  { table: 'vacancy_cluster_keys', column: 'cluster_id' },
  { table: 'catalog_entries', column: 'cluster_id', rowid: true },
  { table: 'catalog_entries_seen', column: 'cluster_id' },
  { table: 'catalog_first_seen', column: 'cluster_id' },
  { table: 'catalog_entry_facets', column: 'cluster_id' },
  { table: 'catalog_text_hidden', column: 'cluster_id' },
  { table: 'catalog_text_short', column: 'cluster_id' },
];

export function snapshotCard(db: DatabaseSync, clusterId: string): CardRows {
  return Object.fromEntries(
    CARD_TABLES.filter(({ table }) => tableExists(db, table)).map(({ table, column, rowid }) => [
      table,
      db
        .prepare(`SELECT ${rowid ? `rowid AS ${ROWID}, ` : ''}* FROM ${table} WHERE ${column} = ?`)
        .all(clusterId) as Row[],
    ]),
  );
}

export function removeCard(db: DatabaseSync, clusterId: string): void {
  for (const { table, column } of CARD_TABLES) {
    if (tableExists(db, table)) {
      db.prepare(`DELETE FROM ${table} WHERE ${column} = ?`).run(clusterId);
    }
  }
}

/** Адрес, занятый с тех пор другой карточкой, остаётся за ней, как в проекции каталога. */
function freePages(db: DatabaseSync, rows: readonly Row[]): readonly Row[] {
  const holder = db.prepare(
    'SELECT 1 FROM catalog_entries WHERE entry_key = ? AND cluster_id <> ?',
  );
  return rows.filter((row) => holder.get(row.entry_key!, row.cluster_id!) === undefined);
}

/**
 * Прежний rowid возвращается: сведение предпочитает карточку, записанную раньше. Занятый с тех
 * пор другой строкой уступает.
 */
function withFreeRowid(db: DatabaseSync, table: string, row: Row): Row {
  if (row[ROWID] === undefined) return row;
  const taken = db.prepare(`SELECT 1 FROM ${table} WHERE rowid = ?`).get(row[ROWID]);
  return taken
    ? Object.fromEntries(Object.entries(row).filter(([column]) => column !== ROWID))
    : row;
}

export function restoreCard(db: DatabaseSync, clusterId: string, snapshot: CardRows): void {
  dropAbsorbRedirect(db, clusterId);
  removeCard(db, clusterId);
  for (const { table } of CARD_TABLES) {
    const saved = snapshot[table] ?? [];
    const rows = table === 'catalog_entries' ? freePages(db, saved) : saved;
    restoreRows(
      db,
      table,
      rows.map((row) => withFreeRowid(db, table, row)),
    );
  }
}
