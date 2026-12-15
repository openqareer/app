import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { AdminUserStore } from './adminUserStore';
import { describeAdminUserContract } from './adminUserStore.contract';
import { SqliteAdminUserPersistence } from './sqliteAdminUserPersistence';

describeAdminUserContract('SQLite', async () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY, username TEXT NOT NULL, role TEXT NOT NULL, role_override TEXT, is_test INTEGER NOT NULL DEFAULT 0,
      candidate_id TEXT, email TEXT, display_name TEXT, headline TEXT, location TEXT, work_mode TEXT, blocked_at TEXT,
      subscription_tier TEXT NOT NULL DEFAULT 'free', subscription_status TEXT NOT NULL DEFAULT 'active',
      subscription_expires_at TEXT, subscription_notes TEXT, timezone TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      password_hash TEXT NOT NULL DEFAULT 'h', password_salt TEXT NOT NULL DEFAULT 's', admin_permissions_json TEXT
    );
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at TEXT NOT NULL, last_seen_at TEXT NOT NULL);
    CREATE TABLE admin_audit (
      id TEXT PRIMARY KEY, actor_user_id TEXT NOT NULL, actor_username TEXT NOT NULL, action TEXT NOT NULL,
      subject_user_id TEXT, subject_username TEXT, detail TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE career_partner_assignments (
      partner_user_id TEXT NOT NULL, candidate_user_id TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (partner_user_id, candidate_user_id)
    );
  `);
  const store = new AdminUserStore(new SqliteAdminUserPersistence(database), () => ({
    create: async () => `cand-${randomUUID()}`,
    discard: async (id) => void database.prepare('DELETE FROM users WHERE candidate_id = ?').run(id),
    remove: async (id) => void database.prepare('DELETE FROM users WHERE candidate_id = ?').run(id),
  }));
  return {
    store,
    addUser: async (seed) => {
      const partner = seed.role === 'CareerPartner';
      database
        .prepare(
          `INSERT INTO users (id, username, role, role_override, candidate_id, email, display_name, blocked_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          seed.id,
          seed.username,
          partner ? 'admin' : seed.role,
          partner ? 'CareerPartner' : null,
          seed.role === 'candidate' ? `cand-${seed.id}` : null,
          seed.email ?? null,
          seed.displayName ?? null,
          seed.blocked ? '2026-11-01T00:00:00.000Z' : null,
          seed.createdAt ?? '2026-01-01T00:00:00.000Z',
          '2026-01-01T00:00:00.000Z',
        );
    },
    addSession: async (userId, tokenHash) => {
      database
        .prepare('INSERT INTO sessions (token_hash, user_id, expires_at, last_seen_at) VALUES (?, ?, ?, ?)')
        .run(tokenHash, userId, '2999-01-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z');
    },
    sessionCount: async (userId) =>
      (database.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?').get(userId) as { n: number }).n,
    passwordHash: async (userId) =>
      (database.prepare('SELECT password_hash AS h FROM users WHERE id = ?').get(userId) as { h: string }).h,
    auditActions: async () =>
      (database.prepare('SELECT action FROM admin_audit ORDER BY created_at, id').all() as Array<{ action: string }>).map((r) => r.action),
    userExists: async (userId) => Boolean(database.prepare('SELECT 1 FROM users WHERE id = ?').get(userId)),
  };
});
