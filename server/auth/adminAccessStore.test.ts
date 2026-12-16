import { DatabaseSync } from 'node:sqlite';
import { AdminAccessStore } from './adminAccessStore';
import { describeAdminAccessContract } from './adminAccessStore.contract';
import { SqliteAdminAccessPersistence } from './sqliteAdminAccessPersistence';

describeAdminAccessContract('SQLite', async () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE users (
      id TEXT PRIMARY KEY, username TEXT NOT NULL, role TEXT NOT NULL, role_override TEXT,
      admin_permissions_json TEXT, blocked_at TEXT, candidate_id TEXT,
      display_name TEXT, headline TEXT, location TEXT
    );
    CREATE TABLE admin_audit (
      id TEXT PRIMARY KEY, actor_user_id TEXT NOT NULL, actor_username TEXT NOT NULL, action TEXT NOT NULL,
      subject_user_id TEXT, subject_username TEXT, detail TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE career_partner_assignments (
      partner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      candidate_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL, PRIMARY KEY (partner_user_id, candidate_user_id)
    );
  `);
  return {
    store: new AdminAccessStore(new SqliteAdminAccessPersistence(database)),
    addUser: async (seed) => {
      const isPartner = seed.role === 'CareerPartner';
      database
        .prepare(
          `INSERT INTO users (id, username, role, role_override, blocked_at, candidate_id, display_name)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          seed.id,
          seed.username,
          isPartner ? 'admin' : seed.role,
          isPartner ? 'CareerPartner' : null,
          seed.blocked ? '2026-11-01T00:00:00.000Z' : null,
          seed.role === 'candidate' ? `cand-id-${seed.id}` : null,
          seed.username,
        );
    },
    blockUser: async (userId) => {
      database.prepare('UPDATE users SET blocked_at = ? WHERE id = ?').run('2026-12-16T00:00:00.000Z', userId);
    },
    auditActions: async () =>
      (database.prepare('SELECT action FROM admin_audit').all() as Array<{ action: string }>).map((r) => r.action),
  };
});
