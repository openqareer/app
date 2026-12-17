/**
 * B879: города склейки, готовые к чтению. Обход участников на запросе на базе прода стоил
 * 9,5–10 с без кэша (склейки по сотне участников), поэтому города считает обслуживание:
 * `vacancy_city_places` — города каждой вакансии внутри склейки, `vacancy_city_members` — какой
 * из них принадлежит запись. Строки есть только у вакансий с двумя и более городами. Изменение состава и снятие
 * записи помечают склейку триггерами; старые склейки заполняются порциями по id.
 */
import type { DatabaseSync } from 'node:sqlite';
import { openingGroups, type OpeningGroup, type PlaceRecord } from './clusterPlaces';

/**
 * Ключей участника (их по два на запись) больше — склейку не разворачиваем. На проде 17.12
 * больше 400 записей у 0,07 % склеек, и это крупные сети с одной должностью в сотне городов
 * (Kroger, 3 093 записи); склейка на 62 774 записи — ложная.
 */
export const MAX_CLUSTER_KEYS = 10_000;

/** Поля записи, от которых зависят города склейки. */
const NAMING = (row: 'OLD' | 'NEW'): string =>
  `json_extract(${row}.payload, '$.location', '$.title', '$.company', '$.status')`;

/** Триггер: пометить склейки записи. Ищем по ключам участника: в `members` снятой записи нет. */
const markRecord = (name: string, when: string, row: 'OLD' | 'NEW'): string =>
  `CREATE TRIGGER IF NOT EXISTS ${name} ${when}
BEGIN INSERT INTO vacancy_city_dirty (cluster_id) SELECT k.cluster_id FROM vacancy_cluster_keys k
  WHERE k.kind = 'member' AND k.key = ${row}.id; END;`;

export const CITY_PLACES_SCHEMA = `
CREATE TABLE IF NOT EXISTS vacancy_city_places (
  cluster_id TEXT NOT NULL,
  opening INTEGER NOT NULL,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  places TEXT NOT NULL,
  PRIMARY KEY (cluster_id, opening)
) STRICT;
CREATE TABLE IF NOT EXISTS vacancy_city_members (
  record_id TEXT NOT NULL,
  cluster_id TEXT NOT NULL,
  opening INTEGER NOT NULL,
  PRIMARY KEY (record_id, cluster_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS vacancy_city_members_by_cluster ON vacancy_city_members(cluster_id);
CREATE TABLE IF NOT EXISTS vacancy_city_dirty (
  seq INTEGER PRIMARY KEY,
  cluster_id TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS vacancy_city_dirty_by_cluster ON vacancy_city_dirty(cluster_id);
CREATE TABLE IF NOT EXISTS vacancy_city_state (
  one INTEGER PRIMARY KEY CHECK (one = 1),
  last_id TEXT NOT NULL,
  completed INTEGER NOT NULL
) STRICT;
INSERT OR IGNORE INTO vacancy_city_state (one, last_id, completed) VALUES (1, '', 0);
CREATE TRIGGER IF NOT EXISTS vacancy_city_key_added
AFTER INSERT ON vacancy_cluster_keys WHEN NEW.kind = 'member'
BEGIN INSERT INTO vacancy_city_dirty (cluster_id) VALUES (NEW.cluster_id); END;
CREATE TRIGGER IF NOT EXISTS vacancy_city_key_removed
AFTER DELETE ON vacancy_cluster_keys WHEN OLD.kind = 'member'
BEGIN INSERT INTO vacancy_city_dirty (cluster_id) VALUES (OLD.cluster_id); END;
${markRecord('vacancy_city_record_state', 'AFTER UPDATE OF expired, is_active ON vacancy_pool_index WHEN OLD.expired IS NOT NEW.expired OR OLD.is_active IS NOT NEW.is_active', 'NEW')}
${markRecord('vacancy_city_record_added', 'AFTER INSERT ON vacancy_pool_index', 'NEW')}
${markRecord('vacancy_city_record_deleted', 'AFTER DELETE ON vacancy_pool_index', 'OLD')}
${markRecord(
  'vacancy_city_record_moved',
  `AFTER UPDATE OF payload ON vacancy_pool WHEN OLD.payload IS NOT NEW.payload
AND CASE WHEN json_valid(OLD.payload) AND json_valid(NEW.payload)
  THEN ${NAMING('OLD')} IS NOT ${NAMING('NEW')} ELSE 0 END`,
  'NEW',
)}
`;

/** Городов у одной склейки и запасных записей на город. */
const MAX_CITIES = 200;
const RECORDS_PER_CITY = 2;

interface Member {
  readonly id: string;
  readonly expired: number;
  readonly is_active: number;
}

function membersOf(database: DatabaseSync, clusterId: string): Member[] {
  const keys = database
    .prepare(
      `SELECT key FROM vacancy_cluster_keys WHERE cluster_id = ? AND kind = 'member'
       LIMIT ${MAX_CLUSTER_KEYS + 1}`,
    )
    .all(clusterId) as unknown as { key: string }[];
  if (keys.length < 2 || keys.length > MAX_CLUSTER_KEYS) return [];
  return database
    .prepare(
      `SELECT i.id, i.expired, i.is_active FROM json_each(?) k
       CROSS JOIN vacancy_pool_index i ON i.id = k.value`,
    )
    .all(JSON.stringify(keys.map((row) => row.key))) as unknown as Member[];
}

function groupsOf(database: DatabaseSync, members: readonly Member[]): OpeningGroup[] {
  const open = members.filter((row) => !row.expired && row.is_active).map((row) => row.id);
  if (open.length < 2) return [];
  const records = database
    .prepare(
      `SELECT p.id, json_extract(p.payload, '$.title') AS title,
         json_extract(p.payload, '$.company') AS company,
         json_extract(p.payload, '$.location') AS location
       FROM json_each(?) m CROSS JOIN vacancy_pool p ON p.id = m.value
       WHERE json_extract(p.payload, '$.status') = 'active' ORDER BY p.id`,
    )
    .all(JSON.stringify(open)) as unknown as PlaceRecord[];
  return openingGroups(records, MAX_CITIES, RECORDS_PER_CITY);
}

function writeCities(
  database: DatabaseSync,
  clusterId: string,
  groups: readonly OpeningGroup[],
): void {
  database.prepare('DELETE FROM vacancy_city_members WHERE cluster_id = ?').run(clusterId);
  database.prepare('DELETE FROM vacancy_city_places WHERE cluster_id = ?').run(clusterId);
  const places = database.prepare(
    `INSERT INTO vacancy_city_places (cluster_id, opening, title, company, places)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const members = database.prepare(
    `INSERT OR IGNORE INTO vacancy_city_members (record_id, cluster_id, opening)
     SELECT value, ?, ? FROM json_each(?)`,
  );
  groups.forEach((group, opening) => {
    places.run(clusterId, opening, group.title, group.company, JSON.stringify(group.records));
    members.run(clusterId, opening, JSON.stringify(group.ids));
  });
}

/**
 * Пересчитать одну склейку. Чтение идёт без блокировки записи (большая склейка читается
 * секунды); запись — короткой транзакцией и только там, где есть что менять.
 */
export function refreshClusterCities(database: DatabaseSync, clusterId: string): void {
  const members = membersOf(database, clusterId);
  const groups = members.length > 1 ? groupsOf(database, members) : [];
  const stored =
    groups.length > 0 ||
    database.prepare('SELECT 1 FROM vacancy_city_places WHERE cluster_id = ?').get(clusterId);
  if (stored) inTransaction(database, () => writeCities(database, clusterId, groups));
}

/** Один такт расчёта не дольше этого (плюс последняя склейка). */
const TICK_BUDGET_MS = 200;

/**
 * Склейки по очереди, пока не вышел бюджет. Сломанная (или занятая база) не останавливает
 * остальных: она помечается заново, а первая ошибка возвращается вызывающему для журнала.
 */
function withinBudget(
  database: DatabaseSync,
  ids: readonly string[],
): { readonly done: number; readonly failure?: unknown } {
  const startedAt = performance.now();
  let done = 0;
  let failure: unknown;
  while (done < ids.length && (done === 0 || performance.now() - startedAt < TICK_BUDGET_MS)) {
    try {
      refreshClusterCities(database, ids[done]!);
    } catch (error: unknown) {
      failure ??= error;
      database.prepare('INSERT INTO vacancy_city_dirty (cluster_id) VALUES (?)').run(ids[done]!);
    }
    done += 1;
  }
  return { done, failure };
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

/**
 * Помеченные склейки по порядку меток. Метка снимается после расчёта и только до той, что была
 * на его начале: перезапуск её не теряет, правка во время расчёта остаётся.
 */
export function refreshDirtyCities(database: DatabaseSync, limit: number): number {
  const marks = database
    .prepare('SELECT seq, cluster_id AS id FROM vacancy_city_dirty ORDER BY seq LIMIT ?')
    .all(limit) as unknown as { seq: number; id: string }[];
  if (marks.length === 0) return 0;
  const upto = (database.prepare('SELECT max(seq) AS seq FROM vacancy_city_dirty').get() as {
    seq: number;
  }).seq;
  const ids = [...new Set(marks.map((mark) => mark.id))];
  const { done, failure } = withinBudget(database, ids);
  const forget = database.prepare(
    'DELETE FROM vacancy_city_dirty WHERE cluster_id = ? AND seq <= ?',
  );
  inTransaction(database, () => ids.slice(0, done).forEach((id) => forget.run(id, upto)));
  if (failure !== undefined) throw failure;
  return done;
}

/** Старые склейки порциями по id; `true` — все пройдены. */
export function backfillCityPlaces(database: DatabaseSync, limit: number): boolean {
  const state = database
    .prepare('SELECT last_id, completed FROM vacancy_city_state WHERE one = 1')
    .get() as { last_id: string; completed: number };
  if (state.completed === 1) return true;
  const ids = database
    .prepare('SELECT id FROM vacancy_clusters WHERE id > ? ORDER BY id LIMIT ?')
    .all(state.last_id, limit) as unknown as { id: string }[];
  if (ids.length === 0) {
    database.prepare('UPDATE vacancy_city_state SET completed = 1 WHERE one = 1').run();
    return true;
  }
  const { done, failure } = withinBudget(
    database,
    ids.map((row) => row.id),
  );
  database
    .prepare('UPDATE vacancy_city_state SET last_id = ? WHERE one = 1')
    .run(ids[done - 1]!.id);
  if (failure !== undefined) throw failure;
  return false;
}
