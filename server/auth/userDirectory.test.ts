import { DatabaseSync } from 'node:sqlite';
import { AT, describeUserDirectoryContract } from './userDirectory.contract';
import { SqliteUserDirectory } from './userDirectory';

describeUserDirectoryContract('SQLite', async () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT, candidate_id TEXT, role TEXT, is_test INTEGER, created_at TEXT, updated_at TEXT, interface_language TEXT);
    CREATE TABLE account_email_change_requests (candidate_id TEXT, current_email TEXT, new_email TEXT, expires_at TEXT, last_sent_at TEXT);
    CREATE TABLE user_passkeys (id TEXT, user_id TEXT, device_label TEXT, created_at TEXT, last_used_at TEXT);
  `);
  return {
    directory: new SqliteUserDirectory(database),
    addUser: async (user) =>
      void database
        .prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?, ?, NULL)')
        .run(user.id, user.username, user.candidateId ?? null, user.candidateId ? 'candidate' : 'admin', user.isTest ? 1 : 0, AT, AT),
    addAccountData: async (userId, candidateId) => {
      database
        .prepare('INSERT INTO account_email_change_requests VALUES (?, ?, ?, ?, ?)')
        .run(candidateId, 'a@example.com', 'b@example.com', AT, AT);
      database.prepare("INSERT INTO user_passkeys VALUES ('k1', ?, 'Mac', ?, NULL)").run(userId, AT);
    },
    removeUser: async (id) => void database.prepare('DELETE FROM users WHERE id = ?').run(id),
  };
});
