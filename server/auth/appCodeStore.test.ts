import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach } from 'vitest';
import { AppCodeStore } from './appCodeStore';
import { describeAppCodeContract } from './appCodeStore.contract';

const cleanup: { store: AppCodeStore; directory: string }[] = [];

afterEach(async () => {
  for (const item of cleanup.splice(0)) {
    await item.store.close();
    rmSync(item.directory, { recursive: true, force: true });
  }
});

describeAppCodeContract('SQLite', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-app-code-'));
  const databasePath = join(directory, 'auth.db');
  const setup = new DatabaseSync(databasePath);
  setup.exec(`CREATE TABLE users (id TEXT PRIMARY KEY);
    INSERT INTO users (id) VALUES ('u1'), ('u2');`);
  setup.close();
  const store = new AppCodeStore({ databasePath });
  cleanup.push({ store, directory });
  const query = <T>(sql: string): T[] => {
    const database = new DatabaseSync(databasePath);
    try {
      return database.prepare(sql).all() as T[];
    } finally {
      database.close();
    }
  };
  return {
    store,
    countRows: async () => query<{ n: number }>('SELECT COUNT(*) AS n FROM app_sign_in_codes')[0]!.n,
    rawRows: async () => JSON.stringify(query('SELECT * FROM app_sign_in_codes')),
  };
});
