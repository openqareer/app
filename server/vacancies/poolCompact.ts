/**
 * B878: укладывает строки `vacancy_pool` вплотную. После пережатия описаний строки укоротились, а
 * страницы остались наполовину пустыми: SQLite сливает их только при удалении строки.
 * Порция одной транзакцией уходит на отрицательный rowid и по одной, по возрастанию, возвращается
 * на прежний; содержимое и rowid не меняются, триггеры удаления и `UPDATE OF payload` молчат.
 * Возврат не по возрастанию таблицу, наоборот, растит. До COMMIT порция сверяется хешем.
 * `OPENQAREER_POOL_COMPACT`: `count` — только счёт, `on` — запись, иначе выключено.
 */
import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';

export type PoolCompactMode = 'off' | 'count' | 'on';

export function poolCompactMode(value: string | undefined): PoolCompactMode {
  return value === 'count' || value === 'on' ? value : 'off';
}

export interface PoolCompactStop {
  readonly reason: 'mismatch' | 'rowid' | 'sqlite' | 'crash' | 'other';
  readonly errcode?: number;
}

export interface PoolCompactState {
  readonly after: number;
  readonly rows: number;
  /** Сколько страниц таблица займёт вплотную; считает только `count`. */
  readonly densePages: number;
  readonly done: boolean;
  /** Остановка до разбора: переживает перезапуск, снимает её запуск с `off`. */
  readonly stopped?: PoolCompactStop;
  /** Проход начат и не отпущен: увидел её новый запуск — прошлый процесс упал (B995). */
  readonly running?: true;
}

export interface PoolCompactStep {
  readonly state: PoolCompactState;
  readonly lockMs: number;
}

export interface PoolCompact {
  state(): PoolCompactState;
  step(rows: number): PoolCompactStep;
  stop(stopped: PoolCompactStop): void;
  /** Обычная остановка службы: следующий запуск продолжит. */
  release(): void;
}

/** Порция откатана, дальше идти нельзя: `mismatch` — не равна себе, `rowid` — в пуле есть rowid ≤ 0. */
export class PoolCompactStopError extends Error {
  constructor(readonly reason: 'mismatch' | 'rowid') {
    super(`pool-compact-${reason}`);
    this.name = 'PoolCompactStopError';
  }
}

const START: PoolCompactState = { after: 0, rows: 0, densePages: 0, done: false };

function isState(value: unknown): value is PoolCompactState {
  const state = value as PoolCompactState | null;
  return (
    typeof state?.after === 'number' &&
    typeof state.rows === 'number' &&
    typeof state.densePages === 'number' &&
    typeof state.done === 'boolean'
  );
}

const PAGE_HEADER = 8;
/** Указатель на ячейку, длина записи, rowid, заголовок записи с типами шести столбцов. */
const ROW_OVERHEAD = 18;

/** Страницы под строки такой длины вплотную, вместе с переполнением (формат файла SQLite, 1.6). */
export function densePages(sizes: readonly number[], pageSize: number): number {
  const room = pageSize - PAGE_HEADER;
  const maxLocal = pageSize - 35;
  const minLocal = Math.floor(((pageSize - 12) * 32) / 255) - 23;
  const perOverflow = pageSize - 4;
  let pages = 0;
  let left = 0;
  for (const size of sizes) {
    const kept = minLocal + ((size - minLocal) % perOverflow);
    const local = size <= maxLocal ? size : kept <= maxLocal ? kept : minLocal;
    pages += Math.ceil((size - local) / perOverflow);
    if (local > left) {
      pages += 1;
      left = room;
    }
    left -= local;
  }
  return pages;
}

function createCounter(database: DatabaseSync) {
  const { page_size: pageSize } = database.prepare('PRAGMA page_size').get() as {
    page_size: number;
  };
  const sizes = database.prepare(
    `SELECT rowid AS row, octet_length(id) + octet_length(source_id) + octet_length(published_at)
        + octet_length(stored_at) + octet_length(payload) + coalesce(octet_length(expired_at), 0) AS size
       FROM vacancy_pool WHERE rowid > ? ORDER BY rowid LIMIT ?`,
  );
  return (state: PoolCompactState, limit: number): PoolCompactState => {
    const rows = sizes.all(state.after, limit) as unknown as { row: number; size: number }[];
    const pages = densePages(
      rows.map(({ size }) => size + ROW_OVERHEAD),
      pageSize,
    );
    return {
      after: rows.at(-1)?.row ?? state.after,
      rows: state.rows + rows.length,
      densePages: state.densePages + pages,
      done: rows.length < limit,
    };
  };
}

function createMover(database: DatabaseSync) {
  const foreign = database.prepare('SELECT 1 FROM vacancy_pool WHERE rowid <= 0 LIMIT 1');
  const window = database.prepare(
    'SELECT rowid AS row FROM vacancy_pool WHERE rowid > ? ORDER BY rowid LIMIT ?',
  );
  const content = database.prepare(
    'SELECT rowid AS "row", * FROM vacancy_pool WHERE rowid > ? AND rowid <= ? ORDER BY rowid',
  );
  const away = database.prepare(
    'UPDATE vacancy_pool SET rowid = -rowid WHERE rowid > ? AND rowid <= ?',
  );
  const back = database.prepare('UPDATE vacancy_pool SET rowid = -rowid WHERE rowid = ?');
  const digest = (after: number, last: number): string =>
    createHash('sha256')
      .update(JSON.stringify(content.all(after, last)))
      .digest('hex');
  return (state: PoolCompactState, limit: number): PoolCompactState => {
    if (foreign.get()) throw new PoolCompactStopError('rowid');
    const rows = (window.all(state.after, limit) as unknown as { row: number }[]).map(
      ({ row }) => row,
    );
    const last = rows.at(-1) ?? state.after;
    const before = digest(state.after, last);
    away.run(state.after, last);
    for (const row of rows) back.run(-row);
    if (digest(state.after, last) !== before) throw new PoolCompactStopError('mismatch');
    return { ...state, after: last, rows: state.rows + rows.length, done: rows.length < limit };
  };
}

const cursorName = (mode: Exclude<PoolCompactMode, 'off'>): string => `pool-compact-${mode}`;

/** Запуск с `off` — знак, что остановку разобрали: место обхода остаётся, отметки уходят. */
export function clearPoolCompactStop(database: DatabaseSync): void {
  const table = "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'maintenance_cursors'";
  if (!database.prepare(table).get()) return;
  const names = [cursorName('count'), cursorName('on')];
  const where = `name IN (?, ?)
    AND coalesce(json_type(value, '$.stopped'), json_type(value, '$.running')) IS NOT NULL`;
  if (!database.prepare(`SELECT 1 FROM maintenance_cursors WHERE ${where}`).get(...names)) return;
  database
    .prepare(
      `UPDATE maintenance_cursors SET value = json_remove(value, '$.stopped', '$.running') WHERE ${where}`,
    )
    .run(...names);
}

export function createPoolCompact(
  database: DatabaseSync,
  mode: Exclude<PoolCompactMode, 'off'>,
): PoolCompact {
  const saved = createPassCursor(database, {
    name: cursorName(mode),
    version: '1',
    accepts: isState,
  });
  const advance = mode === 'on' ? createMover(database) : createCounter(database);
  const count = (rows: number): PoolCompactStep => {
    const state = advance(saved.load() ?? START, rows);
    saved.save(state);
    return { state, lockMs: 0 };
  };
  /** Место обхода ложится в ту же транзакцию, что и порция. */
  const move = (rows: number): PoolCompactStep => {
    database.exec('BEGIN IMMEDIATE');
    const startedAt = performance.now();
    try {
      const { running: _, ...next } = advance(saved.load() ?? START, rows);
      const state: PoolCompactState = next.done ? next : { ...next, running: true };
      saved.save(state);
      database.exec('COMMIT');
      return { state, lockMs: performance.now() - startedAt };
    } catch (error: unknown) {
      // На полном диске SQLite откатывает сам, и второй откат скрыл бы причину.
      if (database.isTransaction) database.exec('ROLLBACK');
      throw error;
    }
  };
  const current = (): PoolCompactState => saved.load() ?? START;
  return {
    state: current,
    stop: (stopped) => {
      const { running: _, ...state } = current();
      saved.save({ ...state, stopped });
    },
    release: () => {
      const { running, ...state } = current();
      if (running) saved.save(state);
    },
    step(rows) {
      const state = current();
      if (state.done || state.stopped) return { state, lockMs: 0 };
      return mode === 'on' ? move(rows) : count(rows);
    },
  };
}
