import type { DatabaseSync } from 'node:sqlite';

/**
 * B907: журнал шага, по нему `back` возвращает всё. `company`: выключенный источник и номера
 * правок сайта в `company_edit_log`; `card`: карточка до и после; `loose`: записи без карточки.
 */
export const FOREIGN_JOURNAL_TABLE = `
CREATE TABLE IF NOT EXISTS foreign_source_journal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  key TEXT NOT NULL,
  detail_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
) STRICT;
`;

export type JournalKind = 'company' | 'card' | 'loose';

export interface ForeignJournalRow {
  readonly id: number;
  readonly kind: JournalKind;
  readonly key: string;
  readonly detail_json: string;
}

export function journal(
  db: DatabaseSync,
  kind: JournalKind,
  key: string,
  detail: unknown,
  now: number,
): void {
  db.prepare(
    'INSERT INTO foreign_source_journal (kind, key, detail_json, created_at) VALUES (?, ?, ?, ?)',
  ).run(kind, key, JSON.stringify(detail), now);
}

export function journaledCompanies(db: DatabaseSync): ReadonlySet<string> {
  const rows = db
    .prepare("SELECT key FROM foreign_source_journal WHERE kind = 'company'")
    .all() as { key: string }[];
  return new Set(rows.map((row) => row.key));
}
