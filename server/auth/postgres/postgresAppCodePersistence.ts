import type { PgPool } from '../../data/postgres/pgPool';
import type { AppCodePersistence, AppCodeRow } from '../appCodeStore';

export class PostgresAppCodePersistence implements AppCodePersistence {
  constructor(private readonly pool: PgPool) {}

  async insert(row: { codeHash: string; userId: string; challengeHash: string; createdAt: string; expiresAt: string }): Promise<void> {
    await this.pool.transaction(async (tx) => {
      await tx.query('DELETE FROM app_sign_in_codes WHERE expires_at <= $1', [row.createdAt]);
      await tx.query(
        'INSERT INTO app_sign_in_codes (code_hash, user_id, challenge_hash, created_at, expires_at) VALUES ($1, $2, $3, $4, $5)',
        [row.codeHash, row.userId, row.challengeHash, row.createdAt, row.expiresAt],
      );
    });
  }

  async take(codeHash: string): Promise<AppCodeRow | undefined> {
    const rows = await this.pool.query<AppCodeRow>(
      'DELETE FROM app_sign_in_codes WHERE code_hash = $1 RETURNING user_id, challenge_hash, expires_at',
      [codeHash],
    );
    return rows[0];
  }

  async close(): Promise<void> {
    // Пул общий с остальным входом и закрывается вместе с ним.
  }
}
