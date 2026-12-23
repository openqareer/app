/**
 * B702/B770: узкая таблица всего, по чему подбор отсеивает вакансию.
 *
 * Прод 08.12: фильтр по городам кандидата проверял каждую вакансию функции (`ops` — 157 тыс.) по
 * строкам `vacancy_pool_index` (5,9 ГБ) и `vacancy_cluster_input` (4,4 ГБ): 28,7 с с холодным кэшем
 * и 12,7 с повторно против 0,19 с без городов. Те же поля здесь занимают сотни мегабайт и
 * помещаются в кэш страниц.
 *
 * Индекс по этим двум таблицам держал бы замок записи минутами, поэтому таблица создаётся пустой,
 * новые записи ведут триггеры, а старые обслуживание переносит порциями. До конца переноса подбор
 * идёт прежним запросом.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { matchField, matchSource } from './matchRowTable';

export const MATCH_FACTS_TABLE = 'vacancy_match_facts';
const STATE_TABLE = 'vacancy_match_facts_state';

const COLUMNS =
  'id, published_ms, is_active, is_remote, expired, has_input, location, remote_scope';

/** Поле проекции; испорченный JSON не должен ронять запись пула из триггера. */
const field = (projection: string, name: string): string =>
  `CASE WHEN json_valid(${projection}) THEN CAST(${matchField(projection, name)} AS TEXT) END`;

/** Проекция лежит в одной из двух таблиц (`matchRowTable`); читается один раз на строку. */
const rowsFrom = (where: string): string =>
  `SELECT f.id, f.published_ms, f.is_active, f.is_remote, f.expired, f.projection IS NOT NULL,
     ${field('f.projection', 'location')}, ${field('f.projection', 'remoteScope')}
   FROM (SELECT i.id, i.published_ms, i.is_active, i.is_remote, i.expired,
           ${matchSource('i.id')} AS projection
         FROM vacancy_pool_index i WHERE ${where} LIMIT -1) f`;

/** DELETE + INSERT: `OR REPLACE` внутри триггера уступил бы правилу внешнего запроса. */
const COPY_NEW_ROW = `DELETE FROM ${MATCH_FACTS_TABLE} WHERE id = NEW.id;
  INSERT INTO ${MATCH_FACTS_TABLE} (${COLUMNS}) ${rowsFrom('i.id = NEW.id')};`;

/** B878: смена даты или живости не трогает место и область. Недостающая строка заводится. */
const CHANGE_ROW = `UPDATE ${MATCH_FACTS_TABLE} SET published_ms = NEW.published_ms,
    is_active = NEW.is_active, is_remote = NEW.is_remote, expired = NEW.expired
   WHERE id = NEW.id;
  INSERT INTO ${MATCH_FACTS_TABLE} (${COLUMNS})
  ${rowsFrom('i.id = NEW.id')}
  WHERE NOT EXISTS (SELECT 1 FROM ${MATCH_FACTS_TABLE} WHERE id = NEW.id);`;

const SET_PROJECTION = `UPDATE ${MATCH_FACTS_TABLE} SET has_input = 1,
     location = ${field('NEW.cluster_json', 'location')},
     remote_scope = ${field('NEW.cluster_json', 'remoteScope')}
   WHERE id = NEW.id;`;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS ${MATCH_FACTS_TABLE} (
  id TEXT PRIMARY KEY,
  published_ms INTEGER,
  is_active INTEGER NOT NULL,
  is_remote INTEGER,
  expired INTEGER NOT NULL,
  has_input INTEGER NOT NULL,
  location TEXT,
  remote_scope TEXT
) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS ${STATE_TABLE} (
  one INTEGER PRIMARY KEY CHECK (one = 1),
  last_rowid INTEGER NOT NULL,
  completed INTEGER NOT NULL
) STRICT;
INSERT OR IGNORE INTO ${STATE_TABLE} (one, last_rowid, completed) VALUES (1, 0, 0);
DROP TRIGGER IF EXISTS vacancy_match_facts_index_update;
DROP TRIGGER IF EXISTS vacancy_match_facts_input_delete;
`;

/**
 * Записи прежней таблицы делает только прошлый выпуск; её строки, уходящие при переносе, места не
 * меняют, поэтому триггера на удаление нет.
 */
const TRIGGERS: Readonly<Record<string, string>> = {
  vacancy_match_facts_index_insert: `AFTER INSERT ON vacancy_pool_index BEGIN ${COPY_NEW_ROW} END`,
  vacancy_match_facts_index_change: `AFTER UPDATE OF published_ms, is_active, is_remote, expired
ON vacancy_pool_index
WHEN OLD.published_ms IS NOT NEW.published_ms OR OLD.is_active IS NOT NEW.is_active
  OR OLD.is_remote IS NOT NEW.is_remote OR OLD.expired IS NOT NEW.expired
BEGIN ${CHANGE_ROW} END`,
  vacancy_match_facts_index_delete: `AFTER DELETE ON vacancy_pool_index
BEGIN DELETE FROM ${MATCH_FACTS_TABLE} WHERE id = OLD.id; END`,
  vacancy_match_facts_input_insert: `AFTER INSERT ON vacancy_cluster_input
BEGIN ${SET_PROJECTION} END`,
  vacancy_match_facts_input_update: `AFTER UPDATE OF cluster_json ON vacancy_cluster_input
WHEN OLD.cluster_json IS NOT NEW.cluster_json
BEGIN ${SET_PROJECTION} END`,
};

/** Триггер прошлого выпуска с тем же именем заменяется; совпавший не трогается. */
function ensureTrigger(database: DatabaseSync, name: string, body: string): void {
  const wanted = `CREATE TRIGGER ${name} ${body}`;
  const known = database
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name = ?")
    .get(name) as { sql: string } | undefined;
  if (known?.sql === wanted) return;
  database.exec(`DROP TRIGGER IF EXISTS ${name}; ${wanted}`);
}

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
export function ensureMatchFacts(database: DatabaseSync): void {
  inTransaction(database, () => {
    database.exec(SCHEMA);
    for (const [name, body] of Object.entries(TRIGGERS)) ensureTrigger(database, name, body);
  });
}

/** Место и область из записываемой проекции: в `vacancy_match_row` триггеров на них нет. */
export function matchFactsWriter(
  database: DatabaseSync,
): (id: string, projection: Pick<UnifiedVacancy, 'location' | 'remoteScope'>) => void {
  // Таблицу заводит обслуживание; до него писать некуда, её заполнит перенос фактов.
  if (!hasTable(database, MATCH_FACTS_TABLE)) return () => undefined;
  const update = database.prepare(
    `UPDATE ${MATCH_FACTS_TABLE} SET has_input = 1, location = ?2, remote_scope = ?3
      WHERE id = ?1 AND (has_input = 0 OR location IS NOT ?2 OR remote_scope IS NOT ?3)`,
  );
  return (id, { location, remoteScope }) => {
    update.run(id, location ?? null, remoteScope ?? null);
  };
}

function hasTable(database: DatabaseSync, name: string): boolean {
  return (
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !==
    undefined
  );
}

export function isMatchFactsReady(database: DatabaseSync): boolean {
  if (!hasTable(database, STATE_TABLE)) return false;
  const state = database.prepare(`SELECT completed FROM ${STATE_TABLE} WHERE one = 1`).get() as
    { completed: number } | undefined;
  return state?.completed === 1;
}

/** Следующие `limit` записей пула по порядку rowid; своя короткая транзакция. */
export function backfillMatchFactsBatch(
  database: DatabaseSync,
  limit: number,
): { readonly completed: boolean } {
  return inTransaction(database, () => {
    const state = database
      .prepare(`SELECT last_rowid, completed FROM ${STATE_TABLE} WHERE one = 1`)
      .get() as { last_rowid: number; completed: number };
    if (state.completed === 1) return { completed: true };
    const { upto } = database
      .prepare(
        `SELECT max(rowid) AS upto FROM
         (SELECT rowid FROM vacancy_pool_index WHERE rowid > ? ORDER BY rowid LIMIT ?)`,
      )
      .get(state.last_rowid, limit) as { upto: number | null };
    if (upto === null) {
      database.prepare(`UPDATE ${STATE_TABLE} SET completed = 1 WHERE one = 1`).run();
      return { completed: true };
    }
    database
      .prepare(
        `INSERT OR IGNORE INTO ${MATCH_FACTS_TABLE} (${COLUMNS})
         ${rowsFrom('i.rowid > ? AND i.rowid <= ?')}`,
      )
      .run(state.last_rowid, upto);
    database.prepare(`UPDATE ${STATE_TABLE} SET last_rowid = ? WHERE one = 1`).run(upto);
    return { completed: false };
  });
}
