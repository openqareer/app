import { hkdfSync, randomBytes } from 'node:crypto';
import { SealedText } from '../data/sealedText';

/**
 * B1013: ключ, которым приложение шифрует у себя пароли площадок. Пароли и файл на сервер не попадают,
 * а файл без ключа не открыть. Удаление сессии ключ не трогает: повторный вход на том же устройстве
 * удаляет прежнюю сессию, и кандидат остался бы без паролей. Ключ стирают только явные действия.
 */
export type VaultStatement = readonly [sql: string, params: readonly string[]];

/** Знаки `?` в запросах общие; PostgreSQL-реализация сама ставит номера. */
export interface SiteVaultKeyRows {
  /** Все запросы подряд одной транзакцией; ответ — строки последнего. */
  run(statements: readonly VaultStatement[]): Promise<readonly { key_sealed: string }[]>;
  close(): Promise<void> | void;
}

export type FoundKey = { readonly state: 'found'; readonly key: string } | { readonly state: 'missing' | 'other_account' };

export interface VaultRequest {
  readonly userId: string;
  readonly vaultId: string;
  readonly tokenHash: string;
}

export const SITE_VAULT_KEYS_TABLE = `CREATE TABLE IF NOT EXISTS site_vault_keys (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vault_id TEXT NOT NULL,
  device_mark TEXT NOT NULL,
  key_sealed TEXT NOT NULL,
  created_at TEXT NOT NULL,
  opened_at TEXT NOT NULL,
  PRIMARY KEY (user_id, vault_id)
)`;

const KEY_BYTES = 32;
export const VAULTS_MAX = 10;
/** Хранилище нужно одно на устройство; иначе чужая сессия вытеснила бы за раз все ключи кандидата. */
export const VAULTS_PER_DAY = 3;
const DAY_MS = 24 * 60 * 60_000;
/** Устройство сессии; у входа без номера устройства его роль играет сама сессия. */
const markOf = (session: string): string => `COALESCE(${session}.device_id_hash, 'session:' || ${session}.token_hash)`;
const count = `(SELECT COUNT(*) FROM site_vault_keys WHERE user_id = ?`;
/** Сессия самого кандидата: вход администратора «от имени» ключей не получает и не стирает. */
const OWN_SESSION = 's.token_hash = ? AND s.impersonated_by IS NULL';

export class SiteVaultKeyStore {
  private readonly texts: SealedText;

  constructor(private readonly rows: SiteVaultKeyRows, dataEncryptionKey: Buffer) {
    this.texts = new SealedText(Buffer.from(hkdfSync('sha256', dataEncryptionKey, '', 'openqareer-site-vault:key:v1', KEY_BYTES)));
  }

  /**
   * Новый ключ для номера, которого ещё не было; одновременные и повторные запросы получают один ключ.
   * При полном списке уступает место самое давно не открытое хранилище. `null` — за сутки создано слишком много.
   */
  async create({ userId, vaultId, tokenHash }: VaultRequest, now: Date): Promise<string | null> {
    const at = now.toISOString();
    const dayAgo = new Date(now.getTime() - DAY_MS).toISOString();
    const sealed = this.texts.seal(randomBytes(KEY_BYTES).toString('base64url'), `${userId}\0${vaultId}`);
    const [row] = await this.rows.run([
      // Запись той же строки пользователя ставит одновременные запросы в очередь.
      ['UPDATE users SET id = id WHERE id = ?', [userId]],
      [
        `DELETE FROM site_vault_keys WHERE user_id = ? AND EXISTS (SELECT 1 FROM sessions s WHERE ${OWN_SESSION} AND s.user_id = site_vault_keys.user_id)
           AND vault_id = (SELECT vault_id FROM site_vault_keys WHERE user_id = ? ORDER BY opened_at, vault_id LIMIT 1)
           AND ${count}) >= ${VAULTS_MAX} AND ${count} AND created_at > ?) < ${VAULTS_PER_DAY} AND ${count} AND vault_id = ?) = 0`,
        [userId, tokenHash, userId, userId, userId, dayAgo, userId, vaultId],
      ],
      [
        `INSERT INTO site_vault_keys (user_id, vault_id, device_mark, key_sealed, created_at, opened_at)
         SELECT s.user_id, ?, ${markOf('s')}, ?, ?, ? FROM sessions s
         WHERE ${OWN_SESSION} AND s.user_id = ? AND ((${count}) < ${VAULTS_MAX} AND ${count} AND created_at > ?) < ${VAULTS_PER_DAY}) OR ${count} AND vault_id = ?) = 1)
         ON CONFLICT (user_id, vault_id) DO UPDATE SET device_mark = excluded.device_mark, opened_at = excluded.opened_at
         RETURNING key_sealed`,
        [vaultId, sealed, at, at, tokenHash, userId, userId, userId, dayAgo, userId, vaultId],
      ],
    ]);
    return row ? this.open(row.key_sealed, userId, vaultId) : null;
  }

  /** Ключ существующего хранилища. Новый здесь не создаётся: приложение само решает, что делать с файлом без ключа. */
  async find({ userId, vaultId, tokenHash }: VaultRequest, now: Date): Promise<FoundKey> {
    const [row] = await this.rows.run([
      [
        `UPDATE site_vault_keys SET opened_at = ?, device_mark = COALESCE(
           (SELECT ${markOf('s')} FROM sessions s WHERE ${OWN_SESSION} AND s.user_id = site_vault_keys.user_id), device_mark)
         WHERE user_id = ? AND vault_id = ? RETURNING key_sealed`,
        [now.toISOString(), tokenHash, userId, vaultId],
      ],
    ]);
    if (row) return { state: 'found', key: this.open(row.key_sealed, userId, vaultId) };
    // Приложение ещё держит вход прежнего человека: его файл откладывать нельзя.
    const others = await this.rows.run([['SELECT key_sealed FROM site_vault_keys WHERE vault_id = ? AND user_id <> ?', [vaultId, userId]]]);
    return { state: others.length > 0 ? 'other_account' : 'missing' };
  }

  /** «Выйти»: только ключи этого устройства. */
  async forgetThisDevice(tokenHash: string): Promise<void> {
    await this.rows.run([[
      `DELETE FROM site_vault_keys WHERE EXISTS (SELECT 1 FROM sessions s
         WHERE ${OWN_SESSION} AND s.user_id = site_vault_keys.user_id AND ${markOf('s')} = site_vault_keys.device_mark)`,
      [tokenHash],
    ]]);
  }

  /** «Выйти на других»: всё, кроме этого устройства, даже если сессия там уже истекла. */
  async forgetOtherDevices(tokenHash: string): Promise<void> {
    await this.rows.run([[
      `DELETE FROM site_vault_keys WHERE EXISTS (SELECT 1 FROM sessions s
         WHERE ${OWN_SESSION} AND s.user_id = site_vault_keys.user_id AND ${markOf('s')} <> site_vault_keys.device_mark)`,
      [tokenHash],
    ]]);
  }

  /** Отзыв одного устройства из списка; `sessionId` — начало отпечатка его сессии, как в самом списке. */
  async forgetDevice(tokenHash: string, sessionId: string): Promise<void> {
    await this.rows.run([[
      `DELETE FROM site_vault_keys WHERE EXISTS (SELECT 1 FROM sessions s JOIN sessions other ON other.user_id = s.user_id
         WHERE ${OWN_SESSION} AND substr(other.token_hash, 1, 16) = ? AND other.token_hash <> s.token_hash
           AND other.user_id = site_vault_keys.user_id AND ${markOf('other')} = site_vault_keys.device_mark)`,
      [tokenHash, sessionId],
    ]]);
  }

  /** Удаление кабинета. */
  async forgetCandidate(candidateId: string): Promise<void> {
    await this.rows.run([[
      'DELETE FROM site_vault_keys WHERE user_id IN (SELECT id FROM users WHERE candidate_id = ?)',
      [candidateId],
    ]]);
  }

  async close(): Promise<void> {
    await this.rows.close();
  }

  private open(sealed: string, userId: string, vaultId: string): string {
    return this.texts.open(sealed, `${userId}\0${vaultId}`);
  }
}
