import type { ServerConfig } from '../../config';
import { migrateAccountSchemaPg } from '../../auth/postgres/pgAccountSchema';
import { createPgNodePool } from './pgNodePool';
import { DEFAULT_PG_LIMITS, type PgPool, type PgSession } from './pgPool';

const pools = new WeakMap<ServerConfig, PgPool>();

/**
 * B859: пул базы пользователей, только если включён флаг `OPENQAREER_USERS_DB=postgres`.
 * Соединение и миграции схемы — при первом запросе, не при запуске; без флага возвращает `null`
 * и прод остаётся на SQLite.
 */
export function usersPostgresPoolFor(config: ServerConfig): PgPool | null {
  const choice = config.usersDatabase;
  if (choice?.kind !== 'postgres') return null;
  const existing = pools.get(config);
  if (existing) return existing;
  let ready: Promise<PgPool> | null = null;
  const open = (): Promise<PgPool> => {
    ready ??= (async () => {
      const pool = createPgNodePool({ ...DEFAULT_PG_LIMITS, urls: choice.urls, applicationName: 'openqareer-users' });
      await migrateAccountSchemaPg(pool);
      return pool;
    })().catch((error: unknown) => {
      ready = null; // Один сбой соединения не ломает вход до перезапуска.
      throw error;
    });
    return ready;
  };
  const deferred: PgPool = {
    query: async (text, params) => (await open()).query(text, params),
    transaction: async <T>(body: (tx: PgSession) => Promise<T>) => (await open()).transaction(body),
    end: async () => {
      if (ready) await (await ready).end();
      pools.delete(config);
    },
  };
  pools.set(config, deferred);
  return deferred;
}
