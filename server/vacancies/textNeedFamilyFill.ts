/**
 * B886: очередь «текст нужен» для площадок, чтец которых появился после начала общего прохода.
 * Общий проход идёт от свежих строк к старым и пройденное не повторяет, а повторный опрос доски
 * ставит её вакансии сам, но доходит до неё за недели (замер 22.12: у Paylocity медиана 11 суток).
 * Проход идёт по доскам площадки через индекс источника; место хранится в `maintenance_cursors`.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { prepareNeedRows, type IndexRow, type TextNeedSlice } from './textNeedQueue';

/** Готовые площадки и место в текущей: доска и последняя вакансия в ней. */
interface FamilyCursor {
  readonly done: readonly string[];
  readonly sourceId: string;
  readonly id: string;
}

const isCursor = (value: unknown): value is FamilyCursor => {
  const c = value as FamilyCursor;
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray(c.done) &&
    typeof c.sourceId === 'string' &&
    typeof c.id === 'string'
  );
};

const START: FamilyCursor = { done: [], sourceId: '', id: '' };
const SLICE_BUDGET_MS = 50;
const WINDOW_ROWS = 200;

function prepareReads(database: DatabaseSync) {
  const from = 'FROM vacancy_pool_index INDEXED BY vacancy_pool_index_source_fresh';
  const next = database.prepare(
    `SELECT source_id AS sourceId ${from}
      WHERE expired = 0 AND source_id > ?1 AND source_id < ?2 ORDER BY source_id LIMIT 1`,
  );
  const window = database.prepare(
    `SELECT id, source_id AS sourceId, published_ms AS ms ${from}
      WHERE expired = 0 AND source_id = ?1 AND id > ?2 ORDER BY id LIMIT ?3`,
  );
  return {
    nextBoard: (after: string, prefix: string): string | undefined =>
      (next.get(after || prefix, `${prefix}\uffff`) as { sourceId: string } | undefined)?.sourceId,
    window: (sourceId: string, id: string, size: number): IndexRow[] =>
      window.all(sourceId, id, size) as unknown as IndexRow[],
  };
}

export function createTextNeedFamilyFill(
  database: DatabaseSync,
  inTransaction: (operation: () => void) => void,
  prefixes: readonly string[],
) {
  const cursor = createPassCursor<FamilyCursor>(database, {
    name: 'vacancy-text-need-families',
    version: '1',
    accepts: isCursor,
  });
  const reads = prepareReads(database);
  const rowsOf = prepareNeedRows(database);

  const step = (at: FamilyCursor, prefix: string, size: number) => {
    const inside = at.sourceId.startsWith(prefix);
    const rows = inside ? reads.window(at.sourceId, at.id, size) : [];
    const needing = rowsOf.pick(rows);
    const last = rows.at(-1);
    let next: FamilyCursor;
    if (last && rows.length >= size) next = { ...at, id: last.id };
    else {
      const board = reads.nextBoard(inside ? at.sourceId : '', prefix);
      next = board
        ? { ...at, sourceId: board, id: '' }
        : { done: [...at.done, prefix], sourceId: '', id: '' };
    }
    let queued = 0;
    inTransaction(() => {
      queued = rowsOf.queue(needing);
      cursor.save(next);
    });
    return { next, checked: rows.length, queued };
  };

  return (budgetMs: number = SLICE_BUDGET_MS, windowRows: number = WINDOW_ROWS): TextNeedSlice => {
    const startedAt = performance.now();
    let at = cursor.load() ?? START;
    let checked = 0;
    let queued = 0;
    for (;;) {
      const prefix = prefixes.find((candidate) => !at.done.includes(candidate));
      if (!prefix) return { checked, queued, done: true };
      const result = step(at, prefix, windowRows);
      at = result.next;
      checked += result.checked;
      queued += result.queued;
      if (performance.now() - startedAt >= budgetMs) return { checked, queued, done: false };
    }
  };
}
