import type { DatabaseSync } from 'node:sqlite';

/** Строк индекса в одной транзакции переписывания: у частого названия их десятки тысяч. */
export const REWRITE_ROW_CAP = 5_000;
const NO_CAP = -1;

export interface RewriteLabel {
  readonly functions: readonly string[];
  readonly levelRank: number | null;
}

interface SemanticRow {
  readonly rowid: number;
  readonly id: string;
  readonly published_ms: number;
  readonly is_remote: number;
}

/**
 * B901: разбор названия поменялся — вакансии с этим названием переписываются в индексе сразу (удалить
 * и вставить с новым разбором), а не удаляются до следующего прохода догона. Иначе они выпадают из
 * подбора, а глубокий догон вернёт их только через часы (прод 04.11, 939 → 181).
 *
 * Одна порция: не больше `cap` строк по rowid после `afterRowid` и не дальше `maxRowid` (вставленные
 * строки получают больший rowid и заново не читаются). Транзакцию ведёт вызывающий.
 */
export function rewriteSemanticPiece(
  database: DatabaseSync,
  titleKey: string,
  label: RewriteLabel,
  window: { afterRowid: number; maxRowid: number; cap: number },
): { rows: number; lastRowid: number; done: boolean } {
  const rows = database
    .prepare(
      `SELECT rowid, id, published_ms, is_remote FROM vacancy_semantic
       WHERE title_key = ? AND rowid > ? AND rowid <= ? ORDER BY rowid LIMIT ?`,
    )
    .all(titleKey, window.afterRowid, window.maxRowid, window.cap) as unknown as SemanticRow[];
  if (rows.length === 0) return { rows: 0, lastRowid: window.afterRowid, done: true };
  const drop = database.prepare('DELETE FROM vacancy_semantic WHERE rowid = ?');
  for (const row of rows) drop.run(row.rowid);
  const insert = database.prepare(
    `INSERT OR IGNORE INTO vacancy_semantic (id, function_code, level_rank, title_key, published_ms, is_remote)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    for (const code of label.functions) {
      insert.run(row.id, code, label.levelRank, titleKey, row.published_ms, row.is_remote);
    }
  }
  return {
    rows: rows.length,
    lastRowid: rows[rows.length - 1]!.rowid,
    done: window.cap !== NO_CAP && rows.length < window.cap,
  };
}

/** Всё название разом, в транзакции вызывающего (разбор моделью). */
export function rewriteSemanticAll(database: DatabaseSync, titleKey: string, label: RewriteLabel): number {
  return rewriteSemanticPiece(database, titleKey, label, {
    afterRowid: 0,
    maxRowid: Number.MAX_SAFE_INTEGER,
    cap: NO_CAP,
  }).rows;
}

/**
 * Всё название порциями по `cap` строк, каждая порция в своей короткой транзакции. Прерывание посреди
 * переписывания ничего не теряет: непереписанные строки остаются со старым разбором, а не удаляются.
 * Возвращает число переписанных строк и самую большую порцию.
 */
export function rewriteSemanticInPieces(
  database: DatabaseSync,
  titleKey: string,
  label: RewriteLabel,
  cap = REWRITE_ROW_CAP,
): { rows: number; biggestPiece: number } {
  const maxRowid = (
    database.prepare('SELECT max(rowid) AS m FROM vacancy_semantic').get() as { m: number | null }
  ).m;
  let afterRowid = 0;
  let rows = 0;
  let biggestPiece = 0;
  if (maxRowid === null) return { rows, biggestPiece };
  for (;;) {
    database.exec('BEGIN');
    let piece;
    try {
      piece = rewriteSemanticPiece(database, titleKey, label, { afterRowid, maxRowid, cap });
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
    rows += piece.rows;
    biggestPiece = Math.max(biggestPiece, piece.rows);
    afterRowid = piece.lastRowid;
    if (piece.done) return { rows, biggestPiece };
  }
}
