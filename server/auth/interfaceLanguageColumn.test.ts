import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { migrateAccountSchema } from './accountSchemaMigrations';

/** База, где столбец уже создан с перечнем из двух языков (#1967). */
function databaseWithClosedList(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
    CREATE TABLE candidates (id TEXT PRIMARY KEY);
  `);
  migrateAccountSchema(database);
  database.exec(`
    ALTER TABLE users DROP COLUMN interface_language;
    ALTER TABLE users ADD COLUMN interface_language TEXT CHECK (interface_language IN ('ru', 'en'));
    INSERT INTO users (id, username, password_hash, password_salt, role, is_test, created_at, updated_at, interface_language)
      VALUES ('u1', 'anna', 'x', 'x', 'admin', 0, '2026', '2026', 'en'), ('u2', 'boris', 'x', 'x', 'admin', 0, '2026', '2026', NULL);
  `);
  return database;
}

const languages = (database: DatabaseSync) =>
  database.prepare('SELECT id, interface_language AS language FROM users ORDER BY id').all();

describe('B845: столбец языка интерфейса', () => {
  it('прежний перечень снимается, выбор людей и соседние столбцы целы, повтор ничего не меняет', () => {
    const database = databaseWithClosedList();
    const pick = () =>
      database.exec("UPDATE users SET interface_language = 'pt-BR' WHERE id = 'u2'");
    expect(pick).toThrow(/CHECK/u);
    migrateAccountSchema(database);
    expect(languages(database)).toEqual([
      { id: 'u1', language: 'en' },
      { id: 'u2', language: null },
    ]);
    pick();
    migrateAccountSchema(database);
    expect(languages(database)[1]).toEqual({ id: 'u2', language: 'pt-BR' });
    expect(database.prepare("SELECT username FROM users WHERE id = 'u1'").get()).toEqual({
      username: 'anna',
    });
    expect(database.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
  });

  it('подготовленный до замены запрос соседнего процесса читает тот же столбец', () => {
    const database = databaseWithClosedList();
    const read = database.prepare(
      "SELECT interface_language AS language FROM users WHERE id = 'u1'",
    );
    expect(read.get()).toEqual({ language: 'en' });
    migrateAccountSchema(database);
    expect(read.get()).toEqual({ language: 'en' });
  });
});
