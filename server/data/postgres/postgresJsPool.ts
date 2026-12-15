import {
  PgCommitOutcomeUnknownError,
  PgSqlError,
  PgUnavailableError,
  withDeadline,
  type PgParam,
  type PgPool,
  type PgPoolOptions,
  type PgSession,
} from './pgPool';

type SqlTag = {
  unsafe(text: string, params?: unknown[]): PromiseLike<unknown[]> & { cancel(): void };
  begin<T>(body: (tx: SqlTag) => Promise<T>): Promise<T>;
  end(options?: { timeout?: number }): Promise<void>;
};
type PostgresFactory = (url: string, options: Record<string, unknown>) => SqlTag;

interface DriverError {
  readonly code?: string;
  readonly constraint_name?: string;
  readonly message?: string;
}

function normalize(error: unknown): unknown {
  const e = error as DriverError;
  if (typeof e?.code === 'string' && /^[0-9A-Z]{5}$/u.test(e.code)) {
    return new PgSqlError(e.message ?? 'postgres error', e.code, e.constraint_name ?? null, { cause: error });
  }
  return error;
}

/**
 * Адаптер на postgres.js. Драйвер не даёт уничтожить конкретное соединение: по таймауту
 * можно только послать отмену запроса, поэтому он сравнивается с `pg` в тестах (B859).
 * Модуль передаётся снаружи, чтобы одна и та же обвязка проверяла 4.x и 3.x.
 */
export function createPostgresJsPool(factory: PostgresFactory, options: PgPoolOptions): PgPool {
  const sql = factory(joinUrls(options.urls), {
    max: options.max,
    connect_timeout: Math.ceil(options.connectTimeoutMs / 1_000),
    target_session_attrs: 'read-write',
    connection: {
      application_name: options.applicationName,
      statement_timeout: options.statementTimeoutMs,
      lock_timeout: options.lockTimeoutMs,
      idle_in_transaction_session_timeout: options.idleInTransactionTimeoutMs,
    },
  });

  function sessionOn(runner: SqlTag): PgSession {
    return {
      async query<T extends object>(text: string, params: readonly PgParam[] = []): Promise<readonly T[]> {
        const pending = runner.unsafe(text, [...params]);
        try {
          return (await withDeadline(Promise.resolve(pending), options.queryDeadlineMs)) as T[];
        } catch (error) {
          cancelQuietly(pending);
          throw normalize(error);
        }
      },
    };
  }

  return {
    query: (text, params) => sessionOn(sql).query(text, params),
    async transaction<T>(body: (tx: PgSession) => Promise<T>): Promise<T> {
      let bodyDone = false;
      try {
        return await sql.begin(async (tx) => {
          const result = await body(sessionOn(tx));
          bodyDone = true;
          return result;
        });
      } catch (error) {
        if (bodyDone && !(error instanceof PgSqlError)) throw new PgCommitOutcomeUnknownError({ cause: error });
        const e = normalize(error);
        if (!(e instanceof PgSqlError) && !bodyDone && isConnectError(error)) {
          throw new PgUnavailableError('postgres is unreachable', { cause: error });
        }
        throw e;
      }
    },
    async end(): Promise<void> {
      await sql.end({ timeout: 1 });
    },
  };
}

function isConnectError(error: unknown): boolean {
  const code = (error as DriverError)?.code ?? '';
  return code === 'CONNECT_TIMEOUT' || code === 'ECONNREFUSED' || code === 'ECONNRESET';
}

/** postgres.js принимает несколько узлов в одном адресе: `postgres://user:pass@h1:5432,h2:5432/db`. */
function joinUrls(urls: readonly string[]): string {
  const first = new URL(urls[0]!);
  const hosts = urls.map((url) => new URL(url).host).join(',');
  const credentials = first.username
    ? `${first.username}${first.password ? `:${first.password}` : ''}@`
    : '';
  return `${first.protocol}//${credentials}${hosts}${first.pathname}${first.search}`;
}

function cancelQuietly(pending: { cancel(): void }): void {
  try {
    pending.cancel();
  } catch {
    // Соединение уже закрыто: отменять нечего.
  }
}
