import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { AuthService } from './authService';
import { describeUserAccountStoreContract } from './userAccountStore.contract';

describeUserAccountStoreContract('SQLite', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'oq-accounts-'));
  const databasePath = join(dir, 'app.sqlite');
  const candidates = new SqliteCandidateStore({
    databasePath,
    encryptionKey: Buffer.alloc(32, 7),
  });
  const service = new AuthService({ databasePath, candidateStore: candidates });
  return {
    store: service.accountStore,
    createCandidateId: async () =>
      candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' }).id,
    close: async () => {
      service.close();
      candidates.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
});
