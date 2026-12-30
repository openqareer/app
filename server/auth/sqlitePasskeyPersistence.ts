import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { PASSKEY_SCHEMA } from './passkeySchema';
import type {
  ChallengeRow,
  NewPasskeyRow,
  PasskeyListRow,
  PasskeyPersistence,
  PasskeyPurpose,
  PasskeyRow,
} from './passkeyStore';

/** SQLite-реализация хранения ключей доступа: прежние запросы. */
export class SqlitePasskeyPersistence implements PasskeyPersistence {
  private readonly database: DatabaseSync;

  constructor(databasePath: string) {
    this.database = new DatabaseSync(databasePath);
    this.database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    applySqliteBusyTimeout(this.database);
    this.database.exec(PASSKEY_SCHEMA);
  }

  async close(): Promise<void> {
    this.database.close();
  }

  async createChallenge(
    tokenHash: string,
    userId: string | null,
    purpose: PasskeyPurpose,
    challenge: string,
    expiresAt: string,
    now: string,
  ): Promise<void> {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      this.database.prepare('DELETE FROM passkey_challenges WHERE expires_at <= ?').run(now);
      this.database
        .prepare(
          'INSERT INTO passkey_challenges (token_hash, user_id, purpose, challenge, expires_at) VALUES (?, ?, ?, ?, ?)',
        )
        .run(tokenHash, userId, purpose, challenge, expiresAt);
      this.database.exec('COMMIT');
    } catch (error) {
      try {
        if (this.database.isTransaction) this.database.exec('ROLLBACK');
      } catch {
        // SQLite уже откатил сам; причина важнее.
      }
      throw error;
    }
  }

  async takeChallenge(tokenHash: string): Promise<ChallengeRow | null> {
    return (
      (this.database
        .prepare('DELETE FROM passkey_challenges WHERE token_hash = ? RETURNING user_id, purpose, challenge, expires_at')
        .get(tokenHash) as ChallengeRow | undefined) ?? null
    );
  }

  async addKey(row: NewPasskeyRow): Promise<boolean> {
    const result = this.database
      .prepare(
        `INSERT INTO user_passkeys
           (id, user_id, credential_id, public_key, sign_count, transports_json, backed_up, device_label, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(credential_id) DO NOTHING`,
      )
      .run(
        row.id,
        row.userId,
        row.key.credentialId,
        row.key.publicKey,
        row.key.signCount,
        JSON.stringify(row.key.transports),
        row.key.backedUp ? 1 : 0,
        row.key.deviceLabel,
        row.createdAt,
      );
    return Number(result.changes) === 1;
  }

  async list(userId: string): Promise<PasskeyListRow[]> {
    return this.database
      .prepare(
        'SELECT id, device_label, created_at, last_used_at FROM user_passkeys WHERE user_id = ? ORDER BY created_at DESC, id',
      )
      .all(userId) as unknown as PasskeyListRow[];
  }

  async credentialRows(userId: string): Promise<Array<{ credential_id: string; transports_json: string }>> {
    return this.database
      .prepare('SELECT credential_id, transports_json FROM user_passkeys WHERE user_id = ?')
      .all(userId) as unknown as Array<{ credential_id: string; transports_json: string }>;
  }

  async findByCredentialId(credentialId: string): Promise<PasskeyRow | null> {
    return (
      (this.database
        .prepare(
          `SELECT p.id, p.user_id, u.username, p.credential_id, p.public_key, p.sign_count, p.transports_json
           FROM user_passkeys p JOIN users u ON u.id = p.user_id
           WHERE p.credential_id = ?`,
        )
        .get(credentialId) as PasskeyRow | undefined) ?? null
    );
  }

  async recordUse(id: string, previousCount: number, newCount: number, now: string): Promise<boolean> {
    const result = this.database
      .prepare('UPDATE user_passkeys SET sign_count = ?, last_used_at = ? WHERE id = ? AND sign_count = ?')
      .run(newCount, now, id, previousCount);
    return Number(result.changes) === 1;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const result = this.database.prepare('DELETE FROM user_passkeys WHERE id = ? AND user_id = ?').run(id, userId);
    return Number(result.changes) === 1;
  }
}
