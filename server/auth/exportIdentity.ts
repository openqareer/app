import type { DatabaseSync } from 'node:sqlite';

/** B755: ключ доступа в выгрузке — название устройства и даты; сам ключ и счётчик не выгружаются. */
export interface ExportedPasskey {
  readonly deviceLabel: string | null;
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
}

export interface ExportedEmailChange {
  readonly currentEmail: string | null;
  readonly newEmail: string;
  readonly expiresAt: string;
  readonly lastSentAt: string;
}

/**
 * Всё, что выгрузка данных кандидата берёт из базы пользователей (B859): пароль, соль, хеши кодов
 * и сами ключи сюда не попадают. `userId` нужен только для поиска оплат и в файл не пишется.
 */
export interface ExportIdentity {
  readonly userId: string;
  readonly user: {
    readonly username: string;
    /** Выбранный язык интерфейса; `null` — человек не выбирал (B845). */
    readonly interfaceLanguage: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
  };
  readonly pendingEmailChange: ExportedEmailChange | null;
  readonly passkeys: readonly ExportedPasskey[];
}

export const EXPORT_USER_SQL = `SELECT id, username, interface_language AS "interfaceLanguage", created_at AS "createdAt", updated_at AS "updatedAt" FROM users WHERE candidate_id = `;
export const EXPORT_EMAIL_SQL = `SELECT current_email AS "currentEmail", new_email AS "newEmail", expires_at AS "expiresAt",
  last_sent_at AS "lastSentAt" FROM account_email_change_requests WHERE candidate_id = `;
export const EXPORT_PASSKEY_SQL = `SELECT device_label AS "deviceLabel", created_at AS "createdAt", last_used_at AS "lastUsedAt"
  FROM user_passkeys WHERE user_id = `;
export const EXPORT_PASSKEY_ORDER = ' ORDER BY created_at, id';

export interface ExportUserRow {
  id: string;
  username: string;
  interfaceLanguage: string | null;
  createdAt: string;
  updatedAt: string;
}

export const toExportIdentity = (
  { id, ...user }: ExportUserRow,
  pendingEmailChange: ExportedEmailChange | null,
  passkeys: readonly ExportedPasskey[],
): ExportIdentity => ({ userId: id, user, pendingEmailChange, passkeys });

/**
 * Синхронное чтение из SQLite. Таблицы почты и ключей создаются при первом обращении к маршруту,
 * колонку языка добавляет хранилище аккаунтов: нет таблицы или колонки — нет записей.
 */
export function readSqliteExportIdentity(database: DatabaseSync, candidateId: string): ExportIdentity | null {
  const exists = (table: string) =>
    Boolean(database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table));
  if (!exists('users')) return null;
  const hasLanguage = database
    .prepare("SELECT 1 FROM pragma_table_info('users') WHERE name = 'interface_language'")
    .get();
  const userSql = hasLanguage ? EXPORT_USER_SQL : EXPORT_USER_SQL.replace('interface_language', 'NULL');
  const row = database.prepare(`${userSql}?`).get(candidateId) as unknown as ExportUserRow | undefined;
  if (!row) return null;
  const email = exists('account_email_change_requests')
    ? (database.prepare(`${EXPORT_EMAIL_SQL}?`).get(candidateId) as ExportedEmailChange | undefined)
    : undefined;
  const passkeys = exists('user_passkeys')
    ? database.prepare(`${EXPORT_PASSKEY_SQL}?${EXPORT_PASSKEY_ORDER}`).all(row.id)
    : [];
  return toExportIdentity(
    { ...row },
    email ? { ...email } : null,
    (passkeys as unknown as ExportedPasskey[]).map((passkey) => ({ ...passkey })),
  );
}
