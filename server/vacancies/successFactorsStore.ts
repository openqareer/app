import type { DatabaseSync } from 'node:sqlite';

/**
 * Ответы страниц SuccessFactors (B911): вакансия ждёт здесь второго «закрыта», открытые страницы
 * служат свидетелями, что сайт отвечает как обычно. Ответы живут 3 суток, снятое — пока не
 * понадобится возврат.
 */
export const SF_TABLES = `
CREATE TABLE IF NOT EXISTS sf_page_answers (
  vacancy_id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  url TEXT NOT NULL,
  state TEXT NOT NULL,
  text TEXT NOT NULL DEFAULT '',
  first_ms INTEGER NOT NULL DEFAULT 0,
  second_ms INTEGER NOT NULL DEFAULT 0,
  due_ms INTEGER NOT NULL DEFAULT 0,
  touched_ms INTEGER NOT NULL,
  removed_ms INTEGER NOT NULL DEFAULT 0,
  noted INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS sf_page_answers_source ON sf_page_answers(source_id, state);
CREATE INDEX IF NOT EXISTS sf_page_answers_due ON sf_page_answers(due_ms) WHERE due_ms > 0;
CREATE INDEX IF NOT EXISTS sf_page_answers_removed
  ON sf_page_answers(removed_ms) WHERE removed_ms <> 0;
`;

const HOUR_MS = 60 * 60_000;
/** Между двумя «закрыта» — не меньше. */
export const SECOND_AFTER_MS = 12 * HOUR_MS;
const KEEP_MS = 3 * 24 * HOUR_MS;

export interface PageLink {
  readonly id: string;
  readonly sourceId: string;
  readonly url: string;
}

export interface AnswerRow extends PageLink {
  readonly text: string;
  readonly firstMs: number;
  readonly removedMs: number;
  readonly noted: number;
}

const COLUMNS = `vacancy_id AS id, source_id AS sourceId, url, text, first_ms AS firstMs,
  removed_ms AS removedMs, noted`;

/** Открытая обнуляет счёт «закрыта». */
export function noteOpen(database: DatabaseSync, link: PageLink, nowMs: number): void {
  database
    .prepare(
      `INSERT INTO sf_page_answers (vacancy_id, source_id, url, state, touched_ms)
       VALUES (?, ?, ?, 'open', ?)
       ON CONFLICT (vacancy_id) DO UPDATE SET
         state = 'open', text = '', first_ms = 0, second_ms = 0, due_ms = 0,
         noted = 0, touched_ms = excluded.touched_ms`,
    )
    .run(link.id, link.sourceId, link.url, nowMs);
}

/** «Закрыта» при свидетеле: первая ставит второй вопрос, вторая не раньше чем через 12 часов. */
export function noteClosed(
  database: DatabaseSync,
  link: PageLink,
  text: string,
  nowMs: number,
): void {
  database
    .prepare(
      `INSERT INTO sf_page_answers
         (vacancy_id, source_id, url, state, text, first_ms, due_ms, touched_ms)
       VALUES (?1, ?2, ?3, 'closed', ?4, ?5, ?5 + ${SECOND_AFTER_MS}, ?5)
       ON CONFLICT (vacancy_id) DO UPDATE SET
         state = 'closed', text = excluded.text, touched_ms = excluded.touched_ms,
         first_ms = CASE WHEN first_ms = 0 THEN ?5 ELSE first_ms END,
         second_ms = CASE WHEN first_ms > 0 AND ?5 - first_ms >= ${SECOND_AFTER_MS}
                          THEN ?5 ELSE second_ms END,
         due_ms = CASE WHEN first_ms = 0 THEN ?5 + ${SECOND_AFTER_MS}
                       WHEN ?5 - first_ms >= ${SECOND_AFTER_MS} THEN 0
                       ELSE first_ms + ${SECOND_AFTER_MS} END`,
    )
    .run(link.id, link.sourceId, link.url, text, nowMs);
}

/** Неясно: прежнее «закрыта» не пропадает и переспрашивается через час, остальное ждёт круга. */
export function noteUnclear(database: DatabaseSync, link: PageLink, nowMs: number): void {
  database
    .prepare(
      `INSERT INTO sf_page_answers (vacancy_id, source_id, url, state, due_ms, touched_ms)
       VALUES (?1, ?2, ?3, 'unclear', 0, ?4)
       ON CONFLICT (vacancy_id) DO UPDATE SET
         due_ms = CASE WHEN first_ms > 0 THEN ?4 + ${HOUR_MS} ELSE 0 END, touched_ms = ?4`,
    )
    .run(link.id, link.sourceId, link.url, nowMs);
}

export function dueLinks(database: DatabaseSync, nowMs: number, limit: number): PageLink[] {
  return database
    .prepare(
      `SELECT ${COLUMNS} FROM sf_page_answers
        WHERE due_ms > 0 AND due_ms <= ? AND removed_ms = 0 ORDER BY due_ms LIMIT ?`,
    )
    .all(nowMs, limit) as unknown as PageLink[];
}

export function knownIds(database: DatabaseSync, ids: readonly string[]): ReadonlySet<string> {
  const rows = database
    .prepare(
      `SELECT vacancy_id AS id FROM sf_page_answers
        WHERE vacancy_id IN (SELECT value FROM json_each(?))`,
    )
    .all(JSON.stringify(ids)) as { id: string }[];
  return new Set(rows.map((row) => row.id));
}

/** Ждёт второго ответа или снятия: проверка по HEAD не должна отмечать такую виденной. */
export function pendingClosed(database: DatabaseSync, id: string): boolean {
  return (
    database
      .prepare(
        `SELECT 1 FROM sf_page_answers
          WHERE vacancy_id = ? AND state = 'closed' AND removed_ms = 0`,
      )
      .get(id) !== undefined
  );
}

export function openSince(database: DatabaseSync, sourceId: string, sinceMs: number): boolean {
  return (
    database
      .prepare(
        `SELECT 1 FROM sf_page_answers
          WHERE source_id = ? AND state = 'open' AND touched_ms >= ? LIMIT 1`,
      )
      .get(sourceId, sinceMs) !== undefined
  );
}

/** Недавно открытая страница источника: из ответов, иначе самая недавно виденная запись пула. */
export function recentOpen(database: DatabaseSync, sourceId: string): PageLink | undefined {
  const answered = database
    .prepare(
      `SELECT ${COLUMNS} FROM sf_page_answers
        WHERE source_id = ? AND state = 'open' ORDER BY touched_ms DESC LIMIT 1`,
    )
    .get(sourceId) as PageLink | undefined;
  if (answered) return answered;
  return database
    .prepare(
      `SELECT id, source_id AS sourceId, url FROM vacancy_pool_index
         INDEXED BY vacancy_pool_index_source
        WHERE source_id = ? AND expired = 0 AND url <> ''
        ORDER BY observed_ms DESC LIMIT 1`,
    )
    .get(sourceId) as PageLink | undefined;
}

/** Дважды закрытые, ещё не снятые. */
export function confirmed(database: DatabaseSync, limit: number): AnswerRow[] {
  return database
    .prepare(
      `SELECT ${COLUMNS} FROM sf_page_answers
        WHERE state = 'closed' AND second_ms > 0 AND removed_ms = 0
        ORDER BY second_ms LIMIT ?`,
    )
    .all(limit) as unknown as AnswerRow[];
}

export interface SourceShare {
  readonly source: string;
  readonly closed: number;
  readonly checked: number;
}

export function sourceShare(database: DatabaseSync, sourceId: string): SourceShare {
  const row = database
    .prepare(
      `SELECT count(*) FILTER (WHERE state = 'closed') AS closed,
              count(*) FILTER (WHERE state <> 'unclear') AS checked
         FROM sf_page_answers WHERE source_id = ? AND removed_ms = 0`,
    )
    .get(sourceId) as { closed: number; checked: number };
  return { source: sourceId, ...row };
}

/** Источники без единой открытой страницы: не снимаются никогда. */
export function withoutOpen(database: DatabaseSync): { source: string; asked: number }[] {
  return database
    .prepare(
      `SELECT source_id AS source, count(*) AS asked FROM sf_page_answers
        GROUP BY source_id HAVING count(*) FILTER (WHERE state = 'open') = 0`,
    )
    .all() as { source: string; asked: number }[];
}

export function removedSince(database: DatabaseSync, sinceMs: number): number {
  const row = database
    .prepare('SELECT count(*) AS n FROM sf_page_answers WHERE removed_ms <> 0 AND removed_ms >= ?')
    .get(sinceMs) as { n: number };
  return row.n;
}

export function removedRows(database: DatabaseSync, limit: number): AnswerRow[] {
  return database
    .prepare(`SELECT ${COLUMNS} FROM sf_page_answers WHERE removed_ms > 0 LIMIT ?`)
    .all(limit) as unknown as AnswerRow[];
}

export function markRemoved(database: DatabaseSync, id: string, atMs: number): void {
  database.prepare('UPDATE sf_page_answers SET removed_ms = ? WHERE vacancy_id = ?').run(atMs, id);
}

export function markReturned(database: DatabaseSync, id: string): void {
  database
    .prepare('UPDATE sf_page_answers SET removed_ms = -abs(removed_ms) WHERE vacancy_id = ?')
    .run(id);
}

export function markNoted(database: DatabaseSync, id: string): void {
  database.prepare('UPDATE sf_page_answers SET noted = 1 WHERE vacancy_id = ?').run(id);
}

export function forget(database: DatabaseSync, id: string): void {
  database.prepare('DELETE FROM sf_page_answers WHERE vacancy_id = ?').run(id);
}

/** И то, что 3 суток так и не получило второго ответа. */
export function forgetOld(database: DatabaseSync, nowMs: number): void {
  database
    .prepare(
      `DELETE FROM sf_page_answers
        WHERE removed_ms = 0
          AND (touched_ms < ?1 OR (second_ms = 0 AND first_ms > 0 AND first_ms < ?1))`,
    )
    .run(nowMs - KEEP_MS);
}

/** Открытая после первого «закрыта» по чтению источника. */
export function listedSince(database: DatabaseSync, id: string, sinceMs: number): boolean {
  return (
    database
      .prepare('SELECT 1 FROM vacancy_pool_index WHERE id = ? AND observed_ms > ?')
      .get(id, sinceMs) !== undefined
  );
}
