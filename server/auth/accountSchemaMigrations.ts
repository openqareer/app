import type { DatabaseSync } from 'node:sqlite';
import {
  MIGRATION_2,
  MIGRATION_17,
  MIGRATION_18,
  MIGRATION_22,
  MIGRATION_29,
} from '../data/sqliteSchema';
import { ensureAdminAccessSchema } from '../data/adminAccessSchema';
import { addLateColumns } from '../data/sqliteLateColumn';
import { ensureSessionDeviceHashSchema } from './sessionRepository';

/**
 * B845: столбец создавался с перечнем из двух языков, а SQLite ограничение не меняет. Новый столбец
 * встаёт на место прежнего одной записью: соседний слот видит то же имя и те же значения. Список
 * языков проверяет маршрут, поэтому новый язык базу больше не трогает.
 */
function dropInterfaceLanguageCheck(database: DatabaseSync): void {
  const constrained = () =>
    /CHECK\s*\(\s*interface_language/iu.test(
      (
        database
          .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'")
          .get() as { sql: string }
      ).sql,
    );
  if (!constrained()) return;
  database.exec('BEGIN IMMEDIATE');
  try {
    // Сервер и воркер открывают базу разом: второй дождался записи и видит её уже готовой.
    if (constrained()) {
      database.exec(`
        ALTER TABLE users ADD COLUMN interface_language_next TEXT;
        UPDATE users SET interface_language_next = interface_language WHERE interface_language IS NOT NULL;
        ALTER TABLE users DROP COLUMN interface_language;
        ALTER TABLE users RENAME COLUMN interface_language_next TO interface_language;
      `);
    }
    database.exec('COMMIT');
  } catch (error) {
    if (database.isTransaction) database.exec('ROLLBACK');
    throw error;
  }
}

/** Схема учётных записей: только расширяющие шаги, существующее не меняется. */
export function migrateAccountSchema(database: DatabaseSync): void {
  const row = database
    .prepare('SELECT MAX(version) AS version FROM schema_migrations')
    .get() as { version: number | null };
  if ((row.version ?? 0) < 2) {
    database.exec('BEGIN IMMEDIATE');
    try {
      database.exec(MIGRATION_2);
      database
        .prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (2, ?)')
        .run(new Date().toISOString());
      database.exec('COMMIT');
    } catch (error) {
      if (database.isTransaction) database.exec('ROLLBACK');
      throw error;
    }
  }
  try {
    database.exec(MIGRATION_17);
  } catch {
    // audit table migration fail-open
  }
  try {
    database.exec(MIGRATION_18);
  } catch {
    // schema migration fail-open
  }
  try {
    database.exec(MIGRATION_22);
  } catch {
    // legal consent table migration fail-open
  }
  try {
    database.exec(MIGRATION_29);
  } catch {
    // contract-end column already present
  }
  try {
    database.exec('ALTER TABLE users ADD COLUMN timezone TEXT;');
  } catch {
    // timezone column already exists
  }
  addLateColumns(database, 'users', [['interface_language', 'TEXT']]);
  dropInterfaceLanguageCheck(database);
  ensureSessionDeviceHashSchema(database);
  ensureAdminAccessSchema(database);
  // Administrators are provisioned only from configured seed accounts
  // (OPENQAREER_ADMIN_USERNAME/PASSWORD), and `seedAccounts` refuses to
  // change an existing user's role. A previous hardcoded handle list granted
  // `admin` to whoever happened to own the username — and registration is
  // public, so choosing that username was a privilege escalation that fired
  // on the next deploy (INC-025).
}
