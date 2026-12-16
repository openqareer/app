import { EMAIL_VERIFICATION_MAX_ATTEMPTS } from './emailVerification';
import type { DatabaseSync } from 'node:sqlite';

export interface EmailVerificationRow {
  readonly candidate_id: string;
  readonly code_hash: string | null;
  readonly expires_at: string | null;
  readonly attempts: number;
  readonly last_sent_at: string | null;
  readonly verified_at: string | null;
}

export interface AccountEmailChangeRow {
  readonly candidate_id: string;
  readonly user_id: string;
  readonly current_email: string | null;
  readonly new_email: string;
  readonly code_hash: string;
  readonly expires_at: string;
  readonly attempts: number;
  readonly last_sent_at: string;
}

/**
 * Строки подтверждения почты (B859). SQLite в процессе или PostgreSQL по сети; каждая операция —
 * один запрос, поэтому счётчик попыток и подтверждение не теряются при двух запросах сразу.
 */
export interface EmailVerificationStore {
  read(candidateId: string): Promise<EmailVerificationRow | undefined>;
  writePending(candidateId: string, codeHash: string, expiresAt: string): Promise<void>;
  markVerified(candidateId: string, verifiedAt: string): Promise<void>;
  markSent(candidateId: string, lastSentAt: string): Promise<void>;
  clearPending(candidateId: string): Promise<void>;
  /** Возвращает строку к прежнему виду (или удаляет её, если прежней не было). */
  restore(candidateId: string, row: EmailVerificationRow | undefined): Promise<void>;
  /** Прибавляет неверную попытку, пока адрес не подтверждён; новое число или `null`, если строки нет. */
  addFailedAttempt(candidateId: string): Promise<number | null>;
  /** Ставит подтверждение один раз; `false`, если уже подтверждено или строки нет. */
  /**
   * Подтверждает адрес одним условным UPDATE: только если код тот же, срок не вышел и попытки не исчерпаны
   * (счётчик мог вырасти между чтением строки и этим вызовом). `false` — не подтверждено.
   */
  confirm(candidateId: string, verifiedAt: string, codeHash: string): Promise<boolean>;
  readAccountEmailChange(candidateId: string): Promise<AccountEmailChangeRow | undefined>;
  writeAccountEmailChange(request: AccountEmailChangeRow): Promise<void>;
  deleteAccountEmailChange(candidateId: string): Promise<void>;
}

/** SQLite-реализация на соединении службы входа. */
export class SqliteEmailVerificationStore implements EmailVerificationStore {
  constructor(private readonly database: DatabaseSync) {}

  async read(candidateId: string): Promise<EmailVerificationRow | undefined> {
    return this.database
      .prepare(
        'SELECT candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at FROM email_verifications WHERE candidate_id = ?',
      )
      .get(candidateId) as EmailVerificationRow | undefined;
  }

  async writePending(candidateId: string, codeHash: string, expiresAt: string): Promise<void> {
    this.database
      .prepare(
        `INSERT INTO email_verifications (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
         VALUES (?, ?, ?, 0, NULL, NULL)
         ON CONFLICT(candidate_id) DO UPDATE SET
           code_hash = excluded.code_hash, expires_at = excluded.expires_at,
           attempts = 0, last_sent_at = NULL, verified_at = NULL`,
      )
      .run(candidateId, codeHash, expiresAt);
  }

  async markVerified(candidateId: string, verifiedAt: string): Promise<void> {
    this.database
      .prepare(
        `INSERT INTO email_verifications (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
         VALUES (?, NULL, NULL, 0, NULL, ?)
         ON CONFLICT(candidate_id) DO UPDATE SET
           code_hash = NULL, expires_at = NULL, attempts = 0, last_sent_at = NULL, verified_at = excluded.verified_at`,
      )
      .run(candidateId, verifiedAt);
  }

  async markSent(candidateId: string, lastSentAt: string): Promise<void> {
    this.database
      .prepare('UPDATE email_verifications SET last_sent_at = ? WHERE candidate_id = ?')
      .run(lastSentAt, candidateId);
  }

  async clearPending(candidateId: string): Promise<void> {
    this.database
      .prepare(
        `UPDATE email_verifications SET code_hash = NULL, expires_at = NULL,
         attempts = 0, last_sent_at = NULL, verified_at = NULL WHERE candidate_id = ?`,
      )
      .run(candidateId);
  }

  async restore(candidateId: string, row: EmailVerificationRow | undefined): Promise<void> {
    if (!row) {
      this.database.prepare('DELETE FROM email_verifications WHERE candidate_id = ?').run(candidateId);
      return;
    }
    this.database
      .prepare(
        `UPDATE email_verifications SET code_hash = ?, expires_at = ?, attempts = ?,
         last_sent_at = ?, verified_at = ? WHERE candidate_id = ?`,
      )
      .run(row.code_hash, row.expires_at, row.attempts, row.last_sent_at, row.verified_at, candidateId);
  }

  async addFailedAttempt(candidateId: string): Promise<number | null> {
    const row = this.database
      .prepare(
        `UPDATE email_verifications SET attempts = MIN(attempts + 1, ${EMAIL_VERIFICATION_MAX_ATTEMPTS})
         WHERE candidate_id = ? AND verified_at IS NULL RETURNING attempts`,
      )
      .get(candidateId) as { attempts: number } | undefined;
    return row?.attempts ?? null;
  }

  async confirm(candidateId: string, verifiedAt: string, codeHash: string): Promise<boolean> {
    const result = this.database
      .prepare(
        `UPDATE email_verifications SET verified_at = ?
         WHERE candidate_id = ? AND verified_at IS NULL AND code_hash = ? AND attempts < ? AND expires_at > ?`,
      )
      .run(verifiedAt, candidateId, codeHash, EMAIL_VERIFICATION_MAX_ATTEMPTS, verifiedAt);
    return Number(result.changes) > 0;
  }

  async readAccountEmailChange(candidateId: string): Promise<AccountEmailChangeRow | undefined> {
    return this.database
      .prepare(
        `SELECT candidate_id, user_id, current_email, new_email, code_hash, expires_at, attempts, last_sent_at
         FROM account_email_change_requests WHERE candidate_id = ?`,
      )
      .get(candidateId) as AccountEmailChangeRow | undefined;
  }

  async writeAccountEmailChange(request: AccountEmailChangeRow): Promise<void> {
    this.database
      .prepare(
        `INSERT INTO account_email_change_requests
          (candidate_id, user_id, current_email, new_email, code_hash, expires_at, attempts, last_sent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(candidate_id) DO UPDATE SET
          user_id = excluded.user_id, current_email = excluded.current_email, new_email = excluded.new_email,
          code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = excluded.attempts,
          last_sent_at = excluded.last_sent_at`,
      )
      .run(
        request.candidate_id,
        request.user_id,
        request.current_email,
        request.new_email,
        request.code_hash,
        request.expires_at,
        request.attempts,
        request.last_sent_at,
      );
  }

  async deleteAccountEmailChange(candidateId: string): Promise<void> {
    this.database.prepare('DELETE FROM account_email_change_requests WHERE candidate_id = ?').run(candidateId);
  }
}
