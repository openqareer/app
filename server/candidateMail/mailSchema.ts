import type { PgPool } from '../data/postgres/pgPool';

/**
 * Своя база писем: адрес задаёт `OPENQAREER_MAIL_POSTGRES_URLS`, поэтому место хранения меняется
 * настройкой и не связано с базой пользователей. Своя таблица версий — чтобы номера не пересеклись
 * с учётными записями, если базу всё же сделают общей. Правило версий прежнее: только добавлять.
 */
const MIGRATIONS: readonly (readonly string[])[] = [
  [
    // Отпечатки всех выданных адресов остаются навсегда: адрес не достаётся второму человеку.
    'CREATE TABLE candidate_mail_issued (address_hash TEXT PRIMARY KEY)',
    `CREATE TABLE candidate_mail_boxes (
      candidate_id TEXT PRIMARY KEY,
      address_hash TEXT NOT NULL UNIQUE REFERENCES candidate_mail_issued(address_hash),
      address_sealed TEXT NOT NULL,
      personal_email_sealed TEXT NOT NULL,
      language TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL,
      locked_at TIMESTAMPTZ,
      unlock_hash TEXT,
      unlock_expires_at TIMESTAMPTZ,
      unlock_attempts INTEGER NOT NULL DEFAULT 0,
      unlock_sent_at TIMESTAMPTZ,
      unlock_day_from TIMESTAMPTZ,
      unlock_day_codes INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE candidate_mail_accounts (
      id TEXT PRIMARY KEY,
      candidate_id TEXT NOT NULL REFERENCES candidate_mail_boxes(candidate_id) ON DELETE CASCADE,
      host TEXT NOT NULL,
      company TEXT NOT NULL,
      sender_domain TEXT,
      created_at TIMESTAMPTZ NOT NULL,
      UNIQUE (candidate_id, host, company)
    )`,
    `CREATE TABLE candidate_mail_claims (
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
      created_at TIMESTAMPTZ NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )`,
    'CREATE INDEX candidate_mail_claims_open ON candidate_mail_claims (candidate_id, expires_at)',
    `CREATE TABLE candidate_mail_letters (
      id TEXT PRIMARY KEY,
      candidate_id TEXT NOT NULL REFERENCES candidate_mail_boxes(candidate_id) ON DELETE CASCADE,
      raw_hash TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('letter', 'access')),
      verified BOOLEAN NOT NULL,
      account_id TEXT REFERENCES candidate_mail_accounts(id) ON DELETE SET NULL,
      content_sealed TEXT,
      raw_sealed BYTEA,
      received_at TIMESTAMPTZ NOT NULL,
      stored_at TIMESTAMPTZ NOT NULL,
      forward TEXT NOT NULL CHECK (forward IN ('none', 'full', 'notice', 'sent', 'failed')),
      forward_attempts INTEGER NOT NULL DEFAULT 0,
      forward_after TIMESTAMPTZ,
      deleted_at TIMESTAMPTZ,
      UNIQUE (candidate_id, raw_hash)
    )`,
    'CREATE INDEX candidate_mail_letters_list ON candidate_mail_letters (candidate_id, received_at DESC)',
    `CREATE INDEX candidate_mail_letters_due ON candidate_mail_letters (forward_after) WHERE forward IN ('full', 'notice')`,
  ],
  [
    // Одна строка: последнее проверочное письмо. Дошло или о нём уже сообщили — `alert_after` пуст.
    `CREATE TABLE candidate_mail_probe (
      slot INTEGER PRIMARY KEY CHECK (slot = 1),
      probe_id TEXT NOT NULL,
      sent_at TIMESTAMPTZ NOT NULL,
      alert_after TIMESTAMPTZ
    )`,
  ],
];
const LOCK_ID = 10_130_001;

export async function migrateMailSchema(pool: PgPool): Promise<void> {
  await pool.transaction(async (tx) => {
    await tx.query('SELECT pg_advisory_xact_lock($1)', [LOCK_ID]);
    await tx.query('CREATE TABLE IF NOT EXISTS candidate_mail_migrations (version INTEGER PRIMARY KEY)');
    const done = new Set((await tx.query<{ version: number }>('SELECT version FROM candidate_mail_migrations')).map((row) => row.version));
    for (const [index, statements] of MIGRATIONS.entries()) {
      if (done.has(index + 1)) continue;
      for (const statement of statements) await tx.query(statement);
      await tx.query('INSERT INTO candidate_mail_migrations (version) VALUES ($1)', [index + 1]);
    }
  });
}
