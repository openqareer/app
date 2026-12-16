import { DatabaseSync } from 'node:sqlite';
import { describeEmailVerificationContract } from './emailVerificationStore.contract';
import { SqliteEmailVerificationStore } from './emailVerificationStore';

describeEmailVerificationContract('SQLite', async () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE email_verifications (
      candidate_id TEXT PRIMARY KEY, code_hash TEXT, expires_at TEXT,
      attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5), last_sent_at TEXT, verified_at TEXT
    );
    CREATE TABLE account_email_change_requests (
      candidate_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, current_email TEXT, new_email TEXT NOT NULL,
      code_hash TEXT NOT NULL, expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5), last_sent_at TEXT NOT NULL
    );
  `);
  return { store: new SqliteEmailVerificationStore(database), addCandidate: async () => undefined };
});
