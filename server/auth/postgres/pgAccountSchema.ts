import { SITE_VAULT_KEYS_TABLE } from '../siteVaultKeys';
import { BILLING_PG_STATEMENTS } from '../../billing/postgres/pgBillingSchema';
import type { PgPool, PgSession } from '../../data/postgres/pgPool';

/**
 * Схема учётных записей и сессий в PostgreSQL (B859). Правило «расширить, затем сузить»: версия
 * только добавляет таблицы, столбцы и индексы; удаление или сужение старого — отдельной версией
 * после того, как ни один работающий узел его не читает. Времена остаются ISO-строками в TEXT,
 * как в SQLite: сравнение и порядок те же, данные переносятся без пересчёта.
 */
export interface PgMigration {
  readonly version: number;
  readonly name: string;
  readonly statements: readonly string[];
}

export const ACCOUNT_MIGRATIONS: readonly PgMigration[] = [
  {
    version: 1,
    name: 'accounts-sessions-limits',
    statements: [
      `CREATE TABLE candidates (
        id TEXT PRIMARY KEY,
        token_hash TEXT NOT NULL UNIQUE,
        data_class TEXT NOT NULL CHECK (data_class IN ('synthetic', 'personal')),
        locale TEXT NOT NULL CHECK (locale IN ('ru-RU', 'en-US')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL CHECK (role IN ('candidate', 'admin')),
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        candidate_id TEXT UNIQUE REFERENCES candidates(id) ON DELETE CASCADE,
        is_test INTEGER NOT NULL CHECK (is_test IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        email TEXT,
        email_canonical TEXT,
        display_name TEXT,
        headline TEXT,
        location TEXT,
        work_mode TEXT CHECK (work_mode IS NULL OR work_mode IN ('office', 'hybrid', 'remote', 'flexible')),
        profile_updated_at TEXT,
        blocked_at TEXT,
        subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'executive', 'enterprise')),
        subscription_status TEXT NOT NULL DEFAULT 'active' CHECK (subscription_status IN ('active', 'trialing', 'past_due', 'canceled')),
        subscription_expires_at TEXT,
        subscription_notes TEXT,
        timezone TEXT,
        role_override TEXT,
        admin_permissions_json TEXT,
        CHECK ((role = 'candidate' AND candidate_id IS NOT NULL) OR (role = 'admin' AND candidate_id IS NULL))
      )`,
      // Почта уникальна и в записанном виде, и в канонической (без «+метки» и точек у gmail):
      // старая сверка по всей таблице заменена индексом.
      `CREATE UNIQUE INDEX users_email_unique ON users(email) WHERE email IS NOT NULL`,
      `CREATE UNIQUE INDEX users_email_canonical_unique ON users(email_canonical) WHERE email_canonical IS NOT NULL`,
      // Поиск по почте сверяет и записанный вид без регистра: без индекса по lower(email) это чтение всей таблицы.
      `CREATE INDEX users_email_lower ON users(lower(email))`,
      // Строки без канонической формы (до заполнения при переносе): их ищут на каждом промахе, индекс держит поиск пустым.
      `CREATE INDEX users_email_not_canonical ON users(id) WHERE email IS NOT NULL AND email_canonical IS NULL`,
      `CREATE TABLE sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_seen_at TEXT NOT NULL,
        device_id_hash TEXT,
        impersonated_by TEXT,
        device_label TEXT,
        ip TEXT
      )`,
      `CREATE INDEX sessions_user ON sessions(user_id)`,
      `CREATE INDEX sessions_expiry ON sessions(expires_at)`,
      `CREATE UNIQUE INDEX sessions_user_device ON sessions(user_id, device_id_hash) WHERE device_id_hash IS NOT NULL`,
      `CREATE TABLE password_reset_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        consumed_at TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX password_reset_tokens_user ON password_reset_tokens(user_id, expires_at)`,
      `CREATE TABLE email_verifications (
        candidate_id TEXT PRIMARY KEY REFERENCES candidates(id) ON DELETE CASCADE,
        code_hash TEXT,
        expires_at TEXT,
        attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
        last_sent_at TEXT,
        verified_at TEXT
      )`,
      `CREATE TABLE account_email_change_requests (
        candidate_id TEXT PRIMARY KEY REFERENCES candidates(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        current_email TEXT,
        new_email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
        last_sent_at TEXT NOT NULL
      )`,
      `CREATE TABLE user_passkeys (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        credential_id TEXT NOT NULL UNIQUE,
        public_key BYTEA NOT NULL,
        sign_count INTEGER NOT NULL DEFAULT 0,
        transports_json TEXT NOT NULL DEFAULT '[]',
        backed_up INTEGER NOT NULL DEFAULT 0,
        device_label TEXT,
        created_at TEXT NOT NULL,
        last_used_at TEXT
      )`,
      `CREATE INDEX user_passkeys_user ON user_passkeys(user_id)`,
      `CREATE TABLE limit_events (key TEXT NOT NULL, at BIGINT NOT NULL, expires_at BIGINT NOT NULL)`,
      `CREATE INDEX limit_events_key_at ON limit_events(key, at)`,
      `CREATE INDEX limit_events_expires ON limit_events(expires_at)`,
      `CREATE TABLE limit_windows (
        key TEXT PRIMARY KEY, count INTEGER NOT NULL, started_at BIGINT NOT NULL, expires_at BIGINT NOT NULL
      )`,
      `CREATE INDEX limit_windows_expires ON limit_windows(expires_at)`,
    ],
  },
  {
    version: 2,
    name: 'two-factor',
    statements: [
      `CREATE TABLE user_two_factor (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        secret_cipher TEXT,
        pending_cipher TEXT,
        enabled_at TEXT,
        last_step BIGINT NOT NULL DEFAULT -1,
        failed_count INTEGER NOT NULL DEFAULT 0,
        failed_since TEXT,
        session_failed_count INTEGER NOT NULL DEFAULT 0,
        session_failed_since TEXT,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE user_two_factor_backup_codes (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        code_hash TEXT NOT NULL,
        used_at TEXT,
        PRIMARY KEY (user_id, code_hash)
      )`,
      `CREATE TABLE two_factor_login_challenges (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        client_device_id TEXT,
        expires_at TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0
      )`,
    ],
  },
  {
    version: 3,
    name: 'passkeys',
    statements: [
      // Версия 1 создала таблицу с INTEGER: счётчик ключа бывает до 2^32 - 1, int4 его не вмещает.
      'ALTER TABLE user_passkeys ALTER COLUMN sign_count TYPE BIGINT',
      `CREATE TABLE passkey_challenges (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        purpose TEXT NOT NULL CHECK (purpose IN ('register', 'login')),
        challenge TEXT NOT NULL,
        expires_at TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 4,
    name: 'admin-access',
    statements: [
      `CREATE TABLE admin_audit (
        id TEXT PRIMARY KEY,
        actor_user_id TEXT NOT NULL,
        actor_username TEXT NOT NULL,
        action TEXT NOT NULL,
        subject_user_id TEXT,
        subject_username TEXT,
        detail TEXT,
        created_at TEXT NOT NULL
      )`,
      'CREATE INDEX admin_audit_created ON admin_audit(created_at)',
      `CREATE TABLE career_partner_assignments (
        partner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        candidate_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL,
        PRIMARY KEY (partner_user_id, candidate_user_id)
      )`,
      'CREATE INDEX career_partner_assignments_candidate ON career_partner_assignments(candidate_user_id)',
    ],
  },
  {
    version: 5,
    name: 'capability-consents',
    statements: [
      `CREATE TABLE candidate_capability_consents (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        capability TEXT NOT NULL,
        version_id TEXT NOT NULL,
        granted_at TEXT NOT NULL,
        revoked_at TEXT
      )`,
      'CREATE INDEX idx_capability_consents_user_cap ON candidate_capability_consents (user_id, capability)',
    ],
  },
  {
    version: 6,
    name: 'legal-consents',
    statements: [
      `CREATE TABLE legal_consents (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        version_id TEXT NOT NULL,
        documents TEXT NOT NULL,
        accepted_at TEXT NOT NULL,
        contract_ended_at TEXT
      )`,
      'CREATE INDEX legal_consents_user ON legal_consents (user_id)',
    ],
  },
  {
    version: 7,
    name: 'app-sign-in-codes',
    statements: [
      `CREATE TABLE app_sign_in_codes (
        code_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        challenge_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL
      )`,
      'CREATE INDEX app_sign_in_codes_expiry ON app_sign_in_codes (expires_at)',
    ],
  },
  { version: 8, name: 'billing', statements: BILLING_PG_STATEMENTS },
  {
    // Версия 8 — за B859 (billing); мигратор применяет каждую недостающую, порядок слияния неважен.
    version: 9,
    name: 'interface-language',
    statements: [
      // B845: NULL — человек не выбирал, интерфейс остаётся русским.
      `ALTER TABLE users ADD COLUMN interface_language TEXT CHECK (interface_language IN ('ru', 'en'))`,
    ],
  },
  {
    version: 10,
    name: 'interface-language-open-list',
    statements: [
      // B845: языков стало шесть; список проверяет маршрут, и новый язык схему не трогает.
      'ALTER TABLE users DROP CONSTRAINT IF EXISTS users_interface_language_check',
    ],
  },
  // B1013: ключи к паролям площадок. В ежедневную копию PostgreSQL эта таблица входить не должна.
  { version: 11, name: 'site-vault-keys', statements: [SITE_VAULT_KEYS_TABLE] },
];

const MIGRATION_LOCK_ID = 8_590_001;

/** Применяет недостающие версии под рекомендательной блокировкой: два узла стартуют без гонки. */
export async function migrateAccountSchemaPg(
  pool: PgPool,
  migrations: readonly PgMigration[] = ACCOUNT_MIGRATIONS,
): Promise<number> {
  return pool.transaction(async (tx: PgSession) => {
    await tx.query('SELECT pg_advisory_xact_lock($1)', [MIGRATION_LOCK_ID]);
    await tx.query(
      `CREATE TABLE IF NOT EXISTS account_schema_migrations (
        version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL
      )`,
    );
    const done = await tx.query<{ version: number }>('SELECT version FROM account_schema_migrations');
    const applied = new Set(done.map((row) => row.version));
    let count = 0;
    for (const migration of migrations) {
      if (applied.has(migration.version)) continue;
      for (const statement of migration.statements) await tx.query(statement);
      await tx.query('INSERT INTO account_schema_migrations (version, name, applied_at) VALUES ($1, $2, $3)', [
        migration.version,
        migration.name,
        new Date().toISOString(),
      ]);
      count += 1;
    }
    return count;
  });
}
