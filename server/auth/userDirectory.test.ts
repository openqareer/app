import { DatabaseSync } from 'node:sqlite';
import { describeUserDirectoryContract } from './userDirectory.contract';
import { SqliteUserDirectory } from './userDirectory';

describeUserDirectoryContract('SQLite', async () => {
  const database = new DatabaseSync(':memory:');
  database.exec('CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT, candidate_id TEXT, role TEXT, is_test INTEGER)');
  return {
    directory: new SqliteUserDirectory(database),
    addUser: async (user) =>
      void database
        .prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?)')
        .run(user.id, user.username, user.candidateId ?? null, user.candidateId ? 'candidate' : 'admin', user.isTest ? 1 : 0),
    removeUser: async (id) => void database.prepare('DELETE FROM users WHERE id = ?').run(id),
  };
});
