import { PostgresPasskeyPersistence } from '../auth/postgres/postgresPasskeyPersistence';
import { PasskeyStore } from '../auth/passkeyStore';
import { SqlitePasskeyPersistence } from '../auth/sqlitePasskeyPersistence';
import { usersPostgresPoolFor } from '../data/postgres/usersPostgresPool';
import type { RouteDeps } from './deps';

const stores = new WeakMap<RouteDeps['config'], PasskeyStore>();

/** Одно хранилище ключей на конфигурацию приложения; закрывается вместе с ним. */
export function passkeyStoreFor(deps: Pick<RouteDeps, 'config'>): PasskeyStore {
  const existing = stores.get(deps.config);
  if (existing) return existing;
  const pool = usersPostgresPoolFor(deps.config);
  const store = new PasskeyStore(
    pool ? new PostgresPasskeyPersistence(pool) : new SqlitePasskeyPersistence(deps.config.databasePath),
  );
  stores.set(deps.config, store);
  return store;
}

export async function closePasskeyStoreFor(deps: Pick<RouteDeps, 'config'>): Promise<void> {
  const store = stores.get(deps.config);
  stores.delete(deps.config);
  await store?.close();
}
