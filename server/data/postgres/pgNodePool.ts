import { Pool, type PoolClient } from 'pg';
import {
  PgCommitOutcomeUnknownError,
  PgSqlError,
  PgUnavailableError,
  poisonsConnection,
  withDeadline,
  type PgParam,
  type PgPool,
  type PgPoolOptions,
  type PgSession,
} from './pgPool';

interface DriverError {
  readonly code?: string;
  readonly constraint?: string;
  readonly message?: string;
}

function normalize(error: unknown): unknown {
  const e = error as DriverError;
  // Пятизначный SQLSTATE; сетевые коды (ECONNRESET) остаются как есть и считаются обрывом.
  if (typeof e?.code === 'string' && /^[0-9A-Z]{5}$/u.test(e.code)) {
    return new PgSqlError(e.message ?? 'postgres error', e.code, e.constraint ?? null, { cause: error });
  }
  return error;
}

/** Адаптер на `pg` (node-postgres): каждое соединение берётся из пула явно и при сбое уничтожается. */
export function createPgNodePool(options: PgPoolOptions): PgPool {
  const pools = options.urls.map(
    (connectionString) =>
      new Pool({
        connectionString,
        max: options.max,
        connectionTimeoutMillis: options.connectTimeoutMs,
        statement_timeout: options.statementTimeoutMs,
        lock_timeout: options.lockTimeoutMs,
        idle_in_transaction_session_timeout: options.idleInTransactionTimeoutMs,
        query_timeout: options.queryDeadlineMs,
        application_name: options.applicationName,
      }),
  );
  for (const pool of pools) pool.on('error', () => undefined); // обрыв простаивающего соединения
  const verifiedPrimary = new WeakSet<PoolClient>();
  let preferred = 0;

  async function acquire(): Promise<PoolClient> {
    let lastError: unknown = null;
    for (let step = 0; step < pools.length; step += 1) {
      const index = (preferred + step) % pools.length;
      let client: PoolClient;
      try {
        client = await pools[index]!.connect();
      } catch (error) {
        lastError = error;
        continue;
      }
      try {
        if (!verifiedPrimary.has(client)) {
          const rows = await withDeadline(
            client.query<{ standby: boolean }>('SELECT pg_is_in_recovery() AS standby'),
            options.connectTimeoutMs,
          );
          if (rows.rows[0]?.standby) {
            client.release(true);
            lastError = new Error('node is in recovery (not primary)');
            continue;
          }
          verifiedPrimary.add(client);
        }
        preferred = index;
        return client;
      } catch (error) {
        client.release(true);
        lastError = error;
      }
    }
    throw new PgUnavailableError('no primary postgres node is reachable', { cause: lastError });
  }

  function sessionOn(client: PoolClient): PgSession {
    return {
      async query<T extends object>(text: string, params: readonly PgParam[] = []): Promise<readonly T[]> {
        try {
          const result = await withDeadline(
            client.query<T>(text, params as PgParam[]),
            options.queryDeadlineMs,
          );
          return result.rows;
        } catch (error) {
          throw normalize(error);
        }
      },
    };
  }

  return {
    async query<T extends object>(text: string, params?: readonly PgParam[]): Promise<readonly T[]> {
      const client = await acquire();
      try {
        const rows = await sessionOn(client).query<T>(text, params);
        client.release();
        return rows;
      } catch (error) {
        client.release(poisonsConnection(error) ? true : undefined);
        throw error;
      }
    },

    async transaction<T>(body: (tx: PgSession) => Promise<T>): Promise<T> {
      const client = await acquire();
      const session = sessionOn(client);
      let destroy = false;
      try {
        await session.query('BEGIN');
        const result = await body(session);
        try {
          await session.query('COMMIT');
        } catch (error) {
          // Исход неизвестен только если COMMIT ушёл, а ответа нет; ошибка SQL значит «откатилось».
          if (error instanceof PgSqlError && !poisonsConnection(error)) throw error;
          destroy = true;
          throw new PgCommitOutcomeUnknownError({ cause: error });
        }
        return result;
      } catch (error) {
        if (error instanceof PgCommitOutcomeUnknownError) throw error;
        if (poisonsConnection(error)) {
          destroy = true;
        } else {
          try {
            await session.query('ROLLBACK');
          } catch {
            destroy = true;
          }
        }
        throw error;
      } finally {
        client.release(destroy ? true : undefined);
      }
    },

    async end(): Promise<void> {
      await Promise.all(pools.map((pool) => pool.end()));
    },
  };
}
