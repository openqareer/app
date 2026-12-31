/**
 * B879: города склейки, готовые к чтению. Обход участников на запросе на базе прода стоил
 * 9,5–10 с без кэша (склейки по сотне участников), поэтому города считает обслуживание:
 * `vacancy_city_places` — города каждой вакансии внутри склейки, `vacancy_city_members` — какой
 * из них принадлежит запись. Строки есть только у вакансий с двумя и более городами. Изменение состава и снятие
 * записи помечают склейку триггерами; старые склейки заполняются порциями по id. Крупная склейка
 * (сеть вроде Kroger меняется постоянно, а считается секунды) пересчитывается не чаще раза в
 * шесть часов: `vacancy_city_big` держит срок и признак «ждёт пересчёта».
 */
import type { DatabaseSync } from 'node:sqlite';
import { hasCityEntries, writeCityEntries } from './cityEntries/cityEntriesTable';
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
  completed INTEGER NOT NULL,
  processed INTEGER NOT NULL
) STRICT;
INSERT OR IGNORE INTO vacancy_city_state (one, last_id, completed, processed)
  VALUES (1, '', 0, 0);
CREATE TABLE IF NOT EXISTS vacancy_city_big (
  cluster_id TEXT PRIMARY KEY,
  next_at INTEGER NOT NULL,
  pending INTEGER NOT NULL
) STRICT;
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
/** Крупнее этого — пересчёт не чаще, чем раз в `BIG_INTERVAL_MS`. */
export const BIG_CLUSTER_RECORDS = 400;
export const BIG_INTERVAL_MS = 6 * 60 * 60_000;

const MAX_CITIES = 200;
const RECORDS_PER_CITY = 2;

interface Member {
  readonly id: string;
  readonly expired: number;
  readonly is_active: number;
}

/** `big` — склейку пересчитывать редко: в ней много записей или она вовсе не разворачивается. */
function membersOf(
  database: DatabaseSync,
  clusterId: string,
): { readonly members: Member[]; readonly big: boolean } {
  const keys = database
    .prepare(
      `SELECT key FROM vacancy_cluster_keys WHERE cluster_id = ? AND kind = 'member'
       LIMIT ${MAX_CLUSTER_KEYS + 1}`,
    )
    .all(clusterId) as unknown as { key: string }[];
  if (keys.length > MAX_CLUSTER_KEYS) return { members: [], big: true };
  if (keys.length < 2) return { members: [], big: false };
  const members = database
    .prepare(
      `SELECT i.id, i.expired, i.is_active FROM json_each(?) k
       CROSS JOIN vacancy_pool_index i ON i.id = k.value`,
    )
    .all(JSON.stringify(keys.map((row) => row.key))) as unknown as Member[];
  return { members, big: members.length > BIG_CLUSTER_RECORDS };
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
  // B978: разделы каталога меняются той же транзакцией, что и города склейки.
  if (hasCityEntries(database)) writeCityEntries(database, clusterId);
}

/** Срок следующего пересчёта крупной склейки; склейка, ставшая обычной, из таблицы уходит. */
function scheduleBig(database: DatabaseSync, clusterId: string, big: boolean, now: number): void {
  if (!big) {
    database.prepare('DELETE FROM vacancy_city_big WHERE cluster_id = ?').run(clusterId);
    return;
  }
  database
    .prepare(
      `INSERT INTO vacancy_city_big (cluster_id, next_at, pending) VALUES (?, ?, 0)
       ON CONFLICT(cluster_id) DO UPDATE SET next_at = excluded.next_at, pending = 0`,
    )
    .run(clusterId, now + BIG_INTERVAL_MS);
}

/**
 * Пересчитать одну склейку. Чтение идёт без блокировки записи (большая склейка читается
 * секунды); запись — короткой транзакцией и только там, где есть что менять.
 */
export function refreshClusterCities(database: DatabaseSync, clusterId: string, now: number): void {
  const { members, big } = membersOf(database, clusterId);
  const groups = members.length > 1 ? groupsOf(database, members) : [];
  const stored =
    groups.length > 0 ||
    database.prepare('SELECT 1 FROM vacancy_city_places WHERE cluster_id = ?').get(clusterId);
  if (stored) inTransaction(database, () => writeCities(database, clusterId, groups));
  scheduleBig(database, clusterId, big, now);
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

export interface CityTick {
  readonly limit: number;
  /** Сколько времени можно тратить; одна склейка считается всегда. */
  readonly budgetMs: number;
  readonly now: number;
}

const addMark = (database: DatabaseSync, clusterId: string) =>
  database.prepare('INSERT INTO vacancy_city_dirty (cluster_id) VALUES (?)').run(clusterId);

/** Одна крупная склейка, дождавшаяся срока. Отказ откладывает её, признак не теряется. */
function refreshDueBig(database: DatabaseSync, now: number): number {
  const due = database
    .prepare(
      'SELECT cluster_id AS id FROM vacancy_city_big WHERE pending = 1 AND next_at <= ? LIMIT 1',
    )
    .get(now) as { id: string } | undefined;
  if (!due) return 0;
  try {
    refreshClusterCities(database, due.id, now);
  } catch (error: unknown) {
    database
      .prepare('UPDATE vacancy_city_big SET next_at = ? WHERE cluster_id = ?')
      .run(now + BIG_INTERVAL_MS, due.id);
    throw error;
  }
  return 1;
}

/**
 * Помеченные склейки по порядку меток. Метки снимаются после расчёта одной транзакцией и только
 * те, что были на его начале: перезапуск и занятая база их не теряют. Метки крупной склейки,
 * которой рано, сворачиваются в признак `pending` и очередь не занимают.
 */
export function refreshDirtyCities(database: DatabaseSync, tick: CityTick): number {
  const startedAt = performance.now();
  const refreshed = refreshDueBig(database, tick.now);
  const marks = database
    .prepare('SELECT cluster_id AS id FROM vacancy_city_dirty ORDER BY seq LIMIT ?')
    .all(tick.limit) as unknown as { id: string }[];
  if (marks.length === 0) return refreshed;
  const { upto } = database.prepare('SELECT max(seq) AS upto FROM vacancy_city_dirty').get() as {
    upto: number;
  };
  const waiting = database.prepare(
    'SELECT 1 FROM vacancy_city_big WHERE cluster_id = ? AND next_at > ?',
  );
  const deferred: string[] = [];
  const done: string[] = [];
  const failed: string[] = [];
  let failure: unknown;
  let computed = 0;
  for (const id of new Set(marks.map((mark) => mark.id))) {
    if (waiting.get(id, tick.now)) {
      deferred.push(id);
      continue;
    }
    if (computed > 0 && performance.now() - startedAt >= tick.budgetMs) continue;
    computed += 1;
    try {
      refreshClusterCities(database, id, tick.now);
      done.push(id);
    } catch (error: unknown) {
      failure ??= error;
      failed.push(id);
    }
  }
  inTransaction(database, () => {
    const forget = database.prepare(
      'DELETE FROM vacancy_city_dirty WHERE cluster_id = ? AND seq <= ?',
    );
    const wait = database.prepare('UPDATE vacancy_city_big SET pending = 1 WHERE cluster_id = ?');
    for (const id of deferred) wait.run(id);
    for (const id of [...done, ...deferred, ...failed]) forget.run(id, upto);
    // Сломанная склейка уходит в конец очереди и не держит остальные.
    for (const id of failed) addMark(database, id);
  });
  if (failure !== undefined) throw failure;
  return refreshed + done.length + deferred.length;
}

/** Старые склейки порциями по id; `true` — все пройдены. */
export function backfillCityPlaces(database: DatabaseSync, tick: CityTick): boolean {
  const state = database
    .prepare('SELECT last_id, completed FROM vacancy_city_state WHERE one = 1')
    .get() as { last_id: string; completed: number };
  if (state.completed === 1) return true;
  const rows = database
    .prepare('SELECT id FROM vacancy_clusters WHERE id > ? ORDER BY id LIMIT ?')
    .all(state.last_id, tick.limit) as unknown as { id: string }[];
  if (rows.length === 0) {
    database.prepare('UPDATE vacancy_city_state SET completed = 1 WHERE one = 1').run();
    return true;
  }
  const startedAt = performance.now();
  let passed = 0;
  let failure: unknown;
  for (const { id } of rows) {
    if (passed > 0 && performance.now() - startedAt >= tick.budgetMs) break;
    try {
      refreshClusterCities(database, id, tick.now);
    } catch (error: unknown) {
      failure = error;
      // Не записалась и метка — остаёмся на этой склейке до следующего такта.
      try {
        addMark(database, id);
      } catch {
        break;
      }
    }
    passed += 1;
  }
  if (passed > 0) {
    database
      .prepare(
        'UPDATE vacancy_city_state SET last_id = ?, processed = processed + ? WHERE one = 1',
      )
      .run(rows[passed - 1]!.id, passed);
  }
  if (failure !== undefined) throw failure;
  return false;
}

/** Для журнала: очередь меток, отложенные крупные склейки и пройденная часть старых. */
export function cityPlacesProgress(database: DatabaseSync): Record<string, number> {
  return database
    .prepare(
      `SELECT (SELECT COUNT(*) FROM vacancy_city_dirty) AS marks,
         (SELECT COUNT(*) FROM vacancy_city_big WHERE pending = 1) AS bigWaiting,
         processed, (SELECT max(rowid) FROM vacancy_clusters) AS clustersMaxRowid, completed
       FROM vacancy_city_state WHERE one = 1`,
    )
    .get() as Record<string, number>;
}
