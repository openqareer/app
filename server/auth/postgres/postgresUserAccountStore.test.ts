import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { describeLimitStoreContract } from '../limitStore.contract';
import { describeUserAccountStoreContract } from '../userAccountStore.contract';
import { migrateAccountSchemaPg } from './pgAccountSchema';
import { PostgresLimitStore } from './postgresLimitStore';
import { AdminAccessStore } from '../adminAccessStore';
import { describeAdminAccessContract } from '../adminAccessStore.contract';
import { PostgresAdminAccessPersistence } from './postgresAdminAccessPersistence';
import { describeEmailVerificationContract } from '../emailVerificationStore.contract';
import { describeUserDirectoryContract } from '../userDirectory.contract';
import { PostgresUserDirectory } from './postgresUserDirectory';
import { AppCodeStore } from '../appCodeStore';
import { describeAppCodeContract } from '../appCodeStore.contract';
import { PostgresAppCodePersistence } from './postgresAppCodePersistence';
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
import { closePgLite, closePgTestPools, freshPgPool } from './pgTestPool';
import { FIND_BY_EMAIL_SQL, PostgresUserAccountStore } from './postgresUserAccountStore';

/** Один контрактный набор на обеих базах. В CI — настоящий PostgreSQL 16, без `OQ_TEST_POSTGRES_URL` — PGlite. */
const SECRET = Buffer.alloc(32, 5);

afterEach(closePgTestPools);
afterAll(closePgLite);

const freshPool = freshPgPool;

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

  describeAppCodeContract('PostgreSQL', async () => {
    const pool = await freshPool();
    for (const id of ['u1', 'u2']) {
      await pool.query(
        `INSERT INTO users (id, username, role, password_salt, password_hash, is_test, created_at, updated_at)
         VALUES ($1, $1, 'admin', 's', 'h', 0, 'now', 'now')`,
        [id],
      );
    }
    return {
      store: new AppCodeStore({ persistence: new PostgresAppCodePersistence(pool) }),
      countRows: async () => Number((await pool.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM app_sign_in_codes'))[0]?.n),
      rawRows: async () => JSON.stringify(await pool.query('SELECT * FROM app_sign_in_codes')),
    };
  });

  describeUserDirectoryContract('PostgreSQL', async () => {
    const pool = await freshPool();
    return {
      directory: new PostgresUserDirectory(pool),
      addUser: async (user) => {
        if (user.candidateId) {
          await pool.query(
            `INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
             VALUES ($1, $1, 'synthetic', 'ru-RU', 'now', 'now')`,
            [user.candidateId],
          );
        }
        await pool.query(
          `INSERT INTO users (id, username, role, password_salt, password_hash, is_test, candidate_id, created_at, updated_at)
           VALUES ($1, $2, $3, 's', 'h', $4, $5, '2026-12-16T00:00:00.000Z', '2026-12-16T00:00:00.000Z')`,
          [user.id, user.username, user.candidateId ? 'candidate' : 'admin', user.isTest ? 1 : 0, user.candidateId ?? null],
        );
      },
      addAccountData: async (userId, candidateId) => {
        const at = '2026-12-16T00:00:00.000Z';
        await pool.query(
          `INSERT INTO account_email_change_requests (candidate_id, user_id, current_email, new_email, code_hash, expires_at, last_sent_at)
           VALUES ($1, $2, 'a@example.com', 'b@example.com', 'h', $3, $3)`,
          [candidateId, userId, at],
        );
        await pool.query(
          `INSERT INTO user_passkeys (id, user_id, credential_id, public_key, device_label, created_at)
           VALUES ('k1', $1, 'cred', '\\x00', 'Mac', $2)`,
          [userId, at],
        );
      },
      removeUser: async (id) => void (await pool.query('DELETE FROM users WHERE id = $1', [id])),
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
