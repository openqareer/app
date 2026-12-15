import { Pool, type PoolClient } from 'pg';
import {
  PgCommitOutcomeUnknownError,
  PgSqlError,
  PgTransactionRolledBackError,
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

function sessionOn(client: PoolClient, deadlineMs: number): PgSession {
  return {
    async query<T extends object>(text: string, params: readonly PgParam[] = []): Promise<readonly T[]> {
      try {
        return (await withDeadline(client.query<T>(text, params as PgParam[]), deadlineMs)).rows;
      } catch (error) {
        throw normalize(error);
      }
    },
  };
}

/** Адаптер на `pg` (node-postgres): каждое соединение берётся из пула явно и при сбое уничтожается. */
class PgNodePool implements PgPool {
  private readonly pools: Pool[];
  private readonly verifiedPrimary = new WeakSet<PoolClient>();
  private preferred = 0;

  constructor(private readonly options: PgPoolOptions) {
    this.pools = options.urls.map(
      (connectionString) =>
        new Pool({
          connectionString,
          max: options.max,
          connectionTimeoutMillis: options.connectTimeoutMs,
          statement_timeout: options.statementTimeoutMs,
          lock_timeout: options.lockTimeoutMs,
          idle_in_transaction_session_timeout: options.idleInTransactionTimeoutMs,
          // Запасной предел драйвера; первым срабатывает собственный предел вокруг запроса.
          query_timeout: options.queryDeadlineMs + 1_000,
          application_name: options.applicationName,
        }),
    );
    for (const pool of this.pools) {
      pool.on('error', () => undefined); // обрыв простаивающего соединения
      // Без обработчика обрыв выданного соединения (сервер убил его по idle_in_transaction) валит процесс.
      pool.on('connect', (client) => client.on('error', () => undefined));
    }
  }

  private async acquire(): Promise<PoolClient> {
    let lastError: unknown = null;
    for (let step = 0; step < this.pools.length; step += 1) {
      const index = (this.preferred + step) % this.pools.length;
      let client: PoolClient;
      try {
        client = await this.pools[index]!.connect();
      } catch (error) {
        lastError = error;
        continue;
      }
      try {
        if (await this.isPrimary(client)) {
          this.preferred = index;
          return client;
        }
        client.release(true);
        lastError = new Error('node is in recovery (not primary)');
      } catch (error) {
        client.release(true);
        lastError = error;
      }
    }
    throw new PgUnavailableError('no primary postgres node is reachable', { cause: lastError });
  }

  /** Проверка один раз на соединение: живое соединение с основным остаётся основным до обрыва. */
  private async isPrimary(client: PoolClient): Promise<boolean> {
    if (this.verifiedPrimary.has(client)) return true;
    const result = await withDeadline(
      client.query<{ standby: boolean }>('SELECT pg_is_in_recovery() AS standby'),
      this.options.connectTimeoutMs,
    );
    if (result.rows[0]?.standby) return false;
    this.verifiedPrimary.add(client);
    return true;
  }

  async query<T extends object>(text: string, params?: readonly PgParam[]): Promise<readonly T[]> {
    const client = await this.acquire();
    try {
      const rows = await sessionOn(client, this.options.queryDeadlineMs).query<T>(text, params);
      client.release();
      return rows;
    } catch (error) {
      client.release(poisonsConnection(error) ? true : undefined);
      throw error;
    }
  }

  async transaction<T>(body: (tx: PgSession) => Promise<T>): Promise<T> {
    const client = await this.acquire();
    const session = sessionOn(client, this.options.queryDeadlineMs);
    let destroy = false;
    try {
      await session.query('BEGIN');
      const result = await body(session);
      await commit(client, this.options.queryDeadlineMs).catch((error: unknown) => {
        destroy = !(error instanceof PgSqlError || error instanceof PgTransactionRolledBackError);
        throw error;
      });
      return result;
    } catch (error) {
      if (error instanceof PgCommitOutcomeUnknownError) {
        destroy = true;
        throw error;
      }
      if (destroy || poisonsConnection(error)) {
        destroy = true;
      } else {
        await session.query('ROLLBACK').catch(() => {
          destroy = true;
        });
      }
      throw error;
    } finally {
      client.release(destroy ? true : undefined);
    }
  }

  async end(): Promise<void> {
    await Promise.all(this.pools.map((pool) => pool.end()));
  }
}

/**
 * Ошибка SQL на COMMIT значит «откатилось»; обрыв без ответа — исход неизвестен. Если тело
 * транзакции проглотило ошибку SQL, сервер на COMMIT оборванной транзакции отвечает тегом
 * ROLLBACK без ошибки: это тоже откат, и сообщать об успехе нельзя.
 */
async function commit(client: PoolClient, deadlineMs: number): Promise<void> {
  try {
    const result = await withDeadline(client.query('COMMIT'), deadlineMs);
    if (result.command !== 'COMMIT') throw new PgTransactionRolledBackError(result.command);
  } catch (error) {
    if (error instanceof PgTransactionRolledBackError) throw error;
    const sql = normalize(error);
    if (sql instanceof PgSqlError && !poisonsConnection(sql)) throw sql;
    throw new PgCommitOutcomeUnknownError({ cause: error });
  }
}

export function createPgNodePool(options: PgPoolOptions): PgPool {
  return new PgNodePool(options);
}
