/** B959: возврат переходов по журналу, от последней записи к первой. */
import type { DatabaseSync } from 'node:sqlite';
import { JOURNAL_TABLE } from './absorbRedirects';

const ROWS_PER_STEP = 500;

interface JournalRow {
  readonly id: number;
  readonly old_key: string;
  readonly before_json: string | null;
  readonly new_cluster_id: string;
}

export interface AbsorbRevertResult {
  readonly restored: number;
  /** Переход с тех пор сняли или переставили: он оставлен как есть. */
  readonly changed: number;
  readonly left: number;
}

export function revertAbsorbRedirects(db: DatabaseSync, limit = ROWS_PER_STEP): AbsorbRevertResult {
  db.exec(JOURNAL_TABLE);
  const remove = db.prepare(
    'DELETE FROM vacancy_catalog_redirects WHERE old_key = ? AND new_cluster_id = ?',
  );
  const restore = db.prepare(
    `UPDATE vacancy_catalog_redirects SET new_cluster_id = ?, new_key = ?
      WHERE old_key = ? AND new_cluster_id = ?`,
  );
  const forget = db.prepare('DELETE FROM absorb_redirect_journal WHERE id = ?');
  let restored = 0;
  let checked = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    const rows = db
      .prepare('SELECT * FROM absorb_redirect_journal ORDER BY id DESC LIMIT ?')
      .all(limit) as unknown as JournalRow[];
    for (const row of rows) {
      const before = row.before_json
        ? (JSON.parse(row.before_json) as { new_cluster_id: string; new_key: string })
        : undefined;
      const { changes } = before
        ? restore.run(before.new_cluster_id, before.new_key, row.old_key, row.new_cluster_id)
        : remove.run(row.old_key, row.new_cluster_id);
      restored += Number(changes);
      checked += 1;
      forget.run(row.id);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  const { left } = db.prepare('SELECT count(*) AS left FROM absorb_redirect_journal').get() as {
    left: number;
  };
  return { restored, changed: checked - restored, left };
}
