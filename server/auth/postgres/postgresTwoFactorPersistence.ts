import type { PgPool } from '../../data/postgres/pgPool';
import type { AttemptScope, FactorRow, LoginChallenge, TwoFactorPersistence } from '../twoFactorStore';

const COLUMNS = {
  login: ['failed_count', 'failed_since'],
  session: ['session_failed_count', 'session_failed_since'],
} as const;

/** PostgreSQL-реализация хранения 2FA: условные записи дают одноразовость при гонке запросов. */
export class PostgresTwoFactorPersistence implements TwoFactorPersistence {
  constructor(private readonly pool: PgPool) {}

  async close(): Promise<void> {
    // Пул принадлежит тому, кто его создал.
  }

  async getFactor(userId: string): Promise<FactorRow | null> {
    const rows = await this.pool.query<FactorRow>('SELECT * FROM user_two_factor WHERE user_id = $1', [userId]);
    const row = rows[0];
    return row ? { ...row, last_step: Number(row.last_step) } : null;
  }

  async upsertPending(userId: string, pendingCipher: string, now: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO user_two_factor (user_id, pending_cipher, updated_at) VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE SET pending_cipher = EXCLUDED.pending_cipher, updated_at = EXCLUDED.updated_at`,
      [userId, pendingCipher, now],
    );
  }

  async enableWithBackupCodes(
    userId: string,
    pendingCipher: string,
    step: number,
    now: string,
    codeHashes: readonly string[],
  ): Promise<boolean> {
    return this.pool.transaction(async (tx) => {
      const rows = await tx.query(
        `UPDATE user_two_factor SET secret_cipher = pending_cipher, pending_cipher = NULL, enabled_at = $1,
           last_step = $2, session_failed_count = 0, session_failed_since = NULL, updated_at = $1
         WHERE user_id = $3 AND pending_cipher = $4 RETURNING user_id`,
        [now, step, userId, pendingCipher],
      );
      if (rows.length !== 1) return false;
      await this.writeBackupCodes(tx, userId, codeHashes);
      return true;
    });
  }

  async countUnusedBackupCodes(userId: string): Promise<number> {
    const rows = await this.pool.query<{ n: number }>(
      'SELECT COUNT(*)::int AS n FROM user_two_factor_backup_codes WHERE user_id = $1 AND used_at IS NULL',
      [userId],
    );
    return Number(rows[0]?.n ?? 0);
  }

  async advanceLastStep(userId: string, step: number, now: string): Promise<boolean> {
    const rows = await this.pool.query(
      'UPDATE user_two_factor SET last_step = $1, updated_at = $2 WHERE user_id = $3 AND last_step < $1 RETURNING user_id',
      [step, now, userId],
    );
    return rows.length === 1;
  }

  async useBackupCode(userId: string, codeHash: string, now: string): Promise<boolean> {
    const rows = await this.pool.query(
      `UPDATE user_two_factor_backup_codes SET used_at = $1
       WHERE user_id = $2 AND code_hash = $3 AND used_at IS NULL RETURNING code_hash`,
      [now, userId, codeHash],
    );
    return rows.length === 1;
  }

  async reserveAttempt(
    userId: string,
    scope: AttemptScope,
    now: string,
    windowStart: string,
    max: number,
  ): Promise<boolean> {
    const [count, since] = COLUMNS[scope];
    const rows = await this.pool.query(
      `UPDATE user_two_factor SET
         ${count} = CASE WHEN ${since} IS NULL OR ${since} <= $1 THEN 1 ELSE ${count} + 1 END,
         ${since} = CASE WHEN ${since} IS NULL OR ${since} <= $1 THEN $2 ELSE ${since} END
       WHERE user_id = $3 AND (${since} IS NULL OR ${since} <= $1 OR ${count} < $4) RETURNING user_id`,
      [windowStart, now, userId, max],
    );
    return rows.length === 1;
  }

  async addFailure(userId: string, scope: AttemptScope, now: string, windowStart: string): Promise<void> {
    const [count, since] = COLUMNS[scope];
    await this.pool.query(
      `UPDATE user_two_factor SET
         ${count} = CASE WHEN ${since} IS NULL OR ${since} <= $1 THEN 1 ELSE ${count} + 1 END,
         ${since} = CASE WHEN ${since} IS NULL OR ${since} <= $1 THEN $2 ELSE ${since} END
       WHERE user_id = $3`,
      [windowStart, now, userId],
    );
  }

  async resetCounter(userId: string, scope: AttemptScope): Promise<void> {
    const [count, since] = COLUMNS[scope];
    await this.pool.query(`UPDATE user_two_factor SET ${count} = 0, ${since} = NULL WHERE user_id = $1`, [userId]);
  }

  async replaceBackupCodes(userId: string, codeHashes: readonly string[]): Promise<void> {
    await this.pool.transaction((tx) => this.writeBackupCodes(tx, userId, codeHashes));
  }

  async deleteFactor(userId: string): Promise<void> {
    await this.pool.transaction(async (tx) => {
      await tx.query('DELETE FROM user_two_factor_backup_codes WHERE user_id = $1', [userId]);
      await tx.query('DELETE FROM two_factor_login_challenges WHERE user_id = $1', [userId]);
      await tx.query('DELETE FROM user_two_factor WHERE user_id = $1', [userId]);
    });
  }

  async dropChallenges(userId: string): Promise<void> {
    await this.pool.query('DELETE FROM two_factor_login_challenges WHERE user_id = $1', [userId]);
  }

  async createChallenge(
    tokenHash: string,
    userId: string,
    clientDeviceId: string | null,
    expiresAt: string,
    now: string,
  ): Promise<void> {
    await this.pool.transaction(async (tx) => {
      await tx.query('DELETE FROM two_factor_login_challenges WHERE expires_at <= $1', [now]);
      await tx.query(
        'INSERT INTO two_factor_login_challenges (token_hash, user_id, client_device_id, expires_at) VALUES ($1, $2, $3, $4)',
        [tokenHash, userId, clientDeviceId, expiresAt],
      );
    });
  }

  async readChallenge(tokenHash: string, now: string, maxAttempts: number): Promise<LoginChallenge | null> {
    const rows = await this.pool.query<{ user_id: string; client_device_id: string | null }>(
      `SELECT user_id, client_device_id FROM two_factor_login_challenges
       WHERE token_hash = $1 AND expires_at > $2 AND attempts < $3`,
      [tokenHash, now, maxAttempts],
    );
    const row = rows[0];
    return row ? { userId: row.user_id, clientDeviceId: row.client_device_id } : null;
  }

  async failChallenge(tokenHash: string): Promise<void> {
    await this.pool.query('UPDATE two_factor_login_challenges SET attempts = attempts + 1 WHERE token_hash = $1', [
      tokenHash,
    ]);
  }

  async consumeChallenge(tokenHash: string): Promise<boolean> {
    const rows = await this.pool.query(
      'DELETE FROM two_factor_login_challenges WHERE token_hash = $1 RETURNING token_hash',
      [tokenHash],
    );
    return rows.length === 1;
  }

  private async writeBackupCodes(
    tx: { query(text: string, params?: readonly string[]): Promise<readonly object[]> },
    userId: string,
    codeHashes: readonly string[],
  ): Promise<void> {
    await tx.query('DELETE FROM user_two_factor_backup_codes WHERE user_id = $1', [userId]);
    for (const hash of codeHashes) {
      await tx.query('INSERT INTO user_two_factor_backup_codes (user_id, code_hash) VALUES ($1, $2)', [userId, hash]);
    }
  }
}
