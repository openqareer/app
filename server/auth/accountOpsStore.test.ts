import { DatabaseSync } from 'node:sqlite';
import { describeAccountOpsContract } from './accountOpsStore.contract';
import { SqliteAccountOpsStore } from './sqliteAccountOpsStore';

describeAccountOpsContract('SQLite', async () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, role TEXT NOT NULL, role_override TEXT, is_test INTEGER NOT NULL DEFAULT 0,
      candidate_id TEXT, email TEXT, display_name TEXT, headline TEXT, location TEXT, work_mode TEXT, timezone TEXT, interface_language TEXT,
      blocked_at TEXT, profile_updated_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      password_hash TEXT NOT NULL DEFAULT 'h', password_salt TEXT NOT NULL DEFAULT 's'
    );
    CREATE TABLE sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL, device_id_hash TEXT, impersonated_by TEXT, device_label TEXT, ip TEXT
    );
    CREATE TABLE admin_audit (
      id TEXT PRIMARY KEY, actor_user_id TEXT NOT NULL, actor_username TEXT NOT NULL, action TEXT NOT NULL,
      subject_user_id TEXT, subject_username TEXT, detail TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE legal_consents (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, version_id TEXT NOT NULL, documents TEXT NOT NULL,
      accepted_at TEXT NOT NULL, contract_ended_at TEXT
    );
  `);
  return {
    store: new SqliteAccountOpsStore(database),
    addUser: async (seed) => {
      database
        .prepare(
          `INSERT INTO users (id, username, role, candidate_id, email, timezone, blocked_at, created_at, updated_at)
           VALUES (?, ?, 'candidate', ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          seed.id,
          seed.username,
          seed.candidateId ?? null,
          seed.email ?? null,
          seed.timezone ?? null,
          seed.blocked ? '2026-11-01T00:00:00.000Z' : null,
          seed.createdAt ?? '2026-01-01T00:00:00.000Z',
          '2026-01-01T00:00:00.000Z',
        );
    },
    addSession: async (seed) => {
      database
        .prepare(
          `INSERT INTO sessions (token_hash, user_id, expires_at, created_at, last_seen_at, device_id_hash, impersonated_by)
           VALUES (?, ?, ?, '2026-01-01T00:00:00.000Z', ?, ?, ?)`,
        )
        .run(
          seed.tokenHash,
          seed.userId,
          seed.expiresAt ?? '2999-01-01T00:00:00.000Z',
          seed.lastSeenAt ?? '2026-12-01T00:00:00.000Z',
          seed.deviceIdHash ?? null,
          seed.impersonatedBy ?? null,
        );
    },
    userBy: async (id) => (database.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown> | undefined) ?? null,
    sessionHashes: async (userId) =>
      (database.prepare('SELECT token_hash FROM sessions WHERE user_id = ? ORDER BY token_hash').all(userId) as Array<{ token_hash: string }>).map((r) => r.token_hash),
    auditActions: async () =>
      (database.prepare('SELECT action FROM admin_audit ORDER BY action').all() as Array<{ action: string }>).map((r) => r.action),
  };
});
