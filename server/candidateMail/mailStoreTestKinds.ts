import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { closePgLite, closePgTestPools, freshPgPool } from '../auth/postgres/pgTestPool';
import type { RawLimits } from './mailRules';
import { migrateMailSchema } from './mailSchema';
import { MailSeal } from './mailSeal';
import type { CandidateMailStore } from './mailStore';
import { PostgresMailStore } from './postgresMailStore';
import { SqliteMailStore } from './sqliteMailStore';

/** Один набор проверок на обе реализации: здесь только то, чем они отличаются. */
export interface TestMailStore {
  readonly store: (rawLimits?: RawLimits) => CandidateMailStore;
  /** По письму в порядке прихода: хранится ли исходник. */
  readonly rawKept: () => Promise<readonly boolean[]>;
  readonly close: () => Promise<void>;
}

const seal = new MailSeal(Buffer.alloc(32, 5));

async function onPostgres(): Promise<TestMailStore> {
  const pool = await freshPgPool();
  await migrateMailSchema(pool);
  await migrateMailSchema(pool);
  return {
    store: (rawLimits) => new PostgresMailStore(pool, seal, rawLimits),
    rawKept: async () => {
      const rows = await pool.query<{ kept: boolean }>('SELECT raw_sealed IS NOT NULL AS kept FROM candidate_mail_letters ORDER BY stored_at');
      return rows.map((row) => row.kept);
    },
    close: async () => undefined,
  };
}

async function onSqlite(): Promise<TestMailStore> {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-mail-'));
  const path = join(directory, 'mail.db');
  const opened: SqliteMailStore[] = [];
  return {
    store: (rawLimits) => {
      const store = new SqliteMailStore(path, seal, { minFreeBytes: 0, ...(rawLimits ? { box: rawLimits } : {}) });
      opened.push(store);
      return store;
    },
    rawKept: async () => {
      const database = new DatabaseSync(path, { readOnly: true });
      const rows = database.prepare('SELECT raw_file IS NOT NULL AS kept FROM candidate_mail_letters ORDER BY stored_at').all();
      database.close();
      return rows.map((row) => row.kept === 1);
    },
    close: async () => {
      await Promise.all(opened.map((store) => store.close()));
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

export const MAIL_STORES = [['PostgreSQL', onPostgres], ['SQLite', onSqlite]] as const;

export async function closeTestMailStores(): Promise<void> {
  await closePgTestPools();
  await closePgLite();
}
