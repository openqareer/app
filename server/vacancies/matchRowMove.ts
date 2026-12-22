/**
 * B878: перенос проекций из `vacancy_cluster_input` в `vacancy_match_row` порциями. Страницы
 * прежней таблицы уходят в свободные, файл не растёт; сама таблица остаётся пустой.
 *
 * `OPENQAREER_MATCH_ROW_MOVE`: `on` — перенос, `back` — обратно, иначе выключен. Ход хранится в
 * базе: перезапуск продолжает с того же места.
 *
 * Откат на выпуск, который читает обе таблицы (#2192), обратного хода не требует. Он нужен перед
 * откатом ещё дальше. Записи, обойдённые во время обратного хода, остаются в короткой таблице: их
 * прежний выпуск соберёт из пула сам (`backfillWindowStep`).
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';
import { packMatchRow, readMatchRow } from './matchRowCodec';

export type MatchRowMoveMode = 'off' | 'on' | 'back';

export function matchRowMoveMode(value: string | undefined): MatchRowMoveMode {
  return value === 'on' || value === 'back' ? value : 'off';
}

/** Имя `match-row-move` и поле `done` читает пауза загрузки текстов (B886). */
export interface MatchRowMoveState {
  readonly done: boolean;
  readonly rowid: number;
  readonly moved: number;
  /** Переехало за текущий круг: круг без единой строки — последний. */
  readonly lap: number;
  /** Страниц прибавилось в свободных за вычетом роста файла — только своими порциями. */
  readonly freedPages: number;
}

export interface MatchRowMoveStep {
  readonly state: MatchRowMoveState;
  readonly rows: number;
  readonly lockMs: number;
  /** Перенос закончен, но в исходной таблице остались строки, которые снять не удалось. */
  readonly leftover: boolean;
}

export interface MatchRowMove {
  /** До `limit` следующих строк; своя транзакция, не дольше `LOCK_BUDGET_MS` записи. */
  step(limit: number): MatchRowMoveStep;
  /** Отметка «перенос идёт», когда порция отложена. */
  touch(): void;
}

interface Direction {
  readonly cursor: string;
  readonly from: string;
  readonly fromColumn: string;
  readonly into: string;
  readonly intoColumn: string;
  readonly convert: (id: string, text: string) => string;
}

interface SourceRow {
  readonly rowid: number;
  readonly id: string;
  readonly text: string;
}

interface ConvertedRow extends SourceRow {
  readonly next: string;
}

/** Нечитаемая строка переезжает как есть: читатели отбросят её так же, как раньше. */
function packed(id: string, text: string): string {
  try {
    return packMatchRow(id, JSON.parse(text) as UnifiedVacancy);
  } catch {
    return text;
  }
}

const unpacked = (id: string, text: string): string =>
  text.startsWith('[') ? JSON.stringify(readMatchRow(id, text)) : text;

const DIRECTIONS: Readonly<Record<'on' | 'back', Direction>> = {
  on: {
    cursor: 'match-row-move',
    from: 'vacancy_cluster_input',
    fromColumn: 'cluster_json',
    into: 'vacancy_match_row',
    intoColumn: 'pack',
    convert: packed,
  },
  back: {
    cursor: 'match-row-back',
    from: 'vacancy_match_row',
    fromColumn: 'pack',
    into: 'vacancy_cluster_input',
    intoColumn: 'cluster_json',
    convert: unpacked,
  },
};

const START: MatchRowMoveState = { done: false, rowid: 0, moved: 0, lap: 0, freedPages: 0 };

/** Остальные писатели ждут не дольше порции: после этого срока она обрывается на строке. */
const LOCK_BUDGET_MS = 80;

function isState(value: unknown): value is MatchRowMoveState {
  const state = value as Partial<MatchRowMoveState> | null;
  return (
    typeof state === 'object' &&
    typeof state?.done === 'boolean' &&
    [state.rowid, state.moved, state.lap, state.freedPages].every(Number.isSafeInteger)
  );
}

/** Триггеры прошлого выпуска: удаление прежней строки снимало бы короткую и место вакансии. */
const DROP_DELETE_TRIGGERS = `DROP TRIGGER IF EXISTS vacancy_match_row_stale_delete;
  DROP TRIGGER IF EXISTS vacancy_match_facts_input_delete;`;

function pagesOf(database: DatabaseSync): number {
  const free = database.prepare('PRAGMA freelist_count').get() as { freelist_count: number };
  const all = database.prepare('PRAGMA page_count').get() as { page_count: number };
  return free.freelist_count - all.page_count;
}

function prepareMove(database: DatabaseSync, direction: Direction) {
  const { from, fromColumn, into, intoColumn, convert } = direction;
  const read = database.prepare(
    `SELECT rowid, id, ${fromColumn} AS text FROM ${from} WHERE rowid > ? ORDER BY rowid LIMIT ?`,
  );
  // Со сверкой текста: между чтением и замком строку мог переписать другой процесс.
  const take = database.prepare(
    `DELETE FROM ${from} WHERE rowid = ? AND id = ? AND ${fromColumn} = ?`,
  );
  const put = database.prepare(
    `INSERT INTO ${into} (id, ${intoColumn}) VALUES (?, ?) ON CONFLICT(id) DO NOTHING`,
  );
  const left = database.prepare(`SELECT 1 FROM ${from} LIMIT 1`);
  const warm = database.prepare(
    `SELECT (SELECT rowid FROM ${from} WHERE id = ?1), (SELECT rowid FROM ${into} WHERE id = ?1)`,
  );
  return {
    isEmpty: () => left.get() === undefined,
    /** До замка: разбор строк и чтение листьев обоих индексов — id случайны, лист у каждого свой. */
    read: (after: number, limit: number): readonly ConvertedRow[] =>
      (read.all(after, limit) as unknown as SourceRow[]).map((row) => {
        warm.get(row.id);
        return { ...row, next: convert(row.id, row.text) };
      }),
    /** Под замком; `rowid` — последняя пройденная строка. */
    move: (rows: readonly ConvertedRow[]): { readonly moved: number; readonly rowid: number } => {
      const until = performance.now() + LOCK_BUDGET_MS;
      let moved = 0;
      for (const row of rows) {
        if (take.run(row.rowid, row.id, row.text).changes > 0) {
          put.run(row.id, row.next);
          moved += 1;
        }
        if (performance.now() >= until) return { moved, rowid: row.rowid };
      }
      return { moved, rowid: rows.at(-1)?.rowid ?? 0 };
    },
  };
}

export function createMatchRowMove(database: DatabaseSync, mode: 'on' | 'back'): MatchRowMove {
  const cursor: PassCursor<MatchRowMoveState> = createPassCursor(database, {
    name: DIRECTIONS[mode].cursor,
    version: '1',
    accepts: isState,
  });
  const table = prepareMove(database, DIRECTIONS[mode]);

  const state = (): MatchRowMoveState => {
    const saved = cursor.load() ?? START;
    // После отката и возврата прошлый выпуск снова наполнил прежнюю таблицу.
    return saved.done && !table.isEmpty() ? { ...saved, done: false, rowid: 0, lap: 0 } : saved;
  };

  const portion = (before: MatchRowMoveState, limit: number): MatchRowMoveStep => {
    const rows = table.read(before.rowid, limit);
    database.exec('BEGIN IMMEDIATE');
    const startedAt = performance.now();
    try {
      database.exec(DROP_DELETE_TRIGGERS);
      const pages = pagesOf(database);
      const { moved, rowid } = table.move(rows);
      const lapEnded = rows.length === 0;
      const empty = table.isEmpty();
      const next: MatchRowMoveState = {
        // Строки, переписанные другим процессом, забирает следующий круг. Круг впустую — конец:
        // строку с битым id снять нельзя, а загрузка текстов ждёт, пока `done` не станет верным.
        // Обратно круг один: новые записи и дальше идут в короткую таблицу.
        done: empty || (lapEnded && (before.lap === 0 || mode === 'back')),
        rowid,
        moved: before.moved + moved,
        lap: lapEnded ? 0 : before.lap + moved,
        freedPages: before.freedPages + pagesOf(database) - pages,
      };
      cursor.save(next);
      database.exec('COMMIT');
      const lockMs = performance.now() - startedAt;
      return { state: next, rows: rows.length, lockMs, leftover: next.done && !empty };
    } catch (error) {
      // На полном диске SQLite откатывает транзакцию сам: второй откат скрыл бы причину.
      if (database.isTransaction) database.exec('ROLLBACK');
      throw error;
    }
  };

  return {
    step: (limit) => {
      const before = state();
      if (before.done) return { state: before, rows: 0, lockMs: 0, leftover: false };
      return portion(before, limit);
    },
    touch: () => cursor.save(state()),
  };
}
