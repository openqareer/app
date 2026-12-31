import { chmodSync, closeSync, openSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';

/** Ожидание блокировки останавливает весь процесс, поэтому оно короткое: записи здесь занимают миллисекунды. */
const BUSY_TIMEOUT_MS = 2_000;

/** Те же таблицы, что в `mailSchema.ts`; время — миллисекунды, исходник — имя файла и размер. Правило: только добавлять. */
const MIGRATIONS: readonly string[] = [
  `CREATE TABLE candidate_mail_issued (address_hash TEXT PRIMARY KEY) STRICT;
   CREATE TABLE candidate_mail_boxes (
     candidate_id TEXT PRIMARY KEY,
     address_hash TEXT NOT NULL UNIQUE REFERENCES candidate_mail_issued(address_hash),
     address_sealed TEXT NOT NULL,
     personal_email_sealed TEXT NOT NULL,
     language TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     locked_at INTEGER,
     unlock_hash TEXT,
     unlock_expires_at INTEGER,
     unlock_attempts INTEGER NOT NULL DEFAULT 0,
     unlock_sent_at INTEGER,
     unlock_day_from INTEGER,
     unlock_day_codes INTEGER NOT NULL DEFAULT 0
   ) STRICT;
   CREATE TABLE candidate_mail_accounts (
     id TEXT PRIMARY KEY,
     candidate_id TEXT NOT NULL REFERENCES candidate_mail_boxes(candidate_id) ON DELETE CASCADE,
     host TEXT NOT NULL,
     company TEXT NOT NULL,
     sender_domain TEXT,
     created_at INTEGER NOT NULL,
     UNIQUE (candidate_id, host, company)
   ) STRICT;
   CREATE TABLE candidate_mail_claims (
     id TEXT PRIMARY KEY,
     candidate_id TEXT NOT NULL REFERENCES candidate_mail_boxes(candidate_id) ON DELETE CASCADE,
     device_hash TEXT NOT NULL,
     host TEXT NOT NULL,
     company TEXT NOT NULL,
     platform TEXT NOT NULL,
     state TEXT NOT NULL CHECK (state IN ('waiting', 'review', 'found', 'conflict', 'closed')),
     sender_domain TEXT,
     secret_kind TEXT CHECK (secret_kind IN ('code', 'link')),
     secret_sealed TEXT,
     letter_id TEXT,
     created_at INTEGER NOT NULL,
     expires_at INTEGER NOT NULL
   ) STRICT;
   CREATE INDEX candidate_mail_claims_open ON candidate_mail_claims (candidate_id, expires_at);
   CREATE TABLE candidate_mail_letters (
     id TEXT PRIMARY KEY,
     candidate_id TEXT NOT NULL REFERENCES candidate_mail_boxes(candidate_id) ON DELETE CASCADE,
     raw_hash TEXT NOT NULL,
     kind TEXT NOT NULL CHECK (kind IN ('letter', 'access')),
     verified INTEGER NOT NULL CHECK (verified IN (0, 1)),
     account_id TEXT REFERENCES candidate_mail_accounts(id) ON DELETE SET NULL,
     content_bytes INTEGER NOT NULL,
     raw_file TEXT UNIQUE,
     raw_bytes INTEGER NOT NULL DEFAULT 0,
     received_at INTEGER NOT NULL,
     stored_at INTEGER NOT NULL,
     forward TEXT NOT NULL CHECK (forward IN ('none', 'full', 'notice', 'sent', 'failed')),
     forward_attempts INTEGER NOT NULL DEFAULT 0,
     forward_after INTEGER,
     deleted_at INTEGER,
     -- Последним: чтение прочих столбцов не тянет с диска тексты писем.
     content_sealed TEXT,
     UNIQUE (candidate_id, raw_hash)
   ) STRICT;
   CREATE INDEX candidate_mail_letters_list ON candidate_mail_letters (candidate_id, received_at DESC);
   CREATE INDEX candidate_mail_letters_usage ON candidate_mail_letters (candidate_id, verified, stored_at, content_bytes);
   CREATE INDEX candidate_mail_letters_raw ON candidate_mail_letters (candidate_id, verified, raw_bytes, stored_at, received_at, raw_file) WHERE raw_file IS NOT NULL;
   CREATE INDEX candidate_mail_letters_age ON candidate_mail_letters (received_at);
   CREATE INDEX candidate_mail_letters_due ON candidate_mail_letters (forward_after) WHERE forward IN ('full', 'notice');
   CREATE TABLE candidate_mail_pulse (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     seen_at INTEGER NOT NULL,
     waiting INTEGER NOT NULL,
     oldest_at INTEGER,
     alerted_at INTEGER
   ) STRICT;`,
];

/** Два процесса сервера пишут по очереди: `BEGIN IMMEDIATE` берёт запись до первого чтения. */
export function inTransaction<T>(database: DatabaseSync, body: () => T): T {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = body();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    if (database.isTransaction) database.exec('ROLLBACK');
    throw error;
  }
}

export function openMailDatabase(path: string): DatabaseSync {
  // Права ставим до первой записи; файлы журнала SQLite создаёт с правами базы.
  closeSync(openSync(path, 'a', 0o600));
  chmodSync(path, 0o600);
  const database = new DatabaseSync(path);
  try {
    applySqliteBusyTimeout(database, BUSY_TIMEOUT_MS);
    database.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      PRAGMA foreign_keys = ON;
      PRAGMA secure_delete = ON;
      PRAGMA trusted_schema = OFF;
    `);
    inTransaction(database, () => {
      const { user_version: done } = database.prepare('PRAGMA user_version').get() as { user_version: number };
      for (const migration of MIGRATIONS.slice(done)) database.exec(migration);
      if (done < MIGRATIONS.length) database.exec(`PRAGMA user_version = ${MIGRATIONS.length}`);
    });
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}
