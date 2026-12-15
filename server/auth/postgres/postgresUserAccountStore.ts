import { timingSafeEqual } from 'node:crypto';
import { uniqueViolationOf, type PgPool, type PgSession } from '../../data/postgres/pgPool';
import type { UserRow } from '../authCoreUtils';
import { USER_SELECT } from '../authServiceCoreQueries';
import { canonicalizeEmail } from '../emailNormalization';
import {
  LEGACY_SESSION_IDLE_MS,
  hashClientDeviceId,
  logSessionDeletions,
  type SessionDeletion,
  type SessionDeletionLog,
} from '../sessionRepository';
import {
  AccountConflictError,
  type ChangeUnverifiedEmailInput,
  type ChangeUnverifiedEmailResult,
  type NewPassword,
  type NewRegisteredUser,
  type NewSession,
  type SessionUser,
  type UserAccountStore,
  type VerificationWrite,
  type VerifyEmailChangeInput,
  type VerifyEmailChangeResult,
} from '../userAccountStore';
import type { PostgresLimitStore } from './postgresLimitStore';

/** Все три условия идут по индексам (`email_canonical`, `lower(email)`); проверяется планом в тесте. */
export const FIND_BY_EMAIL_SQL = `${USER_SELECT}
  WHERE users.email_canonical = $1 OR lower(users.email) = $1 OR lower(users.email) = $2 LIMIT 1`;

/**
 * PostgreSQL-реализация хранилища учётных записей (B859). Каждая операция интерфейса — одна
 * транзакция на одном соединении; повторять её автоматически нельзя (см. `PgCommitOutcomeUnknownError`).
 */
export class PostgresUserAccountStore implements UserAccountStore {
  constructor(
    private readonly pool: PgPool,
    private readonly limits: PostgresLimitStore,
  ) {}

  async findByUsername(username: string): Promise<UserRow | null> {
    return this.one(this.pool, `${USER_SELECT} WHERE users.username = $1`, [username]);
  }

  async findById(userId: string): Promise<UserRow | null> {
    return this.one(this.pool, `${USER_SELECT} WHERE users.id = $1`, [userId]);
  }

  async findByEmail(email: string): Promise<UserRow | null> {
    return this.findByEmailOn(this.pool, email);
  }

  private async findByEmailOn(session: PgSession, email: string): Promise<UserRow | null> {
    const canonical = canonicalizeEmail(email);
    const raw = email.trim().toLowerCase();
    const direct = await this.one(session, FIND_BY_EMAIL_SQL, [canonical, raw]);
    if (direct) return direct;
    // Старые строки без канонической формы (до заполнения) — только они, не вся таблица.
    const legacy = await session.query<{ id: string; email: string }>(
      'SELECT id, email FROM users WHERE email IS NOT NULL AND email_canonical IS NULL',
    );
    const match = legacy.find((user) => canonicalizeEmail(user.email) === canonical);
    return match ? this.one(session, `${USER_SELECT} WHERE users.id = $1`, [match.id]) : null;
  }

  async insertRegistered(user: NewRegisteredUser): Promise<void> {
    await this.pool.transaction((tx) => this.insertOn(tx, user)).catch(rethrowConflict);
  }

  async createAccount(user: NewRegisteredUser, verification: VerificationWrite | null): Promise<void> {
    await this.pool
      .transaction(async (tx) => {
        await this.insertOn(tx, user);
        if (verification) await writeVerification(tx, verification);
      })
      .catch(rethrowConflict);
  }

  private async insertOn(tx: PgSession, user: NewRegisteredUser): Promise<void> {
    await tx.query(
      `INSERT INTO users
        (id, username, email, email_canonical, display_name, role, password_salt, password_hash,
         candidate_id, is_test, created_at, updated_at, profile_updated_at, timezone)
       VALUES ($1, $2, $3, $4, $5, 'candidate', $6, $7, $8, 0, $9, $9, $9, $10)`,
      [
        user.id,
        user.username,
        user.email,
        user.email ? canonicalizeEmail(user.email) : null,
        user.displayName,
        user.passwordSalt,
        user.passwordHash,
        user.candidateId,
        user.now,
        user.timezone,
      ],
    );
  }

  async readVerification(candidateId: string): Promise<{ readonly verified: boolean } | null> {
    const rows = await this.pool.query<{ verified_at: string | null }>(
      'SELECT verified_at FROM email_verifications WHERE candidate_id = $1',
      [candidateId],
    );
    return rows[0] ? { verified: rows[0].verified_at !== null } : null;
  }

  async findSessionUser(tokenHash: string, now: string): Promise<SessionUser | null> {
    const user = await this.one(
      this.pool,
      `${USER_SELECT}
       JOIN sessions ON sessions.user_id = users.id
       WHERE sessions.token_hash = $1 AND sessions.expires_at > $2 AND users.blocked_at IS NULL`,
      [tokenHash, now],
    );
    if (!user) return null;
    const rows = await this.pool.query<{ impersonated_by: string | null }>(
      'SELECT impersonated_by FROM sessions WHERE token_hash = $1',
      [tokenHash],
    );
    return { user, impersonatedBy: rows[0]?.impersonated_by ?? null };
  }

  async slideSession(tokenHash: string, lastSeenAt: string, expiresAt: string): Promise<void> {
    await this.pool.query('UPDATE sessions SET last_seen_at = $1, expires_at = $2 WHERE token_hash = $3', [
      lastSeenAt,
      expiresAt,
      tokenHash,
    ]);
  }

  async createSession(session: NewSession, log?: SessionDeletionLog): Promise<void> {
    const deviceIdHash = hashClientDeviceId(session.clientDeviceId);
    const deletions = await this.pool.transaction(async (tx) => {
      const found: SessionDeletion[] = [];
      found.push({
        reason: 'expired',
        deleted: await deleted(tx, 'DELETE FROM sessions WHERE expires_at <= $1', [session.now.toISOString()]),
      });
      if (deviceIdHash) {
        found.push({
          reason: 'same-device-login',
          deleted: await deleted(tx, 'DELETE FROM sessions WHERE user_id = $1 AND device_id_hash = $2', [
            session.userId,
            deviceIdHash,
          ]),
        });
        const staleBefore = new Date(session.now.getTime() - LEGACY_SESSION_IDLE_MS).toISOString();
        found.push({
          reason: 'stale-legacy-session',
          deleted: await deleted(
            tx,
            'DELETE FROM sessions WHERE user_id = $1 AND device_id_hash IS NULL AND last_seen_at < $2',
            [session.userId, staleBefore],
          ),
        });
      }
      await tx.query(
        `INSERT INTO sessions
          (token_hash, user_id, expires_at, created_at, last_seen_at, device_id_hash, impersonated_by)
         VALUES ($1, $2, $3, $4, $4, $5, $6)`,
        [
          session.tokenHash,
          session.userId,
          session.expiresAt.toISOString(),
          session.now.toISOString(),
          deviceIdHash,
          session.impersonatedBy ?? null,
        ],
      );
      return found;
    });
    logSessionDeletions(log, deletions, session.userId, deviceIdHash);
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
  }

  async setBlocked(userId: string, blockedAt: string | null): Promise<void> {
    await this.pool.query('UPDATE users SET blocked_at = $1 WHERE id = $2', [blockedAt, userId]);
  }

  async changePassword(password: NewPassword): Promise<void> {
    await this.pool.transaction((tx) => writeNewPassword(tx, password));
  }

  async replacePasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresAt: string,
    now: string,
  ): Promise<void> {
    await this.pool.transaction(async (tx) => {
      await tx.query('DELETE FROM password_reset_tokens WHERE user_id = $1 OR expires_at <= $2', [userId, now]);
      await tx.query(
        `INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, consumed_at, created_at)
         VALUES ($1, $2, $3, NULL, $4)`,
        [tokenHash, userId, expiresAt, now],
      );
    });
  }

  async findByResetToken(tokenHash: string, now: string): Promise<UserRow | null> {
    return this.one(
      this.pool,
      `${USER_SELECT}
       JOIN password_reset_tokens ON password_reset_tokens.user_id = users.id
       WHERE password_reset_tokens.token_hash = $1
         AND password_reset_tokens.consumed_at IS NULL
         AND password_reset_tokens.expires_at > $2`,
      [tokenHash, now],
    );
  }

  async consumePasswordReset(tokenHash: string, password: NewPassword): Promise<boolean> {
    return this.pool.transaction(async (tx) => {
      // Второй одновременный запрос ждёт строку и после снятия блокировки видит consumed_at: 0 строк.
      const consumed = await tx.query(
        `UPDATE password_reset_tokens SET consumed_at = $1
         WHERE token_hash = $2 AND consumed_at IS NULL RETURNING token_hash`,
        [password.now, tokenHash],
      );
      if (consumed.length !== 1) return false;
      await writeNewPassword(tx, password);
      await tx.query('DELETE FROM password_reset_tokens WHERE user_id = $1 AND token_hash <> $2', [
        password.userId,
        tokenHash,
      ]);
      return true;
    });
  }

  async changeUnverifiedEmail(input: ChangeUnverifiedEmailInput): Promise<ChangeUnverifiedEmailResult> {
    try {
      return await this.pool.transaction((tx) => this.changeEmailOn(tx, input));
    } catch (error) {
      if (error instanceof AccountConflictError) return { status: 'email_taken' };
      throw error;
    }
  }

  private async changeEmailOn(tx: PgSession, input: ChangeUnverifiedEmailInput): Promise<ChangeUnverifiedEmailResult> {
    const owner = await this.findByEmailOn(tx, input.newEmail);
    if (owner && owner.id !== input.userId) return { status: 'email_taken' };
    if (!input.required) return { status: 'not_required' };
    const previous = await tx.query<{ last_sent_at: string | null; verified_at: string | null }>(
      'SELECT last_sent_at, verified_at FROM email_verifications WHERE candidate_id = $1 FOR UPDATE',
      [input.candidateId],
    );
    if (previous[0]?.verified_at) return { status: 'not_required' };
    const wait = resendWait(previous[0]?.last_sent_at ?? null, input.nowMs, input.resendMs);
    if (wait > 0) return { status: 'too_soon', retryAfterSeconds: wait };
    const limited = await this.limits.recordOn(tx, input.limit.keys, input.limit.rule, input.nowMs);
    if (limited !== null) return { status: 'rate_limited', retryAfterSeconds: limited };
    const sentAt = new Date(input.nowMs).toISOString();
    await tx.query(
      `INSERT INTO email_verifications (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
       VALUES ($1, $2, $3, 0, $4, NULL)
       ON CONFLICT (candidate_id) DO UPDATE SET
         code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
         attempts = 0, last_sent_at = EXCLUDED.last_sent_at, verified_at = NULL`,
      [input.candidateId, input.codeHash, input.expiresAt, sentAt],
    );
    await this.setEmail(tx, input.userId, input.newEmail, sentAt, undefined);
    return { status: 'ok' };
  }

  /** Уникальные индексы решают гонку двух смен на один адрес. */
  private async setEmail(
    tx: PgSession,
    userId: string,
    email: string,
    now: string,
    expectedCurrent: string | null | undefined,
  ): Promise<void> {
    try {
      const guard = expectedCurrent === undefined ? '' : ' AND email IS NOT DISTINCT FROM $5';
      const params = [email, canonicalizeEmail(email), now, userId, ...(expectedCurrent === undefined ? [] : [expectedCurrent])];
      await tx.query(
        `UPDATE users SET email = $1, email_canonical = $2, updated_at = $3 WHERE id = $4${guard}`,
        params,
      );
    } catch (error) {
      if (uniqueViolationOf(error)) throw new AccountConflictError('email');
      throw error;
    }
  }

  async verifyEmailChange(input: VerifyEmailChangeInput): Promise<VerifyEmailChangeResult> {
    try {
      return await this.pool.transaction((tx) => this.verifyChangeOn(tx, input));
    } catch (error) {
      if (error instanceof AccountConflictError) return { status: 'email_taken' };
      throw error;
    }
  }

  private async verifyChangeOn(tx: PgSession, input: VerifyEmailChangeInput): Promise<VerifyEmailChangeResult> {
    const rows = await tx.query<{
      user_id: string;
      current_email: string | null;
      new_email: string;
      code_hash: string;
      expires_at: string;
      attempts: number;
    }>('SELECT * FROM account_email_change_requests WHERE candidate_id = $1 FOR UPDATE', [input.candidateId]);
    const request = rows[0];
    if (!request) return { status: 'not_pending' };
    if (Date.parse(request.expires_at) <= input.nowMs) return { status: 'expired' };
    if (request.attempts >= input.maxAttempts) return { status: 'locked' };
    if (!sameHash(input.submittedCodeHash, request.code_hash)) {
      const attempts = request.attempts + 1;
      await tx.query('UPDATE account_email_change_requests SET attempts = $1 WHERE candidate_id = $2', [
        attempts,
        input.candidateId,
      ]);
      return { status: 'invalid_code', locked: attempts >= input.maxAttempts };
    }
    const current = await tx.query<{ email: string | null }>('SELECT email FROM users WHERE id = $1 FOR UPDATE', [
      request.user_id,
    ]);
    if (!current[0] || current[0].email !== request.current_email) return { status: 'stale' };
    const owner = await this.findByEmailOn(tx, request.new_email);
    if (owner && owner.id !== request.user_id) return { status: 'email_taken' };
    await this.setEmail(tx, request.user_id, request.new_email, new Date(input.nowMs).toISOString(), request.current_email);
    await tx.query('DELETE FROM account_email_change_requests WHERE candidate_id = $1', [input.candidateId]);
    return { status: 'ok', newEmail: request.new_email };
  }

  private async one(session: PgSession, sql: string, params: readonly string[]): Promise<UserRow | null> {
    const rows = await session.query<UserRow>(sql, params);
    return rows[0] ?? null;
  }
}

async function writeNewPassword(tx: PgSession, password: NewPassword): Promise<void> {
  await tx.query('UPDATE users SET password_salt = $1, password_hash = $2, updated_at = $3 WHERE id = $4', [
    password.salt,
    password.hash,
    password.now,
    password.userId,
  ]);
  await tx.query('DELETE FROM sessions WHERE user_id = $1', [password.userId]);
  await tx.query('DELETE FROM user_passkeys WHERE user_id = $1', [password.userId]);
}

async function writeVerification(tx: PgSession, write: VerificationWrite): Promise<void> {
  if (write.kind === 'verified') {
    await tx.query(
      `INSERT INTO email_verifications (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
       VALUES ($1, NULL, NULL, 0, NULL, $2)
       ON CONFLICT (candidate_id) DO UPDATE SET
         code_hash = NULL, expires_at = NULL, attempts = 0, last_sent_at = NULL, verified_at = EXCLUDED.verified_at`,
      [write.candidateId, write.verifiedAt],
    );
    return;
  }
  await tx.query(
    `INSERT INTO email_verifications (candidate_id, code_hash, expires_at, attempts, last_sent_at, verified_at)
     VALUES ($1, $2, $3, 0, NULL, NULL)
     ON CONFLICT (candidate_id) DO UPDATE SET
       code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
       attempts = 0, last_sent_at = NULL, verified_at = NULL`,
    [write.candidateId, write.codeHash, write.expiresAt],
  );
}

async function deleted(tx: PgSession, sql: string, params: readonly string[]): Promise<number> {
  const rows = await tx.query(`WITH gone AS (${sql} RETURNING 1) SELECT 1 AS one FROM gone`, params);
  return rows.length;
}

function rethrowConflict(error: unknown): never {
  const violation = uniqueViolationOf(error);
  if (violation?.constraint?.startsWith('users_username')) throw new AccountConflictError('username');
  if (violation?.constraint?.startsWith('users_email')) throw new AccountConflictError('email');
  throw error;
}

function resendWait(lastSentAt: string | null, nowMs: number, resendMs: number): number {
  if (!lastSentAt) return 0;
  return Math.max(0, Math.ceil((Date.parse(lastSentAt) + resendMs - nowMs) / 1_000));
}

function sameHash(submitted: string, stored: string): boolean {
  const a = Buffer.from(submitted, 'hex');
  const b = Buffer.from(stored, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}
