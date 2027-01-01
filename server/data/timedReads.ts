/**
 * B1000: самое долгое чтение базы за шаг. Один оператор держит снимок, пока не закончится, и на это
 * время сброс WAL не проходит; журнал называет такой оператор, чтобы пик не приписали соседнему шагу.
 */
import type { DatabaseSync, StatementSync } from 'node:sqlite';

export interface LongestRead {
  readonly ms: number;
  readonly at: string;
  /** Начало оператора: по нему видно, какой это запрос. */
  readonly sql: string;
}

const SQL_CHARS = 120;

/** Методы вызываются на самом объекте: у классов node:sqlite они не работают через Proxy. */
function memberOf(target: object, key: string | symbol): unknown {
  const value: unknown = Reflect.get(target, key, target);
  return typeof value === 'function' ? value.bind(target) : value;
}

/** Соединение, которое засекает `all` и `get`; `iterate` не меряется: его время делит читатель. */
export function timeReads(database: DatabaseSync): {
  readonly database: DatabaseSync;
  readonly longest: () => LongestRead | undefined;
} {
  let longest: LongestRead | undefined;
  const timed = (statement: StatementSync, sql: string): StatementSync =>
    new Proxy(statement, {
      get(target, key) {
        const member = memberOf(target, key);
        if ((key !== 'all' && key !== 'get') || typeof member !== 'function') return member;
        return (...params: unknown[]): unknown => {
          const at = new Date().toISOString();
          const started = performance.now();
          try {
            return (member as (...args: unknown[]) => unknown)(...params);
          } finally {
            const ms = Math.round(performance.now() - started);
            if (!longest || ms > longest.ms)
              longest = { ms, at, sql: sql.replace(/\s+/gu, ' ').trim().slice(0, SQL_CHARS) };
          }
        };
      },
    });
  return {
    database: new Proxy(database, {
      get(target, key) {
        if (key === 'prepare') return (sql: string) => timed(target.prepare(sql), sql);
        return memberOf(target, key);
      },
    }),
    longest: () => longest,
  };
}
