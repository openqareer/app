import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll } from 'vitest';
import { PasskeyStore } from './passkeyStore';
import { describePasskeyContract } from './passkeyStore.contract';
import { SqlitePasskeyPersistence } from './sqlitePasskeyPersistence';

const dirs: string[] = [];
afterAll(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describePasskeyContract('SQLite', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'oq-passkey-'));
  dirs.push(dir);
  const databasePath = join(dir, 'db.sqlite');
  const db = new DatabaseSync(databasePath);
  db.exec('CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT)');
  db.prepare('INSERT INTO users (id, username) VALUES (?, ?), (?, ?)').run('u1', 'one', 'u2', 'two');
  db.close();
  return { store: new PasskeyStore(new SqlitePasskeyPersistence(databasePath)) };
});
