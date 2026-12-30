import { timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { dropUserPasskeys } from './passkeySchema';
import type { SqliteLimitStore } from './sqliteLimitStore';
import type {
  ChangeUnverifiedEmailInput,
  ChangeUnverifiedEmailResult,
  NewPassword,
  VerifyEmailChangeInput,
  VerifyEmailChangeResult,
} from './userAccountStore';

/** Выполняет `body` одной транзакцией. `body` синхронный: ждать внутри нельзя. */
export function inTransaction<T>(database: DatabaseSync, body: () => T): T {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = body();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      if (database.isTransaction) database.exec('ROLLBACK');
    } catch {
      // SQLite уже откатил сам; причина важнее.
    }
    throw error;
  }
}

/** Пароль меняют и при подозрении на захват: сессии и ключ, добавленный чужим, не переживают смену. */
export function writeNewPassword(database: DatabaseSync, password: NewPassword): void {
  database
    .prepare('UPDATE users SET password_salt = ?, password_hash = ?, updated_at = ? WHERE id = ?')
    .run(password.salt, password.hash, password.now, password.userId);
  database.prepare('DELETE FROM sessions WHERE user_id = ?').run(password.userId);
  dropUserPasskeys(database, password.userId);
}

export function replaceResetToken(
  database: DatabaseSync,
  userId: string,
  tokenHash: string,
  expiresAt: string,
  now: string,
): void {
  database
    .prepare('DELETE FROM password_reset_tokens WHERE user_id = ? OR expires_at <= ?')
    .run(userId, now);
  database
    .prepare(
      `INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, consumed_at, created_at)
       VALUES (?, ?, ?, NULL, ?)`,
    )
    .run(tokenHash, userId, expiresAt, now);
}

export function consumeReset(database: DatabaseSync, tokenHash: string, password: NewPassword): boolean {
  const consumed = database
    .prepare('UPDATE password_reset_tokens SET consumed_at = ? WHERE token_hash = ? AND consumed_at IS NULL')
    .run(password.now, tokenHash);
  if (consumed.changes !== 1) return false;
  writeNewPassword(database, password);
  database
    .prepare('DELETE FROM password_reset_tokens WHERE user_id = ? AND token_hash <> ?')
    .run(password.userId, tokenHash);
  return true;
}

interface VerificationRow {
  last_sent_at: string | null;
  verified_at: string | null;
}

export type FindOwner = (email: string) => { id: string } | null;

export function changeUnverifiedEmail(
  database: DatabaseSync,
  limits: SqliteLimitStore,
  findOwner: FindOwner,
  input: ChangeUnverifiedEmailInput,
): ChangeUnverifiedEmailResult {
  const owner = findOwner(input.newEmail);
  if (owner && owner.id !== input.userId) return { status: 'email_taken' };
  if (!input.required) return { status: 'not_required' };
  const previous = database
    .prepare('SELECT last_sent_at, verified_at FROM email_verifications WHERE candidate_id = ?')
    .get(input.candidateId) as VerificationRow | undefined;
  if (previous?.verified_at) return { status: 'not_required' };
  const wait = resendWait(previous?.last_sent_at ?? null, input.nowMs, input.resendMs);
  if (wait > 0) return { status: 'too_soon', retryAfterSeconds: wait };
  const limited = limits.recordSync(input.limit.keys, input.limit.rule, input.nowMs);
  if (limited !== null) return { status: 'rate_limited', retryAfterSeconds: limited };
  database
    .prepare(
      `INSERT INTO email_verifications
        (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
       VALUES (?, ?, ?, 0, ?, NULL)
       ON CONFLICT(candidate_id) DO UPDATE SET
         code_hash = excluded.code_hash, expires_at = excluded.expires_at,
         attempts = 0, last_sent_at = excluded.last_sent_at, verified_at = NULL`,
    )
    .run(input.candidateId, input.codeHash, input.expiresAt, new Date(input.nowMs).toISOString());
  database
    .prepare('UPDATE users SET email = ?, updated_at = ? WHERE id = ?')
    .run(input.newEmail, new Date(input.nowMs).toISOString(), input.userId);
  return { status: 'ok' };
}

function resendWait(lastSentAt: string | null, nowMs: number, resendMs: number): number {
  if (!lastSentAt) return 0;
  return Math.max(0, Math.ceil((Date.parse(lastSentAt) + resendMs - nowMs) / 1_000));
}

interface EmailChangeRow {
  user_id: string;
  current_email: string | null;
  new_email: string;
  code_hash: string;
  expires_at: string;
  attempts: number;
}

export function verifyEmailChange(
  database: DatabaseSync,
  findOwner: FindOwner,
  input: VerifyEmailChangeInput,
): VerifyEmailChangeResult {
  const request = database
    .prepare('SELECT * FROM account_email_change_requests WHERE candidate_id = ?')
    .get(input.candidateId) as EmailChangeRow | undefined;
  if (!request) return { status: 'not_pending' };
  if (Date.parse(request.expires_at) <= input.nowMs) return { status: 'expired' };
  if (request.attempts >= input.maxAttempts) return { status: 'locked' };
  if (!sameHash(input.submittedCodeHash, request.code_hash)) {
    const attempts = request.attempts + 1;
    database
      .prepare('UPDATE account_email_change_requests SET attempts = ? WHERE candidate_id = ?')
      .run(attempts, input.candidateId);
    return { status: 'invalid_code', locked: attempts >= input.maxAttempts };
  }
  const current = database
    .prepare('SELECT email FROM users WHERE id = ?')
    .get(request.user_id) as { email: string | null } | undefined;
  if (!current || current.email !== request.current_email) return { status: 'stale' };
  const owner = findOwner(request.new_email);
  if (owner && owner.id !== request.user_id) return { status: 'email_taken' };
  database
    .prepare('UPDATE users SET email = ?, updated_at = ? WHERE id = ? AND email IS ?')
    .run(request.new_email, new Date(input.nowMs).toISOString(), request.user_id, request.current_email);
  database.prepare('DELETE FROM account_email_change_requests WHERE candidate_id = ?').run(input.candidateId);
  return { status: 'ok', newEmail: request.new_email };
}

function sameHash(submitted: string, stored: string): boolean {
  const a = Buffer.from(submitted, 'hex');
  const b = Buffer.from(stored, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
