import { statSync } from 'node:fs';
import type { DatabaseSync, SQLInputValue, StatementSync } from 'node:sqlite';

/**
 * B776: длинное чтение — окнами по rowid, каждое окно отдельным коротким
 * оператором. Снимок читателя живёт одно окно (~1 с), а не весь проход:
 * landingWrite 23.11 держал один снимок 556 с, контрольная точка не проходила,
 * WAL вырос до 4,6 ГБ (замер на проде: подсчёт пула 137 с, зарплаты 30 с на
 * 20 тыс. строк). Между окнами — сверка размера WAL и короткий зазор.
 */
/**
 * B927, прод 22–23.12: сверяется размер файла WAL, а он не уменьшается после контрольной точки.
 * В обычный день там 1,2–2,5 ГБ при нескольких мегабайтах несведённого, и порог 1 ГБ четыре раза
 * подряд обрывал пересчёт сводки. 4 ГБ ещё берегут диск (свободно 15 ГБ).
 */
export const WAL_LIMIT_MB = 4096;
const TARGET_WINDOW_MS = 1_000;
const FIRST_WINDOW_ROWS = 2_000;
const MIN_WINDOW_ROWS = 100;
const MAX_WINDOW_ROWS = 100_000;
const WINDOW_GAP_MS = 10;

export class WalLimitError extends Error {
  constructor(readonly walMb: number) {
    super(`heavy read stopped: WAL ${walMb} MB over ${WAL_LIMIT_MB} MB`);
    this.name = 'WalLimitError';
  }
}

/** Одно прочитанное окно: сколько длилось и где лежит, чтобы журнал назвал дорогой участок. */
export interface WindowRead {
  readonly ms: number;
  /** Зазор перед окном. */
  readonly gapMs: number;
  readonly startedAtMs: number;
  readonly table: string;
  /** Окно читает rowid больше `after` и не больше `after + rows`. */
  readonly after: number;
  readonly rows: number;
}

export interface WindowedReadOptions {
  /** Бросает, когда чтение надо прервать; по умолчанию — WAL больше `WAL_LIMIT_MB`. */
  readonly guard?: () => void;
  readonly pause?: () => void;
  readonly targetMs?: number;
  readonly firstRows?: number;
  /** Предел порции, когда строки дорогие и разросшееся окно не успевает сжаться. */
  readonly maxRows?: number;
  readonly onWindow?: (window: WindowRead) => void;
}

export interface WindowedQuery {
  readonly table: string;
  /** Оператор с первыми двумя параметрами `rowid > ? AND rowid <= ?`. */
  readonly sql: string;
  readonly params?: readonly SQLInputValue[];
}

/** Сверка WAL рядом с файлом базы; для базы в памяти — ничего. */
export function walLimitGuard(path: string | null, limitMb = WAL_LIMIT_MB): () => void {
  if (!path) return () => undefined;
  return () => {
    let bytes = 0;
    try {
      bytes = statSync(`${path}-wal`).size;
    } catch {
      return; // нет файла WAL — нечему расти
    }
    const walMb = Math.round((bytes / 1_048_576) * 10) / 10;
    if (walMb > limitMb) throw new WalLimitError(walMb);
  };
}

const gapCell = new Int32Array(new SharedArrayBuffer(4));

function sleepGap(): void {
  Atomics.wait(gapCell, 0, 0, WINDOW_GAP_MS);
}

/** Следующий размер окна: держит одно окно около `targetMs`. */
export function nextWindowRows(
  rows: number,
  ms: number,
  targetMs: number,
  maxRows = MAX_WINDOW_ROWS,
): number {
  if (ms > targetMs) return Math.max(MIN_WINDOW_ROWS, Math.floor(rows / 2));
  if (ms < targetMs / 4) return Math.min(maxRows, rows * 2);
  return rows;
}

function maxRowid(database: DatabaseSync, table: string): number {
  const row = database.prepare(`SELECT coalesce(max(rowid), 0) AS top FROM ${table}`).get() as {
    top: number | bigint;
  };
  return Number(row.top);
}

/** Читает всю таблицу окнами rowid; `onRows` получает строки каждого окна, когда снимок отпущен. */
export function readInWindows<T>(
  database: DatabaseSync,
  query: WindowedQuery,
  onRows: (rows: readonly T[]) => void,
  options: WindowedReadOptions = {},
): number {
  return walkWindows(database, query, options, (statement, params) => {
    const found = statement.all(...params) as unknown as T[];
    return () => onRows(found);
  });
}

/**
 * B1000: то же, но строки приходят по одной внутри окна, и массив порции в памяти не копится.
 * Время `onRow` входит в окно, поэтому обработчик должен быть коротким.
 */
export function streamInWindows<T>(
  database: DatabaseSync,
  query: WindowedQuery,
  onRow: (row: T) => void,
  options: WindowedReadOptions = {},
): number {
  return walkWindows(database, query, options, (statement, params) => {
    for (const row of statement.iterate(...params)) onRow(row as T);
    return () => undefined;
  });
}

/** `read` читает окно; то, что он вернул, выполняется уже после замера. */
function walkWindows(
  database: DatabaseSync,
  query: WindowedQuery,
  options: WindowedReadOptions,
  read: (statement: StatementSync, params: SQLInputValue[]) => () => void,
): number {
  const guard = options.guard ?? walLimitGuard(database.location());
  const pause = options.pause ?? sleepGap;
  const targetMs = options.targetMs ?? TARGET_WINDOW_MS;
  const statement = database.prepare(query.sql);
  const top = maxRowid(database, query.table);
  const maxRows = options.maxRows ?? MAX_WINDOW_ROWS;
  const firstRows = options.firstRows ?? FIRST_WINDOW_ROWS;
  let rows = options.maxRows ? Math.min(options.maxRows, firstRows) : firstRows;
  let after = 0;
  let windows = 0;
  while (after < top) {
    const gapAt = performance.now();
    if (windows > 0) pause();
    const gapMs = performance.now() - gapAt;
    guard();
    const upTo = Math.min(top, after + rows);
    const startedAtMs = Date.now();
    const startedAt = performance.now();
    const finish = read(statement, [after, upTo, ...(query.params ?? [])]);
    const ms = performance.now() - startedAt;
    options.onWindow?.({ ms, gapMs, startedAtMs, table: query.table, after, rows: upTo - after });
    rows = nextWindowRows(rows, ms, targetMs, maxRows);
    finish();
    after = upTo;
    windows += 1;
  }
  return windows;
}
