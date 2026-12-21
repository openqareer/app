import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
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
  source_id TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS vacancy_text_need_source ON vacancy_text_need(source_id);
`;

/** Правило одно и то же в записи, в обходе и в заполнении старых строк. */
export function needsFullText(vacancy: Pick<UnifiedVacancy, 'fullDescription'>): boolean {
  const text = vacancy.fullDescription;
  return typeof text !== 'string' || text.trim().length === 0;
}

/** Закрытые вакансии в очередь не идут: их большинство, а вернуться они могут только через `prepareTextNeedReinstate`. */
export const NEED_SQL = (row: string) =>
  `CASE WHEN ${row}.expired_at IS NOT NULL THEN 0 WHEN json_valid(${poolPayload(row)})
     THEN length(trim(coalesce(json_extract(${poolPayload(row)}, '$.fullDescription'), ''))) = 0
     ELSE 0 END`;

/** Запись вакансии в очередь или из неё; зовётся там же, где пишется строка индекса. */
export function prepareTextNeedSync(
  database: DatabaseSync,
): (vacancy: UnifiedVacancy, sourceId: string) => void {
  const add = database.prepare(
    `INSERT INTO vacancy_text_need (id, source_id)
       SELECT ?1, ?2 WHERE EXISTS (SELECT 1 FROM vacancy_pool WHERE id = ?1 AND expired_at IS NULL)
     ON CONFLICT(id) DO NOTHING`,
  );
  const remove = database.prepare('DELETE FROM vacancy_text_need WHERE id = ?');
  return (vacancy, sourceId) => {
    if (needsFullText(vacancy)) add.run(vacancy.id, sourceId);
    else remove.run(vacancy.id);
  };
}

export interface TextNeedSlice {
  /** Сколько строк пула разобрано за вызов. */
  readonly classified: number;
  readonly done: boolean;
}

interface CursorValue {
  readonly rowid: number;
  readonly done: boolean;
}

const isCursor = (value: unknown): value is CursorValue =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as CursorValue).rowid === 'number' &&
  typeof (value as CursorValue).done === 'boolean';

interface ClassifiedRow {
  position: number;
  id: string;
  sourceId: string;
  need: number;
}

const SLICE_BUDGET_MS = 50;
const WINDOW_ROWS = 200;

function prepareClassifierStatements(database: DatabaseSync) {
  return {
    read: database.prepare(
      `SELECT p.rowid AS position, p.id AS id, p.source_id AS sourceId, ${NEED_SQL('p')} AS need
         FROM vacancy_pool p WHERE p.rowid > ? ORDER BY p.rowid LIMIT ?`,
    ),
    add: database.prepare(
      'INSERT INTO vacancy_text_need (id, source_id) VALUES (?, ?) ON CONFLICT(id) DO NOTHING',
    ),
    remove: database.prepare('DELETE FROM vacancy_text_need WHERE id = ?'),
  };
}

/**
 * Один проход по старым строкам пула, кусками по `rowid`: окно читается и записывается одной
 * короткой транзакцией, курсор переживает перезапуск. Признак берётся из самой строки в момент
 * записи, поэтому строка, обновлённая посреди прохода, не откатывается к старому значению.
 */
export function createTextNeedClassifier(
  database: DatabaseSync,
  inTransaction: (operation: () => void) => void,
) {
  const cursor = createPassCursor<CursorValue>(database, {
    name: 'vacancy-text-need',
    version: '1',
    accepts: isCursor,
  });
  const { read, add, remove } = prepareClassifierStatements(database);
  let finished = cursor.load()?.done === true;

  const window = (from: number, size: number): { classified: number; last: number } => {
    let classified = 0;
    let last = from;
    inTransaction(() => {
      const rows = read.all(from, size) as unknown as ClassifiedRow[];
      for (const row of rows) {
        if (row.need === 1) add.run(row.id, row.sourceId);
        else remove.run(row.id);
        last = row.position;
      }
      classified = rows.length;
      cursor.save({ rowid: last, done: rows.length < size });
    });
    return { classified, last };
  };

  return (
    now: () => number = () => performance.now(),
    budgetMs: number = SLICE_BUDGET_MS,
    windowRows: number = WINDOW_ROWS,
  ): TextNeedSlice => {
    if (finished) return { classified: 0, done: true };
    const startedAt = now();
    let from = cursor.load()?.rowid ?? 0;
    let total = 0;
    for (;;) {
      const step = window(from, windowRows);
      total += step.classified;
      from = step.last;
      if (step.classified < windowRows) {
        finished = true;
        return { classified: total, done: true };
      }
      if (now() - startedAt >= budgetMs) return { classified: total, done: false };
    }
  };
}

/** Открытая заново вакансия без текста возвращается в очередь: по ключу, без прохода по таблице. */
export function prepareTextNeedReinstate(database: DatabaseSync) {
  return database.prepare(
    `INSERT INTO vacancy_text_need (id, source_id)
       SELECT p.id, p.source_id FROM vacancy_pool p WHERE p.id = ? AND ${NEED_SQL('p')} = 1
     ON CONFLICT(id) DO NOTHING`,
  );
}
