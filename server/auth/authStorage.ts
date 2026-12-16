import type { ServerConfig } from '../config';
import { usersPostgresPoolFor } from '../data/postgres/usersPostgresPool';
import type { PgPool } from '../data/postgres/pgPool';
import type { AccountOpsStore } from './accountOpsStore';
import type { AdminAccessPersistence } from './adminAccessStore';
import type { AdminUserPersistence } from './adminUserStore';
import type { EmailVerificationStore } from './emailVerificationStore';
import type { LimitStore } from './limitStore';
import { PostgresAccountOpsStore } from './postgres/postgresAccountOpsStore';
import { PostgresAdminAccessPersistence } from './postgres/postgresAdminAccessPersistence';
import { PostgresAdminUserPersistence } from './postgres/postgresAdminUserPersistence';
import { PostgresEmailVerificationStore } from './postgres/postgresEmailVerificationStore';
import { PostgresLimitStore } from './postgres/postgresLimitStore';
import { PostgresUserAccountStore } from './postgres/postgresUserAccountStore';
import type { UserAccountStore } from './userAccountStore';

const LIMIT_PURGE_INTERVAL_MS = 5 * 60 * 1_000;

/**
 * Все хранилища входа одним набором (B859). Набор целиком либо SQLite на соединении службы входа
 * (по умолчанию, прод), либо целиком PostgreSQL: смешать нельзя, поэтому половинных записей в двух
 * базах не бывает.
 */
export interface AuthStorage {
  readonly limitStore: LimitStore;
  readonly accountStore: UserAccountStore;
  readonly accountOps: AccountOpsStore;
  readonly adminUsers: AdminUserPersistence;
  readonly adminAccess: AdminAccessPersistence;
  readonly emailVerificationStore: EmailVerificationStore;
  /** Фоновая уборка счётчиков лимитов. */
  readonly purge: { start(): void; stop(): void };
}

export function createPostgresAuthStorage(pool: PgPool, limitKeySecret: Buffer): AuthStorage {
  const limits = new PostgresLimitStore(pool, limitKeySecret);
  let timer: NodeJS.Timeout | undefined;
  return {
    limitStore: limits,
    accountStore: new PostgresUserAccountStore(pool, limits),
    accountOps: new PostgresAccountOpsStore(pool),
    adminUsers: new PostgresAdminUserPersistence(pool),
    adminAccess: new PostgresAdminAccessPersistence(pool),
    emailVerificationStore: new PostgresEmailVerificationStore(pool),
    purge: {
      start: () => {
        timer ??= setInterval(() => void limits.purgeExpired().catch(() => undefined), LIMIT_PURGE_INTERVAL_MS);
        timer.unref();
      },
      stop: () => {
        if (timer) clearInterval(timer);
        timer = undefined;
      },
    },
  };
}

/** Только код ошибки: текст драйвера может содержать хост и имя пользователя. */
function errorCodeOf(cause: unknown): string {
  const code = (cause as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : cause instanceof Error ? cause.name : 'неизвестно';
}

export class UsersDatabaseUnavailableError extends Error {
  constructor(cause: unknown) {
    super(
      'OPENQAREER_USERS_DB=postgres, но база пользователей PostgreSQL недоступна: сервер не запускается, ' +
        `возврата на SQLite нет. Причина: ${errorCodeOf(cause)}`,
    );
    this.name = 'UsersDatabaseUnavailableError';
  }
}

/**
 * Набор хранилищ по флагу `OPENQAREER_USERS_DB`. Без флага — `undefined`: вход остаётся на SQLite.
 * С флагом сразу проверяет соединение и схему: при недоступной PostgreSQL бросает ошибку, и сервер
 * не стартует; тихого возврата на SQLite нет.
 */
export async function authStorageFor(config: ServerConfig, limitKeySecret: Buffer): Promise<AuthStorage | undefined> {
  const pool = usersPostgresPoolFor(config);
  if (!pool) return undefined;
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    throw new UsersDatabaseUnavailableError(error);
  }
  return createPostgresAuthStorage(pool, limitKeySecret);
}
