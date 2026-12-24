import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach } from 'vitest';
import { AuthService } from '../auth/authService';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { describeBillingStoreContract } from './billingStore.contract';
import { sqliteBillingStore } from './billingStore';
import { SqliteBillingRepository } from './sqliteBillingRepository';

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).reverse().forEach((cleanup) => cleanup()));

describeBillingStoreContract('SQLite', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'oq-billing-store-'));
  const databasePath = join(directory, 'billing.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath });
  const repository = new SqliteBillingRepository({ databasePath });
  const database = new DatabaseSync(databasePath);
  cleanups.push(() => rmSync(directory, { recursive: true, force: true }), () => candidates.close(), () => auth.close(), () => repository.close(), () => database.close());
  const candidateIds = new Map<string, string>();
  return {
    store: sqliteBillingStore(repository),
    candidateOf: async (id) => candidateIds.get(id) ?? '',
    cancellationsOf: async (id) =>
      database
        .prepare(
          `SELECT actor_user_id AS actorUserId, detail_code AS detailCode FROM billing_events
           WHERE user_id = ? AND event_type = 'subscription.auto_renew_disabled'`,
        )
        .all(id)
        .map((row) => ({ ...row })) as Array<{ actorUserId: string | null; detailCode: string | null }>,
    addUser: async (id, email) => {
      const candidate = candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
      candidateIds.set(id, candidate.id);
      database
        .prepare(
          `INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, email, created_at, updated_at)
           VALUES (?, ?, 'candidate', 's', 'h', ?, 0, ?, '2026-01-01', '2026-01-01')`,
        )
        .run(id, id, candidate.id, email ?? null);
    },
  };
});
