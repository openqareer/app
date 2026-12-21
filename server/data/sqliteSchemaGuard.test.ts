import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { SqliteCompanyDirectoryRepository } from './sqliteCompanyDirectoryRepository';
import { execSchemaIfMissing, missingSchemaObjects } from './sqliteSchemaGuard';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function tempDb(): string {
  const dir = mkdtempSync(join(tmpdir(), 'oq-schema-'));
  dirs.push(dir);
  return join(dir, 'db.sqlite');
}

const SCRIPT = `
CREATE TABLE IF NOT EXISTS a (id INTEGER PRIMARY KEY);
CREATE UNIQUE INDEX IF NOT EXISTS a_id ON a(id);
CREATE TRIGGER IF NOT EXISTS a_t AFTER INSERT ON a BEGIN SELECT 1; END;`;

describe('sqliteSchemaGuard', () => {
  it('names the objects a script would create and skips it once they exist', () => {
    const db = new DatabaseSync(':memory:');
    expect(missingSchemaObjects(db, SCRIPT)).toEqual(['a', 'a_id', 'a_t']);
    expect(execSchemaIfMissing(db, SCRIPT)).toBe(true);
    expect(missingSchemaObjects(db, SCRIPT)).toEqual([]);
    expect(execSchemaIfMissing(db, SCRIPT)).toBe(false);
  });

  it('does not take the write lock when the schema is already there', () => {
    const path = tempDb();
    new SqliteCompanyDirectoryRepository({ databasePath: path, encryptionKey: Buffer.alloc(32), autoSeed: false }).close();

    const holder = new DatabaseSync(path);
    holder.exec('BEGIN IMMEDIATE');
    try {
      const reader = new DatabaseSync(path);
      reader.exec('PRAGMA busy_timeout = 0');
      expect(() => new SqliteCompanyDirectoryRepository(reader)).not.toThrow();
    } finally {
      holder.exec('ROLLBACK');
    }
  });

  it('puts the busy timeout back after a schema write', () => {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA busy_timeout = 1234');
    execSchemaIfMissing(db, SCRIPT);
    expect((db.prepare('PRAGMA busy_timeout').get() as { timeout: number }).timeout).toBe(1234);
  });
});
