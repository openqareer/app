/**
 * B886: очередь «текст нужен» для площадок, чтец которых появился после начала общего прохода.
 * Общий проход идёт от свежих строк к старым и пройденное не повторяет, а повторный опрос доски
 * ставит её вакансии сам, но доходит до неё за недели (замер 22.12: у Paylocity медиана 11 суток).
 * Проход идёт по доскам площадки через индекс источника; место хранится в `maintenance_cursors`.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { prepareNeedRows, type Checked, type IndexRow, type TextNeedSlice } from './textNeedQueue';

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

const nextPrefix = (prefixes: readonly string[], at: FamilyCursor): string | undefined =>
  prefixes.find((prefix) => !at.done.includes(prefix));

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

  /** Чтение одной порции доски и место после неё; запись — в конце вызова. */
  const step = (at: FamilyCursor, prefix: string, size: number) => {
    const inside = at.sourceId.startsWith(prefix);
    const rows = inside ? reads.window(at.sourceId, at.id, size) : [];
    const last = rows.at(-1);
    if (last && rows.length >= size) return { rows, next: { ...at, id: last.id } };
    const board = reads.nextBoard(inside ? at.sourceId : '', prefix);
    const next = board
      ? { ...at, sourceId: board, id: '' }
      : { done: [...at.done, prefix], sourceId: '', id: '' };
    return { rows, next };
  };

  /** Досок десятки тысяч, и почти все малы: их строки и место пишутся одной короткой записью. */
  return (budgetMs: number = SLICE_BUDGET_MS, windowRows: number = WINDOW_ROWS): TextNeedSlice => {
    const startedAt = performance.now();
    const loaded = cursor.load() ?? START;
    let at = loaded;
    let checked = 0;
    let needing: readonly Checked[] = [];
    let prefix = nextPrefix(prefixes, at);
    while (prefix) {
      const read = step(at, prefix, windowRows);
      at = read.next;
      checked += read.rows.length;
      needing = [...needing, ...rowsOf.pick(read.rows)];
      prefix = nextPrefix(prefixes, at);
      if (performance.now() - startedAt >= budgetMs || needing.length >= windowRows) break;
    }
    if (at === loaded) return { checked: 0, queued: 0, done: true };
    let queued = 0;
    inTransaction(() => {
      queued = rowsOf.queue(needing);
      cursor.save(at);
    });
    return { checked, queued, done: !prefix };
  };
}
