/**
 * B702/B940: узкая таблица руководящих вакансий: всё, по чему подбор их отсеивает, одной строкой на
 * функцию.
 *
 * Прод 30.12: общая подборка на 16 ролей проверяла 139 тыс. строк и на каждую случайно читала
 * `vacancy_semantic` (исключённые функции) и `vacancy_match_facts`: 700–860 МБ с диска, 35–42 с. Индекс
 * не знает уровня: ради 13 тыс. руководящих строк `eng` он проходил 533 тыс. Те же поля
 * здесь занимают десятки мегабайт и лежат подряд; отбор — 2–4 с, набор тот же.
 *
 * Таблица создаётся пустой, новые записи ведут триггеры, старые обслуживание переносит порциями по
 * rowid `vacancy_semantic`. До конца переноса подбор идёт прежним запросом.
 */
import type { DatabaseSync } from 'node:sqlite';
import { LEVEL_RANK } from './levelMatcher';
import { MATCH_FACTS_TABLE } from './matchFactsTable';

export const MATCH_LEAD_TABLE = 'vacancy_match_lead';
const STATE_TABLE = 'vacancy_match_lead_state';

/** Нижняя ступень таблицы: одна для её строк и для запроса, который из неё читает. */
export const MATCH_LEAD_RANK = LEVEL_RANK.head;

/** Код функции в `codes`: набор `,eng,ops,`, код ищется целиком. */
export const leadCode = (code: string): string => `,${code},`;

/** Неизвестный уровень тоже здесь: подбор руководителю его показывает. */
const isLead = (row: string): string =>
  `(${row}.level_rank IS NULL OR ${row}.level_rank >= ${MATCH_LEAD_RANK})`;

const FACT_COLUMNS = [
  'published_ms',
  'is_active',
  'is_remote',
  'expired',
  'has_input',
  'location',
  'remote_scope',
] as const;

/** `CROSS JOIN` держит порядок: сначала строки `vacancy_semantic`, потом факты по ключу. */
const copyRows = (verb: string, where: string): string =>
  `${verb} INTO ${MATCH_LEAD_TABLE}
     (function_code, id, level_rank, title_key, semantic_ms, codes, ${FACT_COLUMNS.join(', ')})
   SELECT s.function_code, s.id, s.level_rank, s.title_key, s.published_ms,
     (SELECT ',' || group_concat(c.function_code) || ',' FROM vacancy_semantic c WHERE c.id = s.id),
     ${FACT_COLUMNS.map((column) => `f.${column}`).join(', ')}
   FROM vacancy_semantic s CROSS JOIN ${MATCH_FACTS_TABLE} f ON f.id = s.id
   WHERE ${where} AND ${isLead('s')}`;

const dropRows = (id: string): string => `DELETE FROM ${MATCH_LEAD_TABLE} WHERE id = ${id}`;

/** Строки вакансии пересобираются все: новая функция меняет `codes` у остальных. */
const rebuild = (id: string): string =>
  `${dropRows(id)};
   ${copyRows('INSERT', `s.id = ${id}`)};`;

const isKnown = (id: string): string =>
  `EXISTS (SELECT 1 FROM ${MATCH_LEAD_TABLE} WHERE id = ${id})`;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS ${MATCH_LEAD_TABLE} (
  function_code TEXT NOT NULL,
  id TEXT NOT NULL,
  level_rank INTEGER,
  title_key TEXT NOT NULL,
  semantic_ms INTEGER,
  codes TEXT NOT NULL,
  published_ms INTEGER,
  is_active INTEGER NOT NULL,
  is_remote INTEGER,
  expired INTEGER NOT NULL,
  has_input INTEGER NOT NULL,
  location TEXT,
  remote_scope TEXT,
  PRIMARY KEY (function_code, id)
) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ${MATCH_LEAD_TABLE}_id ON ${MATCH_LEAD_TABLE}(id);
CREATE TABLE IF NOT EXISTS ${STATE_TABLE} (
  one INTEGER PRIMARY KEY CHECK (one = 1),
  last_rowid INTEGER NOT NULL,
  end_rowid INTEGER NOT NULL,
  completed INTEGER NOT NULL
) STRICT;
INSERT OR IGNORE INTO ${STATE_TABLE} (one, last_rowid, end_rowid, completed)
  SELECT 1, 0, coalesce(max(rowid), 0), 0 FROM vacancy_semantic;
`;

/**
 * Дата меняется чаще всего (вакансию снова увидели в источнике), поэтому в ключ она не входит:
 * строка правится на месте. Рядовая вакансия (больше 90 % строк) и новая, ещё без
 * разбора, отсекаются в `WHEN`.
 */
const TRIGGERS: Readonly<Record<string, string>> = {
  [`${MATCH_LEAD_TABLE}_semantic_insert`]: `AFTER INSERT ON vacancy_semantic
WHEN ${isLead('NEW')} OR ${isKnown('NEW.id')}
BEGIN ${rebuild('NEW.id')} END`,
  [`${MATCH_LEAD_TABLE}_semantic_date`]: `AFTER UPDATE OF published_ms ON vacancy_semantic
WHEN ${isLead('NEW')} AND OLD.published_ms IS NOT NEW.published_ms
BEGIN UPDATE ${MATCH_LEAD_TABLE} SET semantic_ms = NEW.published_ms
   WHERE function_code = NEW.function_code AND id = NEW.id; END`,
  [`${MATCH_LEAD_TABLE}_semantic_parse`]: `AFTER UPDATE OF id, function_code, level_rank, title_key
ON vacancy_semantic
BEGIN ${rebuild('OLD.id')} ${rebuild('NEW.id')} END`,
  [`${MATCH_LEAD_TABLE}_semantic_delete`]: `AFTER DELETE ON vacancy_semantic
WHEN ${isKnown('OLD.id')}
BEGIN ${rebuild('OLD.id')} END`,
  [`${MATCH_LEAD_TABLE}_facts_insert`]: `AFTER INSERT ON ${MATCH_FACTS_TABLE}
WHEN EXISTS (SELECT 1 FROM vacancy_semantic WHERE id = NEW.id)
BEGIN ${rebuild('NEW.id')} END`,
  [`${MATCH_LEAD_TABLE}_facts_change`]: `AFTER UPDATE OF ${FACT_COLUMNS.join(', ')}
ON ${MATCH_FACTS_TABLE}
WHEN ${FACT_COLUMNS.map((column) => `OLD.${column} IS NOT NEW.${column}`).join(' OR ')}
BEGIN UPDATE ${MATCH_LEAD_TABLE} SET ${FACT_COLUMNS.map((column) => `${column} = NEW.${column}`).join(', ')}
   WHERE id = NEW.id; END`,
  [`${MATCH_LEAD_TABLE}_facts_delete`]: `AFTER DELETE ON ${MATCH_FACTS_TABLE}
BEGIN ${dropRows('OLD.id')}; END`,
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

/** Пустая таблица и триггеры: мгновенно на пуле любого размера. Факты уже должны быть заведены. */
export function ensureMatchLead(database: DatabaseSync): void {
  inTransaction(database, () => {
    database.exec(SCHEMA);
    for (const [name, body] of Object.entries(TRIGGERS)) ensureTrigger(database, name, body);
  });
}

export function isMatchLeadReady(database: DatabaseSync): boolean {
  const known = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(STATE_TABLE);
  if (known === undefined) return false;
  const state = database.prepare(`SELECT completed FROM ${STATE_TABLE} WHERE one = 1`).get() as
    { completed: number } | undefined;
  return state?.completed === 1;
}

export interface MatchLeadStep {
  readonly completed: boolean;
  readonly lastRowid: number;
  /** Сколько запись держала базу. */
  readonly lockMs: number;
}

/**
 * Следующее окно из `rows` номеров строк `vacancy_semantic`; своя короткая транзакция. Конец назван
 * при заведении таблицы: строки новее ведут триггеры, и переразметка названий его не отодвигает.
 */
export function backfillMatchLeadBatch(database: DatabaseSync, rows: number): MatchLeadStep {
  return inTransaction(database, () => {
    // Ожидание чужой записи в счёт не идёт: окно подбирается по своей работе.
    const startedAt = performance.now();
    const done = (completed: boolean, lastRowid: number): MatchLeadStep => ({
      completed,
      lastRowid,
      lockMs: performance.now() - startedAt,
    });
    const state = database
      .prepare(`SELECT last_rowid, end_rowid, completed FROM ${STATE_TABLE} WHERE one = 1`)
      .get() as { last_rowid: number; end_rowid: number; completed: number };
    if (state.completed === 1) return done(true, state.last_rowid);
    if (state.last_rowid >= state.end_rowid) {
      database.prepare(`UPDATE ${STATE_TABLE} SET completed = 1 WHERE one = 1`).run();
      return done(true, state.last_rowid);
    }
    const upto = Math.min(state.end_rowid, state.last_rowid + rows);
    // Строку, заведённую триггером раньше, он же и держит свежей.
    database
      .prepare(copyRows('INSERT OR IGNORE', 's.rowid > ? AND s.rowid <= ?'))
      .run(state.last_rowid, upto);
    database.prepare(`UPDATE ${STATE_TABLE} SET last_rowid = ? WHERE one = 1`).run(upto);
    return done(false, upto);
  });
}
