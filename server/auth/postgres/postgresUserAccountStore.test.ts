import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { createPgLiteTestPool } from '../../data/postgres/pgLiteTestPool';
import { createPgNodePool } from '../../data/postgres/pgNodePool';
import { DEFAULT_PG_LIMITS, type PgPool } from '../../data/postgres/pgPool';
import { describeLimitStoreContract } from '../limitStore.contract';
import { describeUserAccountStoreContract } from '../userAccountStore.contract';
import { migrateAccountSchemaPg } from './pgAccountSchema';
import { PostgresLimitStore } from './postgresLimitStore';
import { AdminAccessStore } from '../adminAccessStore';
import { describeAdminAccessContract } from '../adminAccessStore.contract';
import { PostgresAdminAccessPersistence } from './postgresAdminAccessPersistence';
import { describeEmailVerificationContract } from '../emailVerificationStore.contract';
import { PostgresEmailVerificationStore } from './postgresEmailVerificationStore';
import { describeAccountOpsContract } from '../accountOpsStore.contract';
import { PostgresAccountOpsStore } from './postgresAccountOpsStore';
import { AdminUserStore } from '../adminUserStore';
import { describeAdminUserContract } from '../adminUserStore.contract';
import { PostgresAdminUserPersistence } from './postgresAdminUserPersistence';
import { PasskeyStore } from '../passkeyStore';
import { describePasskeyContract } from '../passkeyStore.contract';
import { PostgresPasskeyPersistence } from './postgresPasskeyPersistence';
import { PostgresTwoFactorPersistence } from './postgresTwoFactorPersistence';
import { TwoFactorStore } from '../twoFactorStore';
import { describeTwoFactorContract } from '../twoFactorStore.contract';
import { FIND_BY_EMAIL_SQL, PostgresUserAccountStore } from './postgresUserAccountStore';

/** Один контрактный набор на обеих базах. В CI — настоящий PostgreSQL 16, без `OQ_TEST_POSTGRES_URL` — PGlite. */
const URL_UNDER_TEST = process.env.OQ_TEST_POSTGRES_URL;
const SECRET = Buffer.alloc(32, 5);
const pools: PgPool[] = [];

/** Пул живёт один тест: иначе соединения копятся до конца файла и упираемся в max_connections сервера (53300). */
const CONNECTIONS_PER_TEST_POOL = 3;

afterEach(async () => {
  await Promise.allSettled(pools.splice(0).map((pool) => pool.end()));
});

afterAll(async () => {
  if (lite) await (await lite).close();
});

let lite: Promise<PGlite> | null = null;

async function freshPool(): Promise<PgPool> {
  const schema = `t_${randomBytes(5).toString('hex')}`;
  if (!URL_UNDER_TEST) {
    // Локально: PostgreSQL в процессе, один экземпляр на файл, своя схема на каждый набор.
    lite ??= PGlite.create();
    const db = await lite;
    await db.exec(`CREATE SCHEMA ${schema}; SET search_path TO ${schema};`);
    const pool = createPgLiteTestPool(db);
    await migrateAccountSchemaPg(pool);
    return pool;
  }
  // В CI: настоящий сервер, свои схема и соединения на каждый набор.
  const admin = createPgNodePool({ ...DEFAULT_PG_LIMITS, urls: [URL_UNDER_TEST], max: 1 });
  await admin.query(`CREATE SCHEMA ${schema}`);
  await admin.end();
  const url = new URL(URL_UNDER_TEST);
  url.searchParams.set('options', `-c search_path=${schema}`);
  const pool = createPgNodePool({ ...DEFAULT_PG_LIMITS, urls: [url.toString()], max: CONNECTIONS_PER_TEST_POOL });
  pools.push(pool);
  await migrateAccountSchemaPg(pool);
  return pool;
}

describe('PostgreSQL: хранилища пользователей', () => {
  describeUserAccountStoreContract('PostgreSQL', async () => {
    const pool = await freshPool();
    const store = new PostgresUserAccountStore(pool, new PostgresLimitStore(pool, SECRET));
    return {
      store,
      createCandidateId: async () => {
        const id = randomUUID();
        const now = new Date().toISOString();
        await pool.query(
          `INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
           VALUES ($1, $2, 'synthetic', 'ru-RU', $3, $3)`,
          [id, randomUUID(), now],
        );
        return id;
      },
      close: async () => undefined,
    };
  });

  describeTwoFactorContract('PostgreSQL', async () => {
    const pool = await freshPool();
    for (const id of ['u1', 'u2']) {
      await pool.query(
        `INSERT INTO users (id, username, role, password_salt, password_hash, is_test, created_at, updated_at)
         VALUES ($1, $1, 'admin', 's', 'h', 0, 'now', 'now')`,
        [id],
      );
    }
    return {
      store: new TwoFactorStore(new PostgresTwoFactorPersistence(pool), SECRET),
      rawDump: async () =>
        JSON.stringify([
          await pool.query('SELECT * FROM user_two_factor'),
          await pool.query('SELECT * FROM user_two_factor_backup_codes'),
          await pool.query('SELECT * FROM two_factor_login_challenges'),
        ]),
    };
  });

  describeAdminAccessContract('PostgreSQL', async () => {
    const pool = await freshPool();
    return {
      store: new AdminAccessStore(new PostgresAdminAccessPersistence(pool)),
      addUser: async (seed) => {
        const isPartner = seed.role === 'CareerPartner';
        const candidateId = seed.role === 'candidate' ? `cand-id-${seed.id}` : null;
        if (candidateId) {
          await pool.query(
            `INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
             VALUES ($1, $1, 'synthetic', 'ru-RU', 'now', 'now')`,
            [candidateId],
          );
        }
        await pool.query(
          `INSERT INTO users (id, username, role, role_override, password_salt, password_hash, is_test, created_at, updated_at,
                              blocked_at, candidate_id, display_name)
           VALUES ($1, $2, $3, $4, 's', 'h', 0, 'now', 'now', $5, $6, $2)`,
          [
            seed.id,
            seed.username,
            seed.role === 'candidate' ? 'candidate' : 'admin',
            isPartner ? 'CareerPartner' : null,
            seed.blocked ? '2026-11-01T00:00:00.000Z' : null,
            candidateId,
          ],
        );
      },
      blockUser: async (userId) => {
        await pool.query("UPDATE users SET blocked_at = '2026-12-16T00:00:00.000Z' WHERE id = $1", [userId]);
      },
      auditActions: async () => (await pool.query<{ action: string }>('SELECT action FROM admin_audit')).map((r) => r.action),
    };
  });

  describeEmailVerificationContract('PostgreSQL', async () => {
    const pool = await freshPool();
    return {
      store: new PostgresEmailVerificationStore(pool),
      addCandidate: async (candidateId, userId) => {
        await pool.query(
          `INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
           VALUES ($1, $1, 'synthetic', 'ru-RU', 'now', 'now')`,
          [candidateId],
        );
        await pool.query(
          `INSERT INTO users (id, username, role, candidate_id, password_salt, password_hash, is_test, created_at, updated_at)
           VALUES ($1, $1, 'candidate', $2, 's', 'h', 0, 'now', 'now')`,
          [userId, candidateId],
        );
      },
    };
  });

  describeAccountOpsContract('PostgreSQL', async () => {
    const pool = await freshPool();
    return {
      store: new PostgresAccountOpsStore(pool),
      addUser: async (seed) => {
        if (seed.candidateId) {
          await pool.query(
            `INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
             VALUES ($1, $1, 'synthetic', 'ru-RU', 'now', 'now')`,
            [seed.candidateId],
          );
        }
        await pool.query(
          `INSERT INTO users (id, username, role, candidate_id, email, timezone, blocked_at,
                              password_salt, password_hash, is_test, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 's', 'h', 0, $8, '2026-01-01T00:00:00.000Z')`,
          [
            seed.id,
            seed.username,
            seed.candidateId ? 'candidate' : 'admin',
            seed.candidateId ?? null,
            seed.email ?? null,
            seed.timezone ?? null,
            seed.blocked ? '2026-11-01T00:00:00.000Z' : null,
            seed.createdAt ?? '2026-01-01T00:00:00.000Z',
          ],
        );
      },
      addSession: async (seed) => {
        await pool.query(
          `INSERT INTO sessions (token_hash, user_id, expires_at, created_at, last_seen_at, device_id_hash, impersonated_by)
           VALUES ($1, $2, $3, '2026-01-01T00:00:00.000Z', $4, $5, $6)`,
          [
            seed.tokenHash,
            seed.userId,
            seed.expiresAt ?? '2999-01-01T00:00:00.000Z',
            seed.lastSeenAt ?? '2026-12-01T00:00:00.000Z',
            seed.deviceIdHash ?? null,
            seed.impersonatedBy ?? null,
          ],
        );
      },
      userBy: async (id) => (await pool.query<Record<string, unknown>>('SELECT * FROM users WHERE id = $1', [id]))[0] ?? null,
      sessionHashes: async (userId) =>
        (await pool.query<{ token_hash: string }>('SELECT token_hash FROM sessions WHERE user_id = $1 ORDER BY token_hash', [userId])).map((r) => r.token_hash),
      auditActions: async () =>
        (await pool.query<{ action: string }>('SELECT action FROM admin_audit ORDER BY action')).map((r) => r.action),
    };
  });

  describeAdminUserContract('PostgreSQL', async () => {
    const pool = await freshPool();
    const newCandidate = async (id: string) => {
      await pool.query(
        `INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
         VALUES ($1, $1, 'synthetic', 'ru-RU', 'now', 'now')`,
        [id],
      );
    };
    const store = new AdminUserStore(new PostgresAdminUserPersistence(pool), () => ({
      create: async () => {
        const id = `cand-${randomUUID()}`;
        await newCandidate(id);
        return id;
      },
      discard: async (id) => void (await pool.query('DELETE FROM candidates WHERE id = $1', [id])),
      remove: async (id) => void (await pool.query('DELETE FROM candidates WHERE id = $1', [id])),
    }));
    return {
      store,
      addUser: async (seed) => {
        const partner = seed.role === 'CareerPartner';
        const candidateId = seed.role === 'candidate' ? `cand-${seed.id}` : null;
        if (candidateId) await newCandidate(candidateId);
        await pool.query(
          `INSERT INTO users (id, username, role, role_override, candidate_id, email, display_name, blocked_at,
                              password_salt, password_hash, is_test, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 's', 'h', 0, $9, '2026-01-01T00:00:00.000Z')`,
          [
            seed.id,
            seed.username,
            seed.role === 'candidate' ? 'candidate' : 'admin',
            partner ? 'CareerPartner' : null,
            candidateId,
            seed.email ?? null,
            seed.displayName ?? null,
            seed.blocked ? '2026-11-01T00:00:00.000Z' : null,
            seed.createdAt ?? '2026-01-01T00:00:00.000Z',
          ],
        );
      },
      addSession: async (userId, tokenHash) => {
        await pool.query(
          `INSERT INTO sessions (token_hash, user_id, expires_at, created_at, last_seen_at)
           VALUES ($1, $2, '2999-01-01T00:00:00.000Z', 'now', '2026-12-01T00:00:00.000Z')`,
          [tokenHash, userId],
        );
      },
      sessionCount: async (userId) =>
        Number((await pool.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM sessions WHERE user_id = $1', [userId]))[0]?.n),
      passwordHash: async (userId) =>
        String((await pool.query<{ h: string }>('SELECT password_hash AS h FROM users WHERE id = $1', [userId]))[0]?.h),
      auditActions: async () =>
        (await pool.query<{ action: string }>('SELECT action FROM admin_audit ORDER BY created_at, id')).map((r) => r.action),
      userExists: async (userId) => (await pool.query('SELECT 1 FROM users WHERE id = $1', [userId])).length > 0,
    };
  });

  describePasskeyContract('PostgreSQL', async () => {
    const pool = await freshPool();
    for (const [id, name] of [['u1', 'one'], ['u2', 'two']]) {
      await pool.query(
        `INSERT INTO users (id, username, role, password_salt, password_hash, is_test, created_at, updated_at)
         VALUES ($1, $2, 'admin', 's', 'h', 0, 'now', 'now')`,
        [id, name],
      );
    }
    return { store: new PasskeyStore(new PostgresPasskeyPersistence(pool)) };
  });

  describeLimitStoreContract('PostgreSQL', async () => new PostgresLimitStore(await freshPool(), SECRET));

  it('миграции повторно ничего не применяют', async () => {
    const pool = await freshPool();
    expect(await migrateAccountSchemaPg(pool)).toBe(0);
  });

  it('очистка по времени удаляет истёкшие строки порциями', async () => {
    const pool = await freshPool();
    const limits = new PostgresLimitStore(pool, SECRET);
    for (let i = 0; i < 700; i += 1) await limits.checkAndRecord([`old-${i}`], { max: 5, windowMs: 1_000 }, 1_000);
    expect(await limits.purgeExpired(10_000)).toBe(700);
  });

  it('в таблицах лимитов нет открытых адресов, почты и логинов', async () => {
    const pool = await freshPool();
    const limits = new PostgresLimitStore(pool, SECRET);
    await limits.checkAndRecord(['reset:email:anna.private@example.com', 'ip:203.0.113.5'], { max: 3, windowMs: 60_000 }, 5);
    await limits.hit('route:POST:/api/v1/auth/login:203.0.113.5', 60_000, 5, 5);
    const text = JSON.stringify([await pool.query('SELECT * FROM limit_events'), await pool.query('SELECT * FROM limit_windows')]);
    for (const secret of ['anna.private', 'example.com', '203.0.113.5']) expect(text).not.toContain(secret);
  });

  it('поиск по почте идёт по индексам, а не читает всю таблицу', async () => {
    const pool = await freshPool();
    await pool.query(
      `INSERT INTO users (id, username, role, password_salt, password_hash, is_test, created_at, updated_at, email, email_canonical)
       SELECT 'u' || g, 'name' || g, 'admin', 's', 'h', 0, 'now', 'now', 'Person' || g || '@Example.com', 'person' || g || '@example.com'
       FROM generate_series(1, 20000) AS g`,
    );
    await pool.query('ANALYZE users');
    const plan = (await pool.query<Record<string, string>>(`EXPLAIN ${FIND_BY_EMAIL_SQL}`, ['person77@example.com', 'person77@example.com']))
      .map((row) => Object.values(row)[0])
      .join('\n');
    expect(plan).not.toMatch(/Seq Scan on users/u);
    expect(plan).toMatch(/Index|Bitmap/u);
  });
});
