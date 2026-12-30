import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { AttemptScope, FactorRow, LoginChallenge, TwoFactorPersistence } from './twoFactorStore';
import { TWO_FACTOR_SCHEMA } from './twoFactorSchema';

const COLUMNS = {
  login: ['failed_count', 'failed_since'],
  session: ['session_failed_count', 'session_failed_since'],
} as const;

/** SQLite-реализация хранения 2FA: прежние запросы; транзакции целиком внутри одной операции. */
export class SqliteTwoFactorPersistence implements TwoFactorPersistence {
  private readonly database: DatabaseSync;

  constructor(databasePath: string) {
    this.database = new DatabaseSync(databasePath);
    this.database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    applySqliteBusyTimeout(this.database);
    this.database.exec(TWO_FACTOR_SCHEMA);
  }

  async close(): Promise<void> {
    this.database.close();
  }

  async getFactor(userId: string): Promise<FactorRow | null> {
    return (
      (this.database.prepare('SELECT * FROM user_two_factor WHERE user_id = ?').get(userId) as FactorRow | undefined) ??
      null
    );
  }

  async upsertPending(userId: string, pendingCipher: string, now: string): Promise<void> {
    this.database
      .prepare(
        `INSERT INTO user_two_factor (user_id, pending_cipher, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET pending_cipher = excluded.pending_cipher, updated_at = excluded.updated_at`,
      )
      .run(userId, pendingCipher, now);
  }

  async enableWithBackupCodes(
    userId: string,
    pendingCipher: string,
    step: number,
    now: string,
    codeHashes: readonly string[],
  ): Promise<boolean> {
    return this.inTransaction(() => {
      const result = this.database
        .prepare(
          `UPDATE user_two_factor SET secret_cipher = pending_cipher, pending_cipher = NULL, enabled_at = ?,
             last_step = ?, session_failed_count = 0, session_failed_since = NULL, updated_at = ?
           WHERE user_id = ? AND pending_cipher = ?`,
        )
        .run(now, step, now, userId, pendingCipher);
      if (Number(result.changes) !== 1) return false;
      this.writeBackupCodes(userId, codeHashes);
      return true;
    });
  }

  async countUnusedBackupCodes(userId: string): Promise<number> {
    const row = this.database
      .prepare('SELECT COUNT(*) AS n FROM user_two_factor_backup_codes WHERE user_id = ? AND used_at IS NULL')
      .get(userId) as { n: number };
    return row.n;
  }

  async advanceLastStep(userId: string, step: number, now: string): Promise<boolean> {
    const result = this.database
      .prepare('UPDATE user_two_factor SET last_step = ?, updated_at = ? WHERE user_id = ? AND last_step < ?')
      .run(step, now, userId, step);
    return Number(result.changes) === 1;
  }

  async useBackupCode(userId: string, codeHash: string, now: string): Promise<boolean> {
    const result = this.database
      .prepare(
        'UPDATE user_two_factor_backup_codes SET used_at = ? WHERE user_id = ? AND code_hash = ? AND used_at IS NULL',
      )
      .run(now, userId, codeHash);
    return Number(result.changes) === 1;
  }

  async reserveAttempt(
    userId: string,
    scope: AttemptScope,
    now: string,
    windowStart: string,
    max: number,
  ): Promise<boolean> {
    const [count, since] = COLUMNS[scope];
    const result = this.database
      .prepare(
        `UPDATE user_two_factor SET
           ${count} = CASE WHEN ${since} IS NULL OR ${since} <= ? THEN 1 ELSE ${count} + 1 END,
           ${since} = CASE WHEN ${since} IS NULL OR ${since} <= ? THEN ? ELSE ${since} END
         WHERE user_id = ? AND (${since} IS NULL OR ${since} <= ? OR ${count} < ?)`,
      )
      .run(windowStart, windowStart, now, userId, windowStart, max);
    return Number(result.changes) === 1;
  }

  async addFailure(userId: string, scope: AttemptScope, now: string, windowStart: string): Promise<void> {
    const [count, since] = COLUMNS[scope];
    this.database
      .prepare(
        `UPDATE user_two_factor SET
           ${count} = CASE WHEN ${since} IS NULL OR ${since} <= ? THEN 1 ELSE ${count} + 1 END,
           ${since} = CASE WHEN ${since} IS NULL OR ${since} <= ? THEN ? ELSE ${since} END
         WHERE user_id = ?`,
      )
      .run(windowStart, windowStart, now, userId);
  }

  async resetCounter(userId: string, scope: AttemptScope): Promise<void> {
    const [count, since] = COLUMNS[scope];
    this.database.prepare(`UPDATE user_two_factor SET ${count} = 0, ${since} = NULL WHERE user_id = ?`).run(userId);
  }

  async replaceBackupCodes(userId: string, codeHashes: readonly string[]): Promise<void> {
    this.inTransaction(() => this.writeBackupCodes(userId, codeHashes));
  }

  async deleteFactor(userId: string): Promise<void> {
    this.inTransaction(() => {
      this.database.prepare('DELETE FROM user_two_factor_backup_codes WHERE user_id = ?').run(userId);
      this.database.prepare('DELETE FROM two_factor_login_challenges WHERE user_id = ?').run(userId);
      this.database.prepare('DELETE FROM user_two_factor WHERE user_id = ?').run(userId);
    });
  }

  async dropChallenges(userId: string): Promise<void> {
    this.database.prepare('DELETE FROM two_factor_login_challenges WHERE user_id = ?').run(userId);
  }

  async createChallenge(
    tokenHash: string,
    userId: string,
    clientDeviceId: string | null,
    expiresAt: string,
    now: string,
  ): Promise<void> {
    this.inTransaction(() => {
      this.database.prepare('DELETE FROM two_factor_login_challenges WHERE expires_at <= ?').run(now);
      this.database
        .prepare(
          'INSERT INTO two_factor_login_challenges (token_hash, user_id, client_device_id, expires_at) VALUES (?, ?, ?, ?)',
        )
        .run(tokenHash, userId, clientDeviceId, expiresAt);
    });
  }

  async readChallenge(tokenHash: string, now: string, maxAttempts: number): Promise<LoginChallenge | null> {
    const row = this.database
      .prepare(
        `SELECT user_id, client_device_id FROM two_factor_login_challenges
         WHERE token_hash = ? AND expires_at > ? AND attempts < ?`,
      )
      .get(tokenHash, now, maxAttempts) as { user_id: string; client_device_id: string | null } | undefined;
    return row ? { userId: row.user_id, clientDeviceId: row.client_device_id } : null;
  }

  async failChallenge(tokenHash: string): Promise<void> {
    this.database
      .prepare('UPDATE two_factor_login_challenges SET attempts = attempts + 1 WHERE token_hash = ?')
      .run(tokenHash);
  }

  async consumeChallenge(tokenHash: string): Promise<boolean> {
    const result = this.database
      .prepare('DELETE FROM two_factor_login_challenges WHERE token_hash = ?')
      .run(tokenHash);
    return Number(result.changes) === 1;
  }

  private writeBackupCodes(userId: string, codeHashes: readonly string[]): void {
    this.database.prepare('DELETE FROM user_two_factor_backup_codes WHERE user_id = ?').run(userId);
    const insert = this.database.prepare('INSERT INTO user_two_factor_backup_codes (user_id, code_hash) VALUES (?, ?)');
    for (const hash of codeHashes) insert.run(userId, hash);
  }

  /** Тело синхронное: между BEGIN и COMMIT ждать нельзя. */
  private inTransaction<T>(body: () => T): T {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const value = body();
      this.database.exec('COMMIT');
      return value;
    } catch (error) {
      try {
        if (this.database.isTransaction) this.database.exec('ROLLBACK');
      } catch {
        // SQLite уже откатил сам; причина важнее.
      }
      throw error;
    }
  }
}
