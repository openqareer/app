import { EMAIL_VERIFICATION_MAX_ATTEMPTS } from '../emailVerification';
import type { PgPool } from '../../data/postgres/pgPool';
import type {
  AccountEmailChangeRow,
  EmailVerificationRow,
  EmailVerificationStore,
} from '../emailVerificationStore';


/** PostgreSQL-реализация: одна операция — один запрос; число попыток растёт атомарно в самой базе. */
export class PostgresEmailVerificationStore implements EmailVerificationStore {
  constructor(private readonly pool: PgPool) {}

  async read(candidateId: string): Promise<EmailVerificationRow | undefined> {
    const rows = await this.pool.query<EmailVerificationRow>(
      'SELECT candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at FROM email_verifications WHERE candidate_id = $1',
      [candidateId],
    );
    return rows[0];
  }

  async writePending(candidateId: string, codeHash: string, expiresAt: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO email_verifications (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
       VALUES ($1, $2, $3, 0, NULL, NULL)
       ON CONFLICT (candidate_id) DO UPDATE SET
         code_hash = excluded.code_hash, expires_at = excluded.expires_at,
         attempts = 0, last_sent_at = NULL, verified_at = NULL`,
      [candidateId, codeHash, expiresAt],
    );
  }

  async markVerified(candidateId: string, verifiedAt: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO email_verifications (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
       VALUES ($1, NULL, NULL, 0, NULL, $2)
       ON CONFLICT (candidate_id) DO UPDATE SET
         code_hash = NULL, expires_at = NULL, attempts = 0, last_sent_at = NULL, verified_at = excluded.verified_at`,
      [candidateId, verifiedAt],
    );
  }

  async markSent(candidateId: string, lastSentAt: string): Promise<void> {
    await this.pool.query('UPDATE email_verifications SET last_sent_at = $1 WHERE candidate_id = $2', [
      lastSentAt,
      candidateId,
    ]);
  }

  async clearPending(candidateId: string): Promise<void> {
    await this.pool.query(
      `UPDATE email_verifications SET code_hash = NULL, expires_at = NULL,
       attempts = 0, last_sent_at = NULL, verified_at = NULL WHERE candidate_id = $1`,
      [candidateId],
    );
  }

  async restore(candidateId: string, row: EmailVerificationRow | undefined): Promise<void> {
    if (!row) {
      await this.pool.query('DELETE FROM email_verifications WHERE candidate_id = $1', [candidateId]);
      return;
    }
    await this.pool.query(
      `UPDATE email_verifications SET code_hash = $1, expires_at = $2, attempts = $3,
       last_sent_at = $4, verified_at = $5 WHERE candidate_id = $6`,
      [row.code_hash, row.expires_at, row.attempts, row.last_sent_at, row.verified_at, candidateId],
    );
  }

  async addFailedAttempt(candidateId: string): Promise<number | null> {
    const rows = await this.pool.query<{ attempts: number }>(
      `UPDATE email_verifications SET attempts = LEAST(attempts + 1, ${EMAIL_VERIFICATION_MAX_ATTEMPTS})
       WHERE candidate_id = $1 AND verified_at IS NULL RETURNING attempts`,
      [candidateId],
    );
    return rows[0] ? Number(rows[0].attempts) : null;
  }

  async confirm(candidateId: string, verifiedAt: string, codeHash: string): Promise<boolean> {
    const rows = await this.pool.query(
      `UPDATE email_verifications SET verified_at = $1
       WHERE candidate_id = $2 AND verified_at IS NULL AND code_hash = $3 AND attempts < $4 AND expires_at > $1
       RETURNING candidate_id`,
      [verifiedAt, candidateId, codeHash, EMAIL_VERIFICATION_MAX_ATTEMPTS],
    );
    return rows.length > 0;
  }

  async readAccountEmailChange(candidateId: string): Promise<AccountEmailChangeRow | undefined> {
    const rows = await this.pool.query<AccountEmailChangeRow>(
      `SELECT candidate_id, user_id, current_email, new_email, code_hash, expires_at, attempts, last_sent_at
       FROM account_email_change_requests WHERE candidate_id = $1`,
      [candidateId],
    );
    return rows[0];
  }

  async writeAccountEmailChange(request: AccountEmailChangeRow): Promise<void> {
    await this.pool.query(
      `INSERT INTO account_email_change_requests
        (candidate_id, user_id, current_email, new_email, code_hash, expires_at, attempts, last_sent_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (candidate_id) DO UPDATE SET
        user_id = excluded.user_id, current_email = excluded.current_email, new_email = excluded.new_email,
        code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = excluded.attempts,
        last_sent_at = excluded.last_sent_at`,
      [
        request.candidate_id,
        request.user_id,
        request.current_email,
        request.new_email,
        request.code_hash,
        request.expires_at,
        request.attempts,
        request.last_sent_at,
      ],
    );
  }

  async deleteAccountEmailChange(candidateId: string): Promise<void> {
    await this.pool.query('DELETE FROM account_email_change_requests WHERE candidate_id = $1', [candidateId]);
  }
}
