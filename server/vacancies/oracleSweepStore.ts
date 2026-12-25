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
  detached INTEGER NOT NULL DEFAULT 0,
  applied INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS vacancy_sweep_removed_due
  ON vacancy_sweep_removed(removed_ms);
CREATE INDEX IF NOT EXISTS vacancy_sweep_removed_attached
  ON vacancy_sweep_removed(vacancy_id) WHERE removed_ms > 0 AND detached = 0;
CREATE INDEX IF NOT EXISTS vacancy_sweep_removed_portion
  ON vacancy_sweep_removed(portion, removed_ms);
CREATE TABLE IF NOT EXISTS vacancy_sweep_state (
  name TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;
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
  readonly judgedMs: number;
  readonly removedMs: number;
  /** Снятие в пуле дошло до конца: открытая после этого — кем-то возвращена. */
  readonly applied: number;
}

const COLUMNS = `vacancy_id AS id, source_id AS sourceId, url, node, number, sections, portion,
  judged_ms AS judgedMs, abs(removed_ms) AS removedMs, applied`;

export interface Counts {
  /** Разные номера и записи, снятые за всё время (вместе с возвращёнными). */
  readonly numbers: number;
  readonly rows: number;
  /** Разные номера, которые сейчас возвращены. */
  readonly returned: number;
  /** Разные номера в очереди на снятие, без остановленных узлов. */
  readonly queued: number;
}

/** Видели после ответа карточки. */
export function seenSince(database: DatabaseSync, row: QueuedRow): boolean {
  const seen = database.prepare(
    'SELECT 1 FROM vacancy_pool_index WHERE id = ? AND observed_ms > ?',
  );
  return seen.get(row.id, row.judgedMs) !== undefined;
}

export function markApplied(database: DatabaseSync, rows: readonly QueuedRow[]): void {
  const mark = database.prepare(
    'UPDATE vacancy_sweep_removed SET applied = 1 WHERE vacancy_id = ?',
  );
  inTransaction(database, () => {
    for (const row of rows) mark.run(row.id);
  });
}

/**
 * Снятое и возвращённое — счётчики в базе, пишутся вместе с отметками: подсчёт по таблице на полном
 * проходе (120 тыс. строк) занимал 170 мс за вызов. Очередь маленькая и считается по индексу.
 */
export function removalCounts(database: DatabaseSync, halted: readonly string[]): Counts {
  const { queued } = database
    .prepare(
      `SELECT count(*) AS queued FROM
         (SELECT DISTINCT node, number FROM vacancy_sweep_removed
           WHERE removed_ms = 0 AND node NOT IN (SELECT value FROM json_each(?)))`,
    )
    .get(JSON.stringify(halted)) as { queued: number };
  const counter = (name: string) => Number(readState(database, name) ?? 0);
  return {
    numbers: counter('numbers'),
    rows: counter('rows'),
    returned: counter('returned'),
    queued,
  };
}

const distinctNumbers = (rows: readonly QueuedRow[]): number =>
  new Set(rows.map((row) => `${row.node}:${row.number}`)).size;

function add(database: DatabaseSync, name: string, delta: number): void {
  if (delta !== 0) {
    writeState(database, name, String(Number(readState(database, name) ?? 0) + delta));
  }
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

/**
 * Номера уходят из очереди и спрашиваются заново: их списки обходятся с начала. Возвращает их ключи
 * `узел:номер`, чтобы обход забыл, что уже спрашивал.
 */
export function requeue(database: DatabaseSync, rows: readonly QueuedRow[]): string[] {
  const drop = database.prepare(
    'DELETE FROM vacancy_sweep_removed WHERE node = ? AND number = ? AND removed_ms = 0',
  );
  inTransaction(database, () => {
    for (const list of new Set(rows.map((row) => row.sourceId))) {
      for (const group of ['stale', 'rest'] as const) {
        saveCursor(database, { mode: 'on', group, list }, '', false);
      }
    }
    for (const row of rows) drop.run(row.node, row.number);
  });
  return rows.map((row) => `${row.node}:${row.number}`);
}

/** Ответы старше срока: по ним не снимают. */
export function staleQueue(database: DatabaseSync, beforeMs: number): QueuedRow[] {
  return database
    .prepare(
      `SELECT ${COLUMNS} FROM vacancy_sweep_removed
        WHERE removed_ms = 0 AND judged_ms < ? LIMIT ${CANDIDATES}`,
    )
    .all(beforeMs) as unknown as QueuedRow[];
}

/** Номер из очереди, который сейчас снимать нельзя. */
export type Blocked = 'seen' | 'bare';

/**
 * Свежая проверка перед снятием. `seen` — после ответа карточки запись видели или появилась новая
 * живая; `bare` — записи нет в `vacancy_pool`, вернуть её будет нечем. `closed` — строки, которые
 * успел закрыть кто-то другой: они не наши.
 */
export function freshCheck(
  database: DatabaseSync,
  rows: readonly QueuedRow[],
): { rows: QueuedRow[]; blocked: Map<Blocked, QueuedRow[]>; closed: QueuedRow[] } {
  const groups = new Map<string, QueuedRow[]>();
  for (const row of rows) {
    const key = `${row.node}:${row.number}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const boards = new Map<string, readonly string[]>();
  const live = database.prepare(
    `SELECT i.id, i.observed_ms AS observedMs,
            EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = i.id) AS recorded
       FROM json_each(?) w CROSS JOIN vacancy_pool_index i ON i.id = w.value
      WHERE i.expired = 0`,
  );
  const result = {
    rows: [] as QueuedRow[],
    blocked: new Map<Blocked, QueuedRow[]>(),
    closed: [] as QueuedRow[],
  };
  for (const group of groups.values()) {
    const first = group[0]!;
    const others =
      boards.get(first.sourceId) ?? otherBoardsOf(database, first.sourceId, first.node);
    boards.set(first.sourceId, others);
    const ids = [first.sourceId, ...others].map((board) => `${board}:${first.number}`);
    const alive = live.all(JSON.stringify(ids)) as {
      id: string;
      observedMs: number;
      recorded: number;
    }[];
    const known = new Set(group.map((row) => row.id));
    const aliveIds = new Set(alive.map((row) => row.id));
    const reason: Blocked | undefined = alive.some(
      (row) => row.observedMs > first.judgedMs || !known.has(row.id),
    )
      ? 'seen'
      : alive.some((row) => !row.recorded)
        ? 'bare'
        : undefined;
    if (reason) result.blocked.set(reason, [...(result.blocked.get(reason) ?? []), ...group]);
    else {
      result.rows.push(...group.filter((row) => aliveIds.has(row.id)));
      result.closed.push(...group.filter((row) => !aliveIds.has(row.id)));
    }
  }
  return result;
}

export function dropQueued(database: DatabaseSync, rows: readonly QueuedRow[]): void {
  const drop = database.prepare(
    'DELETE FROM vacancy_sweep_removed WHERE vacancy_id = ? AND removed_ms = 0',
  );
  inTransaction(database, () => {
    for (const row of rows) drop.run(row.id);
  });
}

export function hasRecord(database: DatabaseSync, id: string): boolean {
  return database.prepare('SELECT 1 FROM vacancy_pool WHERE id = ?').get(id) !== undefined;
}

export interface Portion {
  readonly portion: number;
  readonly numbers: number;
  readonly rows: number;
  readonly atMs: number;
}

export function lastPortion(database: DatabaseSync): number {
  const row = database
    .prepare('SELECT max(portion) AS portion FROM vacancy_sweep_removed')
    .get() as { portion: number | null };
  return row.portion ?? 0;
}

/** Считается по строкам порции: вызывать только для порций по 50. */
export function portionOf(database: DatabaseSync, portion: number): Portion | undefined {
  return database
    .prepare(
      `SELECT portion, count(DISTINCT node || ':' || number) AS numbers, count(*) AS rows,
              max(abs(removed_ms)) AS atMs
         FROM vacancy_sweep_removed
        WHERE portion = ? AND removed_ms <> 0 GROUP BY portion`,
    )
    .get(portion) as Portion | undefined;
}

export function portionRows(database: DatabaseSync, portion: number): QueuedRow[] {
  return database
    .prepare(
      `SELECT ${COLUMNS} FROM vacancy_sweep_removed
        WHERE portion = ? AND removed_ms > 0 ORDER BY node, number LIMIT ${CANDIDATES}`,
    )
    .all(portion) as unknown as QueuedRow[];
}

export function readState(database: DatabaseSync, name: string): string | undefined {
  const row = database.prepare('SELECT value FROM vacancy_sweep_state WHERE name = ?').get(name) as
    { value: string } | undefined;
  return row?.value;
}

export function writeState(database: DatabaseSync, name: string, value?: string): void {
  if (value === undefined) {
    database.prepare('DELETE FROM vacancy_sweep_state WHERE name = ?').run(name);
  } else {
    database.prepare('INSERT OR REPLACE INTO vacancy_sweep_state VALUES (?, ?)').run(name, value);
  }
}

export interface Sample {
  readonly judged: number;
  readonly closed: number;
  readonly nodes: number;
}

/** Итог счёта перед снятием. */
export function countSample(database: DatabaseSync): Sample {
  return database
    .prepare(
      `SELECT coalesce(sum(judged), 0) AS judged, coalesce(sum(closed), 0) AS closed,
              count(*) AS nodes FROM vacancy_sweep_node WHERE mode = 'count'`,
    )
    .get() as unknown as Sample;
}

export function countedNodes(database: DatabaseSync): string[] {
  return (
    database.prepare("SELECT node FROM vacancy_sweep_node WHERE mode = 'count'").all() as {
      node: string;
    }[]
  ).map((row) => row.node);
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
    `UPDATE vacancy_sweep_removed SET removed_ms = ?, portion = ?, detached = 0, applied = 0
      WHERE vacancy_id = ?`,
  );
  // Из очереди — новое снятие; с отметкой о времени — снова снятое после возврата.
  const fresh = rows.filter((row) => row.removedMs === 0);
  const again = rows.filter((row) => row.removedMs !== 0);
  inTransaction(database, () => {
    for (const row of rows) mark.run(atMs, portion ?? row.portion, row.id);
    add(database, 'numbers', distinctNumbers(fresh));
    add(database, 'rows', fresh.length);
    add(database, 'returned', -distinctNumbers(again));
  });
}

/** Отметка остаётся: возвращённая сама второй раз в очередь не встаёт. */
export function markReturned(database: DatabaseSync, rows: readonly QueuedRow[]): void {
  const mark = database.prepare(
    'UPDATE vacancy_sweep_removed SET removed_ms = -removed_ms WHERE vacancy_id = ?',
  );
  inTransaction(database, () => {
    for (const row of rows) mark.run(row.id);
    add(database, 'returned', distinctNumbers(rows));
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
