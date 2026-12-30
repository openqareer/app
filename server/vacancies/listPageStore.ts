import type { DatabaseSync } from 'node:sqlite';

/**
 * B974: страницы-списки, найденные чтением. `OPENQAREER_LIST_PAGE`: пусто/`off` — ничего;
 * `count` — только список; `on` — новые записи закрываются; `undo` — закрытые возвращаются.
 * Записанные до первого `on` правило не трогает: их снятие — отдельное решение.
 */
export const LIST_PAGE_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_list_page (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL,
  seen_ms INTEGER NOT NULL,
  retired INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS vacancy_list_page_retired ON vacancy_list_page(retired) WHERE retired = 1;
CREATE TABLE IF NOT EXISTS vacancy_list_page_since (
  one INTEGER PRIMARY KEY CHECK (one = 1),
  since_ms INTEGER NOT NULL
);
`;

export type ListPageMode = 'off' | 'count' | 'on' | 'undo';

export function listPageMode(value: string | undefined): ListPageMode {
  return value === 'count' || value === 'on' || value === 'undo' ? value : 'off';
}

function since(database: DatabaseSync, nowMs: number): number {
  database
    .prepare('INSERT OR IGNORE INTO vacancy_list_page_since (one, since_ms) VALUES (1, ?)')
    .run(nowMs);
  return Number(database.prepare('SELECT since_ms FROM vacancy_list_page_since').get()!.since_ms);
}

function firstSeenSince(database: DatabaseSync, id: string, sinceMs: number): boolean {
  return (
    database
      .prepare('SELECT 1 FROM vacancy_pool_index WHERE id = ? AND first_seen_ms >= ?')
      .get(id, sinceMs) !== undefined
  );
}

/** `true` — запись новая и режим `on`: вызвавший закрывает её. */
export function noteListPage(
  database: DatabaseSync,
  page: { readonly id: string; readonly url: string },
  mode: ListPageMode,
  nowMs: number,
): boolean {
  if (mode !== 'count' && mode !== 'on') return false;
  database.exec(LIST_PAGE_TABLE);
  const retire = mode === 'on' && firstSeenSince(database, page.id, since(database, nowMs));
  database
    .prepare(
      `INSERT INTO vacancy_list_page (id, url, seen_ms, retired) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET seen_ms = excluded.seen_ms,
         retired = max(retired, excluded.retired)`,
    )
    .run(page.id, page.url, nowMs, retire ? 1 : 0);
  return retire;
}

/** Порция закрытых правилом на возврат; взятые отмечаются возвращёнными. */
export function takeRetiredListPages(database: DatabaseSync, limit: number): string[] {
  database.exec(LIST_PAGE_TABLE);
  const ids = database
    .prepare('SELECT id FROM vacancy_list_page WHERE retired = 1 LIMIT ?')
    .all(limit)
    .map((row) => String(row.id));
  const done = database.prepare('UPDATE vacancy_list_page SET retired = 0 WHERE id = ?');
  for (const id of ids) done.run(id);
  return ids;
}
