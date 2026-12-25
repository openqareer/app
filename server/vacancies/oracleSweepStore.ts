import type { DatabaseSync } from 'node:sqlite';

import { oracleNodeOf, otherBoardsOf } from './oracleTwins';

/**
 * Место обхода старых списков Oracle (B911). Хранятся только курсоры, ответы «закрыта» и «не удалось
 * спросить» и снятое: открытые вердикты не пишутся, их только считают.
 */
export const SWEEP_TABLES = `
CREATE TABLE IF NOT EXISTS vacancy_sweep_cursor (
  mode TEXT NOT NULL,
  source_id TEXT NOT NULL,
  after_id TEXT NOT NULL,
  done INTEGER NOT NULL,
  PRIMARY KEY (mode, source_id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS vacancy_sweep_verdict (
  mode TEXT NOT NULL,
  node TEXT NOT NULL,
  number TEXT NOT NULL,
  source_id TEXT NOT NULL,
  verdict TEXT NOT NULL,
  checked_ms INTEGER NOT NULL,
  PRIMARY KEY (mode, node, number)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS vacancy_sweep_node (
  mode TEXT NOT NULL,
  node TEXT NOT NULL,
  judged INTEGER NOT NULL,
  closed INTEGER NOT NULL,
  PRIMARY KEY (mode, node)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS vacancy_sweep_removed (
  vacancy_id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  node TEXT NOT NULL,
  url TEXT NOT NULL,
  number TEXT NOT NULL,
  sections TEXT NOT NULL,
  portion INTEGER NOT NULL DEFAULT 0,
  judged_ms INTEGER NOT NULL,
  removed_ms INTEGER NOT NULL DEFAULT 0,
  detached INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS vacancy_sweep_removed_due
  ON vacancy_sweep_removed(removed_ms, detached);
`;

export type AskingMode = 'count' | 'on';
export type Verdict = 'closed' | 'open' | 'unclear';
/** Давно не виденные идут первыми: закрытых там больше (замер B910). */
export type Group = 'stale' | 'rest';

export interface SweepRow {
  readonly id: string;
  readonly sourceId: string;
  readonly url: string;
  readonly number: string;
}

/** Выборка меньше этой о доле закрытых у узла ничего не говорит. */
const NODE_SAMPLE = 30;

export function inTransaction(database: DatabaseSync, write: () => void): void {
  database.exec('BEGIN IMMEDIATE');
  try {
    write();
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

const numbered = (list: string, rows: readonly { id: string; url: string | null }[]): SweepRow[] =>
  rows.map((row) => ({
    id: row.id,
    url: row.url ?? '',
    sourceId: list,
    number: row.id.slice(list.length + 1),
  }));

export interface Cursor {
  readonly mode: AskingMode;
  readonly group: Group;
  readonly list: string;
}

const cursorKey = ({ mode, group }: Cursor): string => `${mode}:${group}`;

/** Следующие живые записи списка за курсором: `stale` — не виденные с `seenBeforeMs`. */
export function nextRows(
  database: DatabaseSync,
  cursor: Cursor,
  seenBeforeMs: number,
  limit: number,
): SweepRow[] {
  const at = database
    .prepare('SELECT after_id AS after FROM vacancy_sweep_cursor WHERE mode = ? AND source_id = ?')
    .get(cursorKey(cursor), cursor.list) as { after: string } | undefined;
  const rows = database
    .prepare(
      `SELECT id, url FROM vacancy_pool_index
        WHERE source_id = ? AND expired = 0 AND id > ?
          AND (observed_ms < ?) = ? ORDER BY id LIMIT ?`,
    )
    .all(cursor.list, at?.after ?? '', seenBeforeMs, cursor.group === 'stale' ? 1 : 0, limit) as {
    id: string;
    url: string | null;
  }[];
  return numbered(cursor.list, rows);
}

/** Записи списка, которые в прошлый раз спросить не удалось. */
export function unclearRows(
  database: DatabaseSync,
  mode: AskingMode,
  list: string,
  beforeMs: number,
  limit: number,
): SweepRow[] {
  const rows = database
    .prepare(
      `SELECT i.id, i.url FROM vacancy_sweep_verdict v
         JOIN vacancy_pool_index i ON i.id = v.source_id || ':' || v.number
        WHERE v.mode = ? AND v.source_id = ? AND v.verdict = 'unclear' AND v.checked_ms < ?
          AND i.expired = 0 LIMIT ?`,
    )
    .all(mode, list, beforeMs, limit) as { id: string; url: string | null }[];
  return numbered(list, rows);
}

export function unclearLists(database: DatabaseSync, mode: AskingMode, beforeMs: number): string[] {
  return (
    database
      .prepare(
        `SELECT DISTINCT source_id AS id FROM vacancy_sweep_verdict
          WHERE mode = ? AND verdict = 'unclear' AND checked_ms < ?`,
      )
      .all(mode, beforeMs) as { id: string }[]
  ).map((row) => row.id);
}

/** Те же номера под другими досками узла. */
export function siblingRows(
  database: DatabaseSync,
  list: string,
  numbers: readonly string[],
): SweepRow[] {
  const boards = otherBoardsOf(database, list, oracleNodeOf(list)!);
  if (boards.length === 0) return [];
  return database
    .prepare(
      `SELECT i.id, i.source_id AS sourceId, coalesce(i.url, '') AS url, n.value AS number
         FROM json_each(?) n CROSS JOIN json_each(?) b
         CROSS JOIN vacancy_pool_index i ON i.id = b.value || ':' || n.value
        WHERE i.expired = 0`,
    )
    .all(JSON.stringify(numbers), JSON.stringify(boards)) as unknown as SweepRow[];
}

export function doneLists(
  database: DatabaseSync,
  mode: AskingMode,
  group: Group,
): ReadonlySet<string> {
  const rows = database
    .prepare('SELECT source_id AS id FROM vacancy_sweep_cursor WHERE mode = ? AND done = 1')
    .all(`${mode}:${group}`) as { id: string }[];
  return new Set(rows.map((row) => row.id));
}

export function saveCursor(
  database: DatabaseSync,
  cursor: Cursor,
  after: string,
  done: boolean,
): void {
  database
    .prepare('INSERT OR REPLACE INTO vacancy_sweep_cursor VALUES (?, ?, ?, ?)')
    .run(cursorKey(cursor), cursor.list, after, done ? 1 : 0);
}

export interface Judgement {
  readonly mode: AskingMode;
  readonly node: string;
  readonly list: string;
  readonly verdicts: ReadonlyMap<string, Verdict>;
  readonly rows: readonly SweepRow[];
  /** Разделы, ответившие «нет», по номеру. */
  readonly sections: ReadonlyMap<string, readonly string[]>;
  readonly atMs: number;
}

/** Пишет «закрыта» и «неясно», открытые только считает в доле узла. */
export function saveJudgement(database: DatabaseSync, judgement: Judgement): void {
  const { mode, node, list, verdicts, rows, sections, atMs } = judgement;
  const forget = database.prepare(
    'DELETE FROM vacancy_sweep_verdict WHERE mode = ? AND node = ? AND number = ?',
  );
  const keep = database.prepare(
    'INSERT OR REPLACE INTO vacancy_sweep_verdict VALUES (?, ?, ?, ?, ?, ?)',
  );
  const queue = database.prepare(
    `INSERT OR IGNORE INTO vacancy_sweep_removed
       (vacancy_id, source_id, node, url, number, sections, judged_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const answered = [...verdicts.values()].filter((verdict) => verdict !== 'unclear');
  inTransaction(database, () => {
    for (const [number, verdict] of verdicts) {
      if (verdict === 'unclear' || (verdict === 'closed' && mode === 'count')) {
        keep.run(mode, node, number, list, verdict, atMs);
      } else forget.run(mode, node, number);
    }
    if (mode === 'on') {
      for (const row of rows) {
        if (verdicts.get(row.number) !== 'closed') continue;
        const asked = (sections.get(row.number) ?? []).join(', ');
        queue.run(row.id, row.sourceId, node, row.url, row.number, asked, atMs);
      }
    }
    database
      .prepare(
        `INSERT INTO vacancy_sweep_node VALUES (?, ?, ?, ?)
           ON CONFLICT (mode, node) DO UPDATE SET
             judged = judged + excluded.judged, closed = closed + excluded.closed`,
      )
      .run(mode, node, answered.length, answered.filter((v) => v === 'closed').length);
  });
}

export interface NodeShare {
  readonly node: string;
  readonly judged: number;
  readonly closed: number;
}

/** Узлы, где закрытых больше порога: ожидается 23–32 %, выше — похоже на сбой узла. */
export function haltedNodes(
  database: DatabaseSync,
  mode: AskingMode,
  sharePercent: number,
): NodeShare[] {
  return database
    .prepare(
      `SELECT node, judged, closed FROM vacancy_sweep_node
        WHERE mode = ? AND judged >= ? AND closed * 100 > judged * ?`,
    )
    .all(mode, NODE_SAMPLE, sharePercent) as unknown as NodeShare[];
}

export interface QueuedRow {
  readonly id: string;
  readonly sourceId: string;
  readonly url: string;
  readonly node: string;
  readonly number: string;
  readonly sections: string;
  readonly portion: number;
  readonly removedMs: number;
}

const COLUMNS = `vacancy_id AS id, source_id AS sourceId, url, node, number, sections, portion,
  abs(removed_ms) AS removedMs`;

export interface Counts {
  /** Разные номера и записи, снятые за всё время (вместе с возвращёнными). */
  readonly numbers: number;
  readonly rows: number;
  /** Разные номера, которые сейчас возвращены. */
  readonly returned: number;
  /** Разные номера в очереди на снятие. */
  readonly queued: number;
}

export function removalCounts(database: DatabaseSync): Counts {
  return database
    .prepare(
      `SELECT count(DISTINCT CASE WHEN removed_ms <> 0 THEN node || ':' || number END) AS numbers,
              count(*) FILTER (WHERE removed_ms <> 0) AS rows,
              count(DISTINCT CASE WHEN removed_ms < 0 THEN node || ':' || number END) AS returned,
              count(DISTINCT CASE WHEN removed_ms = 0 THEN node || ':' || number END) AS queued
         FROM vacancy_sweep_removed`,
    )
    .get() as unknown as Counts;
}

/**
 * Записи берутся номерами целиком: не больше `numbers` номеров и примерно `rows` записей, чтобы
 * вакансия не осталась видна по второй своей строке.
 */
export function wholeNumbers(
  candidates: readonly QueuedRow[],
  numbers: number,
  rows: number,
): QueuedRow[] {
  const groups = new Map<string, QueuedRow[]>();
  for (const row of candidates) {
    const key = `${row.node}:${row.number}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const taken: QueuedRow[] = [];
  let count = 0;
  for (const group of groups.values()) {
    if (count >= numbers || (taken.length > 0 && taken.length + group.length > rows)) break;
    taken.push(...group);
    count += 1;
  }
  return taken;
}

const CANDIDATES = 600;

/** Ответ старше срока не годится: такие выбрасываются, их списки обходятся заново. */
export function dropStaleQueue(database: DatabaseSync, beforeMs: number): void {
  const lists = database
    .prepare(
      `SELECT DISTINCT source_id AS id FROM vacancy_sweep_removed
        WHERE removed_ms = 0 AND judged_ms < ?`,
    )
    .all(beforeMs) as { id: string }[];
  if (lists.length === 0) return;
  inTransaction(database, () => {
    for (const { id } of lists) {
      for (const group of ['stale', 'rest'] as const) {
        saveCursor(database, { mode: 'on', group, list: id }, '', false);
      }
    }
    database
      .prepare('DELETE FROM vacancy_sweep_removed WHERE removed_ms = 0 AND judged_ms < ?')
      .run(beforeMs);
  });
}

export function queuedRows(database: DatabaseSync, halted: readonly string[]): QueuedRow[] {
  return database
    .prepare(
      `SELECT ${COLUMNS} FROM vacancy_sweep_removed
        WHERE removed_ms = 0 AND node NOT IN (SELECT value FROM json_each(?))
        ORDER BY judged_ms, node, number LIMIT ${CANDIDATES}`,
    )
    .all(JSON.stringify(halted)) as unknown as QueuedRow[];
}

export function undetachedRows(database: DatabaseSync, limit: number): QueuedRow[] {
  return database
    .prepare(
      `SELECT ${COLUMNS} FROM vacancy_sweep_removed
        WHERE removed_ms > 0 AND detached = 0 LIMIT ?`,
    )
    .all(limit) as unknown as QueuedRow[];
}

/** Снятые и ещё не возвращённые; `lastPortion` — только последняя порция. */
export function removedRows(database: DatabaseSync, lastPortion: boolean): QueuedRow[] {
  return database
    .prepare(
      `SELECT ${COLUMNS} FROM vacancy_sweep_removed
        WHERE removed_ms > 0 AND (? = 0 OR portion = (SELECT max(portion) FROM vacancy_sweep_removed))
        ORDER BY node, number LIMIT ${CANDIDATES}`,
    )
    .all(lastPortion ? 1 : 0) as unknown as QueuedRow[];
}

export function returnedRows(database: DatabaseSync): QueuedRow[] {
  return database
    .prepare(
      `SELECT ${COLUMNS} FROM vacancy_sweep_removed
        WHERE removed_ms < 0 ORDER BY node, number LIMIT ${CANDIDATES}`,
    )
    .all() as unknown as QueuedRow[];
}

export function markRemoved(
  database: DatabaseSync,
  rows: readonly QueuedRow[],
  atMs: number,
  portion?: number,
): void {
  const mark = database.prepare(
    `UPDATE vacancy_sweep_removed SET removed_ms = ?, portion = ?, detached = 0
      WHERE vacancy_id = ?`,
  );
  inTransaction(database, () => {
    for (const row of rows) mark.run(atMs, portion ?? row.portion, row.id);
  });
}

/** Отметка остаётся: возвращённая сама второй раз в очередь не встаёт. */
export function markReturned(database: DatabaseSync, rows: readonly QueuedRow[]): void {
  const mark = database.prepare(
    'UPDATE vacancy_sweep_removed SET removed_ms = -removed_ms WHERE vacancy_id = ?',
  );
  inTransaction(database, () => {
    for (const row of rows) mark.run(row.id);
  });
}

export function markDetached(database: DatabaseSync, rows: readonly QueuedRow[]): void {
  const mark = database.prepare(
    'UPDATE vacancy_sweep_removed SET detached = 1 WHERE vacancy_id = ?',
  );
  inTransaction(database, () => {
    for (const row of rows) mark.run(row.id);
  });
}
