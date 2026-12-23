import { DatabaseSync, StatementSync } from 'node:sqlite';
import type { StatementTally } from './sqliteStatementTally';
import { callerFrames } from './sqliteWriteHolds';

/** Стоянку от секунды пишет проба цикла — тот же порог. */
export const SLOW_STATEMENT_MS = 1_000;
const SQL_HEAD_CHARS = 200;
/** Комментарии разбираются вместе с литералами: апостроф в комментарии сдвигал бы пары кавычек. */
const SQL_TOKEN = /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'/gu;

export interface SlowStatement {
  readonly ms: number;
  readonly method: 'run' | 'get' | 'all' | 'iterate' | 'exec';
  /** Начало текста запроса; значения из текста вырезаны, параметры в него не входят. */
  readonly sql: string;
  readonly frames: readonly string[];
}

type Method = SlowStatement['method'];
type Call = (this: unknown, ...args: unknown[]) => unknown;

/** Литерал может быть чужими данными; путь JSON (`'$.status'`) нужен, чтобы узнать запрос. */
function sqlHead(sql: string): string {
  return sql
    .replace(SQL_TOKEN, (token) => {
      if (!token.startsWith("'")) return ' ';
      return token.startsWith("'$.") ? token : "'?'";
    })
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, SQL_HEAD_CHARS);
}

function slowReporter(
  onSlow: (statement: SlowStatement) => void,
  thresholdMs: number,
  tally?: StatementTally,
) {
  return function measured<T>(method: Method, sql: () => string, call: () => T): T {
    const startedAt = performance.now();
    try {
      return call();
    } finally {
      const ms = performance.now() - startedAt;
      tally?.record(sql(), ms);
      if (ms >= thresholdMs) {
        onSlow({ ms: Math.round(ms), method, sql: sqlHead(sql()), frames: callerFrames() });
      }
    }
  };
}

/**
 * B761: стоянки обслуживания по 13–15 минут не оставили ни строки — ни шага, ни запроса.
 * Синхронный запрос `node:sqlite` держит цикл целиком, поэтому каждый вызов от порога
 * называется сам. Ставится только в процессе обслуживания; стоит два чтения часов.
 */
export function watchSlowStatements(
  onSlow: (statement: SlowStatement) => void,
  thresholdMs: number = SLOW_STATEMENT_MS,
  tally?: StatementTally,
): () => void {
  const statement = StatementSync.prototype;
  const database = DatabaseSync.prototype;
  const { run, get, all, iterate } = statement;
  const { exec } = database;
  const measured = slowReporter(onSlow, thresholdMs, tally);
  const timed = (method: Method, original: unknown) =>
    function (this: StatementSync, ...args: unknown[]) {
      return measured(
        method,
        () => this.sourceSQL,
        () => (original as Call).apply(this, args),
      );
    };

  statement.run = timed('run', run) as StatementSync['run'];
  statement.get = timed('get', get) as StatementSync['get'];
  statement.all = timed('all', all) as StatementSync['all'];
  // Курсор работает на каждом шаге: сортировка без индекса целиком уходит в первый `next`.
  statement.iterate = function (this: StatementSync, ...args: unknown[]) {
    const cursor = (iterate as unknown as Call).apply(this, args) as Iterator<unknown>;
    const next = cursor.next;
    const sql = () => this.sourceSQL;
    cursor.next = () => measured('iterate', sql, () => next.call(cursor));
    return cursor;
  } as unknown as StatementSync['iterate'];
  database.exec = function (this: DatabaseSync, sql: string): void {
    measured(
      'exec',
      () => sql,
      () => exec.call(this, sql),
    );
  };

  return () => {
    Object.assign(statement, { run, get, all, iterate });
    Object.assign(database, { exec });
  };
}
