import type { PgPool } from '../../data/postgres/pgPool';
import type {
  ChallengeRow,
  NewPasskeyRow,
  PasskeyListRow,
  PasskeyPersistence,
  PasskeyPurpose,
  PasskeyRow,
} from '../passkeyStore';

/** PostgreSQL-реализация хранения ключей доступа; одноразовость — `DELETE … RETURNING` и условный `UPDATE`. */
export class PostgresPasskeyPersistence implements PasskeyPersistence {
  constructor(private readonly pool: PgPool) {}

  async close(): Promise<void> {
    // Пул принадлежит тому, кто его создал.
  }

  async createChallenge(
    tokenHash: string,
    userId: string | null,
    purpose: PasskeyPurpose,
    challenge: string,
    expiresAt: string,
    now: string,
  ): Promise<void> {
    await this.pool.transaction(async (tx) => {
      await tx.query('DELETE FROM passkey_challenges WHERE expires_at <= $1', [now]);
      await tx.query(
        'INSERT INTO passkey_challenges (token_hash, user_id, purpose, challenge, expires_at) VALUES ($1, $2, $3, $4, $5)',
        [tokenHash, userId, purpose, challenge, expiresAt],
      );
    });
  }

  async takeChallenge(tokenHash: string): Promise<ChallengeRow | null> {
    const rows = await this.pool.query<ChallengeRow>(
      'DELETE FROM passkey_challenges WHERE token_hash = $1 RETURNING user_id, purpose, challenge, expires_at',
      [tokenHash],
    );
    return rows[0] ?? null;
  }

  async addKey(row: NewPasskeyRow): Promise<boolean> {
    const rows = await this.pool.query(
      `INSERT INTO user_passkeys
         (id, user_id, credential_id, public_key, sign_count, transports_json, backed_up, device_label, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (credential_id) DO NOTHING RETURNING id`,
      [
        row.id,
        row.userId,
        row.key.credentialId,
        Buffer.from(row.key.publicKey),
        row.key.signCount,
        JSON.stringify(row.key.transports),
        row.key.backedUp ? 1 : 0,
        row.key.deviceLabel,
        row.createdAt,
      ],
    );
    return rows.length === 1;
  }

  async list(userId: string): Promise<PasskeyListRow[]> {
    return [
      ...(await this.pool.query<PasskeyListRow>(
        'SELECT id, device_label, created_at, last_used_at FROM user_passkeys WHERE user_id = $1 ORDER BY created_at DESC, id',
        [userId],
      )),
    ];
  }

  async credentialRows(userId: string): Promise<Array<{ credential_id: string; transports_json: string }>> {
    return [
      ...(await this.pool.query<{ credential_id: string; transports_json: string }>(
        'SELECT credential_id, transports_json FROM user_passkeys WHERE user_id = $1',
        [userId],
      )),
    ];
  }

  async findByCredentialId(credentialId: string): Promise<PasskeyRow | null> {
    const rows = await this.pool.query<PasskeyRow>(
      `SELECT p.id, p.user_id, u.username, p.credential_id, p.public_key, p.sign_count, p.transports_json
       FROM user_passkeys p JOIN users u ON u.id = p.user_id
       WHERE p.credential_id = $1`,
      [credentialId],
    );
    return rows[0] ?? null;
  }

  async recordUse(id: string, previousCount: number, newCount: number, now: string): Promise<boolean> {
    const rows = await this.pool.query(
      'UPDATE user_passkeys SET sign_count = $1, last_used_at = $2 WHERE id = $3 AND sign_count = $4 RETURNING id',
      [newCount, now, id, previousCount],
    );
    return rows.length === 1;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const rows = await this.pool.query('DELETE FROM user_passkeys WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]);
    return rows.length === 1;
  }
}
