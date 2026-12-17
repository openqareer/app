import type { ServerConfig } from '../config';
import { usersPostgresPoolFor } from '../data/postgres/usersPostgresPool';
import { type BillingStore, sqliteBillingStore } from './billingStore';
import { postgresBillingStore } from './postgres/postgresBillingStore';
import type { SqliteBillingRepository } from './sqliteBillingRepository';

/** Деньги живут там же, где пользователи: тот же выключатель `OPENQAREER_USERS_DB`, отката на SQLite нет. */
export function billingStoreFor(
  config: ServerConfig,
  repository: SqliteBillingRepository | undefined,
): BillingStore | undefined {
  const pool = usersPostgresPoolFor(config);
  if (pool) return postgresBillingStore(pool);
  return repository && sqliteBillingStore(repository);
}
