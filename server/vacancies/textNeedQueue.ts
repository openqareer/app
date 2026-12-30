import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { COMPANY_SITE_PREFIX, isCompanySite, siteTextKnown } from './companySitePage';
import { ASHBY_BOARD_SITES, isAshbyBoardSite } from './ashbyBoardPage';
import { isDetailTextSource } from './detailTextSources';
import { MIN_JOB_TEXT_CHARS } from './jobPageText';
import { freshnessAnchorMs } from './poolLiveness';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { readInWorker } from '../data/readInWorker';
import { prepareTextAbsentCheck, TEXT_ABSENT_MS, TEXT_ABSENT_TABLE } from './textAbsent';
import { poolPayload } from './poolText';

/**
 * B891: очередь «текст нужен». Обход площадки за текстом раньше начинался с самой новой строки
 * и распаковывал текст каждой, чтобы узнать, есть ли fullDescription: на проде 21.12 это
 * 82 тыс. вызовов и 39,9 с синхронной работы за 10 минут. Теперь признак ведёт запись
 * вакансии, а обход читает узкую таблицу только с теми, кому текст нужен.
 */
export const TEXT_NEED_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_text_need (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  published_ms INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS vacancy_text_need_source ON vacancy_text_need(source_id, published_ms);
${TEXT_ABSENT_TABLE}`;

/** Правило одно и то же в записи, в обходе и в заполнении старых строк. */
export function needsFullText(
  vacancy: Pick<UnifiedVacancy, 'fullDescription' | 'description'>,
  sourceId: string,
): boolean {
  const text = vacancy.fullDescription;
  if (typeof text === 'string' && text.trim().length > 0) return false;
  return !((isCompanySite(sourceId) || isAshbyBoardSite(sourceId)) && siteTextKnown(vacancy));
}

const ASHBY_SITES_SQL = [...ASHBY_BOARD_SITES].map((id) => `'${id}'`).join(', ');

/** Закрытые вакансии в очередь не идут: их большинство, а вернуться они могут только через `prepareTextNeedReinstate`. */
export const NEED_SQL = (row: string) =>
  `CASE WHEN ${row}.expired_at IS NOT NULL THEN 0 ELSE (
     SELECT CASE WHEN json_valid(x)
       THEN length(trim(coalesce(json_extract(x, '$.fullDescription'), ''))) = 0
         AND NOT ((substr(${row}.source_id, 1, ${COMPANY_SITE_PREFIX.length}) = '${COMPANY_SITE_PREFIX}'
             OR ${row}.source_id IN (${ASHBY_SITES_SQL}))
           AND length(trim(coalesce(json_extract(x, '$.description'), ''))) >= ${MIN_JOB_TEXT_CHARS})
       ELSE 0 END
       FROM (SELECT ${poolPayload(row)} AS x)) END`;

/** Запись вакансии в очередь или из неё; зовётся там же, где пишется строка индекса. */
export function prepareTextNeedSync(
  database: DatabaseSync,
): (vacancy: UnifiedVacancy, sourceId: string) => void {
  const add = database.prepare(
    `INSERT INTO vacancy_text_need (id, source_id, published_ms)
       SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM vacancy_pool WHERE id = ?1 AND expired_at IS NULL)
     ON CONFLICT(id) DO UPDATE SET published_ms = excluded.published_ms`,
  );
  const remove = database.prepare('DELETE FROM vacancy_text_need WHERE id = ?');
  const absent = prepareTextAbsentCheck(database);
  return (vacancy, sourceId) => {
    if (isDetailTextSource(sourceId) && needsFullText(vacancy, sourceId) && !absent(vacancy))
      add.run(vacancy.id, sourceId, freshnessAnchorMs(vacancy) ?? 0);
    else remove.run(vacancy.id);
  };
}

/** Открытая заново вакансия без текста возвращается в очередь: по ключу, без прохода по таблице. */
export function prepareTextNeedReinstate(database: DatabaseSync): (id: string) => void {
  const source = database.prepare('SELECT source_id AS sourceId FROM vacancy_pool WHERE id = ?');
  const add = database.prepare(
    `INSERT INTO vacancy_text_need (id, source_id, published_ms)
       SELECT p.id, p.source_id, coalesce((SELECT published_ms FROM vacancy_pool_index WHERE id = p.id), 0)
         FROM vacancy_pool p WHERE p.id = ? AND ${NEED_SQL('p')} = 1
     ON CONFLICT(id) DO NOTHING`,
  );
  return (id) => {
    const row = source.get(id) as { sourceId: string } | undefined;
    if (row && isDetailTextSource(row.sourceId)) add.run(id);
  };
}

export interface TextNeedSlice {
  /** Сколько открытых строк разобрано за вызов. */
  readonly checked: number;
  /** Сколько из них поставлено в очередь. */
  readonly queued: number;
  readonly done: boolean;
}

/** Идём от свежих к старым; строки без даты — вторым проходом. */
interface FillCursor {
  readonly phase: 'dated' | 'undated';
  readonly ms: number;
  readonly id: string;
  readonly done: boolean;
}

const isCursor = (value: unknown): value is FillCursor => {
  const c = value as FillCursor;
  return (
    typeof value === 'object' &&
    value !== null &&
    (c.phase === 'dated' || c.phase === 'undated') &&
    typeof c.ms === 'number' &&
    typeof c.id === 'string' &&
    typeof c.done === 'boolean'
  );
};

export interface IndexRow {
  readonly id: string;
  readonly sourceId: string;
  readonly ms: number | null;
}

export interface Checked {
  readonly row: IndexRow;
  readonly storedAt: string;
}

const SLICE_BUDGET_MS = 50;
const WINDOW_ROWS = 200;
const START: FillCursor = {
  phase: 'dated',
  ms: Number.MAX_SAFE_INTEGER,
  id: '\uffff',
  done: false,
};

/** Проверка и постановка старых строк: одна и та же для общего прохода и прохода по площадкам. */
export function prepareNeedRows(database: DatabaseSync) {
  // Чтение и распаковка текста идут вне транзакции записи.
  const check = database.prepare(
    `SELECT p.stored_at AS storedAt, ${NEED_SQL('p')} AS need FROM vacancy_pool p WHERE p.id = ?`,
  );
  // Запись берёт строку, только если она не менялась с чтения: изменённую уже поставила запись.
  const add = database.prepare(
    `INSERT INTO vacancy_text_need (id, source_id, published_ms)
       SELECT ?1, ?2, ?3 WHERE EXISTS (
         SELECT 1 FROM vacancy_pool WHERE id = ?1 AND stored_at = ?4 AND expired_at IS NULL)
         AND NOT EXISTS (SELECT 1 FROM vacancy_text_absent WHERE id = ?1 AND checked_ms > ?5)
     ON CONFLICT(id) DO NOTHING`,
  );
  return {
    pick: (rows: readonly IndexRow[]): Checked[] =>
      rows.flatMap((row) => {
        // Источники без чтеца текста обход не спрашивает: в очередь им нечего делать.
        if (!isDetailTextSource(row.sourceId)) return [];
        const found = check.get(row.id) as { storedAt: string; need: number } | undefined;
        return found?.need === 1 ? [{ row, storedAt: found.storedAt }] : [];
      }),
    queue: (needing: readonly Checked[]): number =>
      needing.reduce(
        (sum, { row, storedAt }) =>
          sum +
          Number(
            add.run(row.id, row.sourceId, row.ms ?? 0, storedAt, Date.now() - TEXT_ABSENT_MS)
              .changes,
          ),
        0,
      ),
  };
}

function prepareFillStatements(database: DatabaseSync) {
  const head =
    'SELECT i.id AS id, i.source_id AS sourceId, i.published_ms AS ms FROM vacancy_pool_index i';
  return {
    rows: prepareNeedRows(database),
    dated: database.prepare(
      `${head} WHERE i.expired = 0 AND i.published_ms IS NOT NULL AND i.published_ms <= ?1
          AND (i.published_ms < ?1 OR (i.published_ms = ?1 AND i.id < ?2))
        ORDER BY i.published_ms DESC, i.id DESC LIMIT ?3`,
    ),
    undated: database.prepare(
      `${head} WHERE i.expired = 0 AND i.published_ms IS NULL AND i.id > ?1 ORDER BY i.id LIMIT ?2`,
    ),
  };
}

type FillStatements = ReturnType<typeof prepareFillStatements>;

function readWindow(sql: FillStatements, at: FillCursor, size: number): IndexRow[] {
  const rows =
    at.phase === 'dated' ? sql.dated.all(at.ms, at.id, size) : sql.undated.all(at.id, size);
  return rows as unknown as IndexRow[];
}

function nextCursor(at: FillCursor, rows: readonly IndexRow[], size: number): FillCursor {
  const last = rows[rows.length - 1];
  if (rows.length >= size && last) return { ...at, ms: last.ms ?? 0, id: last.id };
  if (at.phase === 'dated') return { phase: 'undated', ms: 0, id: '', done: false };
  return { ...at, done: true };
}

function fillStep(
  sql: FillStatements,
  inTransaction: (operation: () => void) => void,
  save: (value: FillCursor) => void,
  at: FillCursor,
  size: number,
): { next: FillCursor; checked: number; queued: number } {
  const rows = readWindow(sql, at, size);
  const needing = sql.rows.pick(rows);
  const next = nextCursor(at, rows, size);
  let queued = 0;
  inTransaction(() => {
    queued = sql.rows.queue(needing);
    save(next);
  });
  return { next, checked: rows.length, queued };
}

/**
 * Заполнение очереди для строк, записанных до неё: от свежих открытых к старым, по индексу
 * открытых строк. Окно: чтение и распаковка текста вне транзакции, затем одна короткая запись.
 * Курсор в `maintenance_cursors` переживает перезапуск.
 */
export function createTextNeedFill(
  database: DatabaseSync,
  inTransaction: (operation: () => void) => void,
) {
  const cursor = createPassCursor<FillCursor>(database, {
    name: 'vacancy-text-need',
    version: '2',
    accepts: isCursor,
  });
  const sql = prepareFillStatements(database);
  let finished = cursor.load()?.done === true;

  const step = (at: FillCursor, size: number) =>
    fillStep(sql, inTransaction, (value) => cursor.save(value), at, size);

  return (
    now: () => number = () => performance.now(),
    budgetMs: number = SLICE_BUDGET_MS,
    windowRows: number = WINDOW_ROWS,
  ): TextNeedSlice => {
    if (finished) return { checked: 0, queued: 0, done: true };
    const startedAt = now();
    let at = cursor.load() ?? START;
    let checked = 0;
    let queued = 0;
    while (!at.done) {
      const result = step(at, windowRows);
      at = result.next;
      checked += result.checked;
      queued += result.queued;
      if (now() - startedAt >= budgetMs) break;
    }
    finished = at.done;
    return { checked, queued, done: at.done };
  };
}

/** Площадки с записями в очереди: прыжками по индексу, а не проходом по всей очереди. */
export async function readSourcesNeedingText(database: DatabaseSync): Promise<ReadonlySet<string>> {
  const rows = await readInWorker<{ id: string }>(
    database,
    `WITH RECURSIVE s(id) AS (
       SELECT min(source_id) FROM vacancy_text_need
       UNION ALL
       SELECT (SELECT min(source_id) FROM vacancy_text_need WHERE source_id > s.id)
         FROM s WHERE s.id IS NOT NULL)
     SELECT id FROM s WHERE id IS NOT NULL`,
  );
  return new Set(rows.map((row) => row.id));
}

export function hasTextNeed(database: DatabaseSync, sourceId: string): boolean {
  return (
    database
      .prepare('SELECT 1 FROM vacancy_text_need WHERE source_id = ? LIMIT 1')
      .get(sourceId) !== undefined
  );
}
