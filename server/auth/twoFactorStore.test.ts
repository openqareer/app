import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll } from 'vitest';
import { SqliteTwoFactorPersistence } from './sqliteTwoFactorPersistence';
import { TwoFactorStore } from './twoFactorStore';
import { describeTwoFactorContract } from './twoFactorStore.contract';

const KEY = Buffer.alloc(32, 3);
const dirs: string[] = [];
afterAll(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describeTwoFactorContract('SQLite', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'oq-2fa-'));
  dirs.push(dir);
  const databasePath = join(dir, 'db.sqlite');
  const db = new DatabaseSync(databasePath);
  db.exec('CREATE TABLE users (id TEXT PRIMARY KEY)');
  db.prepare('INSERT INTO users (id) VALUES (?), (?)').run('u1', 'u2');
  db.close();
  return {
    store: new TwoFactorStore(new SqliteTwoFactorPersistence(databasePath), KEY),
    rawDump: async () => {
      const reader = new DatabaseSync(databasePath);
      const tables = ['user_two_factor', 'user_two_factor_backup_codes', 'two_factor_login_challenges'];
      const raw = JSON.stringify(tables.map((t) => reader.prepare(`SELECT * FROM ${t}`).all()));
      reader.close();
      return raw;
    },
  };
});
