/**
 * B840: живые записи пула по источникам — счётчики на триггерах вместо скана `vacancy_pool_index`.
 *
 * Прод 10.12: подсчёт лендинга читал всю таблицу (5,4 млн rowid, строка ≈1,6 КБ с `search_text`, ≈5 ГБ)
 * каждые 30 минут при 7,9 ГБ ОЗУ и вытеснял горячий кеш. Триггеры ведут счётчик на каждой записи
 * индекса (вставка, смена источника / активности / признака удалёнки / «снята», удаление), так что
 * путей записи знать не нужно: правится любой запрос любого процесса.
 *
 * Заполнение — порциями по rowid, как у `vacancy_match_facts`: курсор в состоянии, а триггер считает
 * только строки с rowid не выше курсора; остальные досчитает заполнение, когда дойдёт до них.
 * Порция читает и двигает курсор в одной транзакции записи, поэтому снимка читателя на минуты нет.
 */
import type { DatabaseSync } from 'node:sqlite';
import { readInWindows, type WindowedReadOptions } from '../data/windowedRead';

export const POOL_COUNTS_TABLE = 'pool_source_counts';
const STATE_TABLE = 'pool_source_counts_state';
/** После завершения заполнения курсор стоит выше любого rowid: триггеры считают все строки. */
const CURSOR_DONE = Number.MAX_SAFE_INTEGER;

export interface PoolCounts {
  readonly active: number;
  readonly remote: number;
  readonly bySource: ReadonlyMap<string, number>;
}

const counted = (row: 'NEW' | 'OLD'): string =>
  `${row}.is_active = 1 AND ${row}.expired = 0 AND ${row}.rowid <= (SELECT cursor FROM ${STATE_TABLE})`;

const bump = (row: 'NEW' | 'OLD', delta: 1 | -1): string =>
  `INSERT INTO ${POOL_COUNTS_TABLE} (source_id, remote, active)
   SELECT ${row}.source_id, coalesce(${row}.is_remote = 1, 0), ${delta} WHERE ${counted(row)}
   ON CONFLICT(source_id, remote) DO UPDATE SET active = active + excluded.active;`;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS ${POOL_COUNTS_TABLE} (
  source_id TEXT NOT NULL,
  remote INTEGER NOT NULL,
  active INTEGER NOT NULL,
  PRIMARY KEY (source_id, remote)
) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS ${STATE_TABLE} (
  one INTEGER PRIMARY KEY CHECK (one = 1),
  cursor INTEGER NOT NULL,
  completed INTEGER NOT NULL
) STRICT;
INSERT OR IGNORE INTO ${STATE_TABLE} (one, cursor, completed) VALUES (1, 0, 0);
CREATE TRIGGER IF NOT EXISTS pool_counts_index_insert
AFTER INSERT ON vacancy_pool_index BEGIN ${bump('NEW', 1)} END;
CREATE TRIGGER IF NOT EXISTS pool_counts_index_update
AFTER UPDATE OF source_id, is_active, is_remote, expired ON vacancy_pool_index
WHEN OLD.source_id IS NOT NEW.source_id OR OLD.is_active IS NOT NEW.is_active
  OR OLD.is_remote IS NOT NEW.is_remote OR OLD.expired IS NOT NEW.expired
BEGIN ${bump('OLD', -1)} ${bump('NEW', 1)} END;
CREATE TRIGGER IF NOT EXISTS pool_counts_index_delete
AFTER DELETE ON vacancy_pool_index BEGIN ${bump('OLD', -1)} END;
`;

function inTransaction<T>(database: DatabaseSync, write: () => T): T {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = write();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Пустые таблицы и триггеры: мгновенно на пуле любого размера. */
export function ensurePoolCounts(database: DatabaseSync): void {
  inTransaction(database, () => database.exec(SCHEMA));
}

export function isPoolCountsReady(database: DatabaseSync): boolean {
  const known = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(STATE_TABLE);
  if (!known) return false;
  const state = database.prepare(`SELECT completed FROM ${STATE_TABLE} WHERE one = 1`).get() as
    { completed: number } | undefined;
  return state?.completed === 1;
}

/** Следующие `limit` строк индекса по rowid; чтение, подсчёт и сдвиг курсора — одна транзакция. */
export function seedPoolCountsBatch(
  database: DatabaseSync,
  limit: number,
): { readonly completed: boolean } {
  return inTransaction(database, () => {
    const state = database
      .prepare(`SELECT cursor, completed FROM ${STATE_TABLE} WHERE one = 1`)
      .get() as { cursor: number; completed: number };
    if (state.completed === 1) return { completed: true };
    const { upto } = database
      .prepare(
        `SELECT max(rowid) AS upto FROM
         (SELECT rowid FROM vacancy_pool_index WHERE rowid > ? ORDER BY rowid LIMIT ?)`,
      )
      .get(state.cursor, limit) as { upto: number | null };
    if (upto === null) {
      database
        .prepare(`UPDATE ${STATE_TABLE} SET cursor = ?, completed = 1 WHERE one = 1`)
        .run(CURSOR_DONE);
      return { completed: true };
    }
    database
      .prepare(
        `INSERT INTO ${POOL_COUNTS_TABLE} (source_id, remote, active)
         SELECT source_id, coalesce(is_remote = 1, 0), count(*) FROM vacancy_pool_index
          WHERE rowid > ? AND rowid <= ? AND is_active = 1 AND expired = 0
          GROUP BY source_id, coalesce(is_remote = 1, 0)
         ON CONFLICT(source_id, remote) DO UPDATE SET active = active + excluded.active`,
      )
      .run(state.cursor, upto);
    database.prepare(`UPDATE ${STATE_TABLE} SET cursor = ? WHERE one = 1`).run(upto);
    return { completed: false };
  });
}

/** Счётчики готового заполнения в форме подсчёта по скану. */
export function readPoolCountsTable(database: DatabaseSync): PoolCounts {
  const rows = database
    .prepare(
      `SELECT source_id, sum(active) AS n, sum(CASE WHEN remote = 1 THEN active ELSE 0 END) AS remote
         FROM ${POOL_COUNTS_TABLE} GROUP BY source_id HAVING sum(active) > 0`,
    )
    .all() as unknown as Array<{ source_id: string; n: number; remote: number }>;
  const bySource = new Map<string, number>();
  let active = 0;
  let remote = 0;
  for (const row of rows) {
    active += Number(row.n);
    remote += Number(row.remote);
    if (row.source_id) bySource.set(row.source_id, Number(row.n));
  }
  return { active, remote, bySource };
}

/** Прежний подсчёт: окнами rowid по всей таблице; остаётся эталоном для сверки. */
export function scanPoolCounts(
  database: DatabaseSync,
  options: WindowedReadOptions = {},
): PoolCounts {
  const bySource = new Map<string, number>();
  let active = 0;
  let remote = 0;
  readInWindows<{ source_id: string; n: number; remote: number | null }>(
    database,
    {
      table: 'vacancy_pool_index',
      sql: `SELECT source_id, count(*) AS n, sum(is_remote = 1) AS remote
              FROM vacancy_pool_index NOT INDEXED
             WHERE rowid > ? AND rowid <= ? AND is_active = 1 AND expired = 0
             GROUP BY source_id`,
    },
    (rows) => {
      for (const row of rows) {
        active += Number(row.n);
        remote += Number(row.remote ?? 0);
        if (row.source_id)
          bySource.set(row.source_id, (bySource.get(row.source_id) ?? 0) + Number(row.n));
      }
    },
    options,
  );
  return { active, remote, bySource };
}

/** Подсчёт читается из счётчиков, только когда флаг включён на хосте и заполнение завершено. */
export function readPoolCounts(
  database: DatabaseSync,
  options: WindowedReadOptions = {},
): PoolCounts {
  if (process.env.OPENQAREER_POOL_COUNTS_READ === '1' && isPoolCountsReady(database))
    return readPoolCountsTable(database);
  return scanPoolCounts(database, options);
}

export interface PoolCountsDrift {
  readonly ready: boolean;
  readonly scanActive: number;
  readonly tableActive: number;
  readonly activeDiff: number;
  readonly remoteDiff: number;
  readonly sourcesDiffering: number;
  readonly maxSourceDiff: number;
}

/** Сверка с полным пересчётом; запись во время скана даёт малый шум, нулевой дрейф — это 0 расхождений. */
export function reconcilePoolCounts(
  database: DatabaseSync,
  options: WindowedReadOptions = {},
): PoolCountsDrift {
  if (!isPoolCountsReady(database)) {
    return {
      ready: false,
      scanActive: 0,
      tableActive: 0,
      activeDiff: 0,
      remoteDiff: 0,
      sourcesDiffering: 0,
      maxSourceDiff: 0,
    };
  }
  const scan = scanPoolCounts(database, options);
  const table = readPoolCountsTable(database);
  let sourcesDiffering = 0;
  let maxSourceDiff = 0;
  for (const id of new Set([...scan.bySource.keys(), ...table.bySource.keys()])) {
    const diff = Math.abs((scan.bySource.get(id) ?? 0) - (table.bySource.get(id) ?? 0));
    if (diff > 0) sourcesDiffering += 1;
    maxSourceDiff = Math.max(maxSourceDiff, diff);
  }
  return {
    ready: true,
    scanActive: scan.active,
    tableActive: table.active,
    activeDiff: table.active - scan.active,
    remoteDiff: table.remote - scan.remote,
    sourcesDiffering,
    maxSourceDiff,
  };
}
