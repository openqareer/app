import type { DatabaseSync } from 'node:sqlite';
import { writeUnlessBusy } from '../data/sqliteBriefLock';
import type { UserRow } from './authCoreUtils';
import { SqliteLimitStore } from './sqliteLimitStore';
import * as ops from './sqliteAccountSecurityOps';
import { USER_SELECT } from './authServiceCoreQueries';
import { canonicalizeEmail } from './emailNormalization';
import { storeAuthSession } from './sessionRepository';
import {
  AccountConflictError,
  type VerificationWrite,
  type ChangeUnverifiedEmailInput,
  type ChangeUnverifiedEmailResult,
  type NewPassword,
  type VerifyEmailChangeInput,
  type VerifyEmailChangeResult,
  type NewRegisteredUser,
  type NewSession,
  type SessionUser,
  type UserAccountStore,
} from './userAccountStore';
import { writeVerificationSync } from './verificationWrite';

/** SQLite-реализация: прежнее поведение, перенесено без изменений. */
export class SqliteUserAccountStore implements UserAccountStore {
  private readonly limits: SqliteLimitStore;

  constructor(
    private readonly database: DatabaseSync,
    limits: SqliteLimitStore,
  ) {
    this.limits = limits;
  }

  async findByUsername(username: string): Promise<UserRow | null> {
    return this.findByUsernameSync(username);
  }

  async findById(userId: string): Promise<UserRow | null> {
    return this.findByIdSync(userId);
  }

  async findByEmail(email: string): Promise<UserRow | null> {
    return this.findByEmailSync(email);
  }

  /**
   * Синхронные чтения только для кода, который уже держит транзакцию SQLite: между BEGIN и COMMIT
   * нельзя ждать. Не входят в интерфейс; уйдут вместе с этим кодом, когда подтверждение почты
   * переедет в хранилище.
   */
  findByIdSync(userId: string): UserRow | null {
    return this.one(`${USER_SELECT} WHERE users.id = ?`, userId);
  }

  findByEmailSync(email: string): UserRow | null {
    const canonical = canonicalizeEmail(email);
    const raw = email.trim().toLowerCase();
    const direct = this.one(
      `${USER_SELECT} WHERE lower(users.email) = ? OR lower(users.email) = ?`,
      canonical,
      raw,
    );
    if (direct) return direct;
    const legacy = this.database
      .prepare('SELECT id, email FROM users WHERE email IS NOT NULL')
      .all() as Array<{ id: string; email: string }>;
    const match = legacy.find((user) => canonicalizeEmail(user.email) === canonical);
    return match ? this.findByIdSync(match.id) : null;
  }

  async insertRegistered(user: NewRegisteredUser): Promise<void> {
    this.insertRegisteredSync(user);
  }

  async createAccount(user: NewRegisteredUser, verification: VerificationWrite | null): Promise<void> {
    // Один синхронный блок: между BEGIN и COMMIT нет await, чужой запрос не вклинится.
    this.database.exec('BEGIN IMMEDIATE');
    try {
      this.insertRegisteredSync(user);
      if (verification) writeVerificationSync(this.database, verification);
      this.database.exec('COMMIT');
    } catch (error) {
      try {
        if (this.database.isTransaction) this.database.exec('ROLLBACK');
      } catch {
        // SQLite уже откатил транзакцию сам; причина важнее.
      }
      throw conflictOf(error) ?? error;
    }
  }

  async readVerification(candidateId: string): Promise<{ readonly verified: boolean } | null> {
    const row = this.database
      .prepare('SELECT verified_at FROM email_verifications WHERE candidate_id = ?')
      .get(candidateId) as { verified_at: string | null } | undefined;
    return row ? { verified: row.verified_at !== null } : null;
  }

  findByUsernameSync(username: string): UserRow | null {
    return this.one(`${USER_SELECT} WHERE users.username = ?`, username);
  }

  insertRegisteredSync(user: NewRegisteredUser): void {
    this.database
      .prepare(
        `INSERT INTO users
        (id, username, email, display_name, role, password_salt,
         password_hash, candidate_id, is_test, created_at, updated_at,
         profile_updated_at, timezone)
       VALUES (?, ?, ?, ?, 'candidate', ?, ?, ?, 0, ?, ?, ?, ?)`,
      )
      .run(
        user.id,
        user.username,
        user.email,
        user.displayName,
        user.passwordSalt,
        user.passwordHash,
        user.candidateId,
        user.now,
        user.now,
        user.now,
        user.timezone,
      );
  }

  async findSessionUser(tokenHash: string, now: string): Promise<SessionUser | null> {
    const user = this.one(
      `${USER_SELECT}
       JOIN sessions ON sessions.user_id = users.id
       WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.blocked_at IS NULL`,
      tokenHash,
      now,
    );
    if (!user) return null;
    const session = this.database
      .prepare('SELECT impersonated_by FROM sessions WHERE token_hash = ?')
      .get(tokenHash) as { impersonated_by: string | null } | undefined;
    return { user, impersonatedBy: session?.impersonated_by ?? null };
  }

  async slideSession(tokenHash: string, lastSeenAt: string, expiresAt: string): Promise<void> {
    // Сдвиг идёт на каждом запросе: занятую базу не ждём, срок сдвинет следующий запрос.
    writeUnlessBusy(this.database, () => {
      this.database
        .prepare('UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?')
        .run(lastSeenAt, expiresAt, tokenHash);
    });
  }

  async createSession(
    session: NewSession,
    log?: Parameters<UserAccountStore['createSession']>[1],
  ): Promise<void> {
    // Синхронная функция: между BEGIN и COMMIT нет ни одного await.
    storeAuthSession(this.database, session, log);
  }

  async changePassword(password: NewPassword): Promise<void> {
    ops.inTransaction(this.database, () => ops.writeNewPassword(this.database, password));
  }

  async replacePasswordResetToken(
    userId: string,
    tokenHash: string,
    expiresAt: string,
    now: string,
  ): Promise<void> {
    ops.inTransaction(this.database, () =>
      ops.replaceResetToken(this.database, userId, tokenHash, expiresAt, now),
    );
  }

  async findByResetToken(tokenHash: string, now: string): Promise<UserRow | null> {
    return this.one(
      `${USER_SELECT}
       JOIN password_reset_tokens ON password_reset_tokens.user_id = users.id
       WHERE password_reset_tokens.token_hash = ?
         AND password_reset_tokens.consumed_at IS NULL
         AND password_reset_tokens.expires_at > ?`,
      tokenHash,
      now,
    );
  }

  async consumePasswordReset(tokenHash: string, password: NewPassword): Promise<boolean> {
    return ops.inTransaction(this.database, () => ops.consumeReset(this.database, tokenHash, password));
  }

  async changeUnverifiedEmail(input: ChangeUnverifiedEmailInput): Promise<ChangeUnverifiedEmailResult> {
    return ops.inTransaction(this.database, () =>
      ops.changeUnverifiedEmail(this.database, this.limits, (email) => this.findByEmailSync(email), input),
    );
  }

  async verifyEmailChange(input: VerifyEmailChangeInput): Promise<VerifyEmailChangeResult> {
    return ops.inTransaction(this.database, () =>
      ops.verifyEmailChange(this.database, (email) => this.findByEmailSync(email), input),
    );
  }

  async deleteSession(tokenHash: string): Promise<void> {
    this.database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  }

  async setBlocked(userId: string, blockedAt: string | null): Promise<void> {
    this.database.prepare('UPDATE users SET blocked_at = ? WHERE id = ?').run(blockedAt, userId);
  }

  private one(sql: string, ...params: string[]): UserRow | null {
    return (this.database.prepare(sql).get(...params) as UserRow | undefined) ?? null;
  }
}

function conflictOf(error: unknown): AccountConflictError | null {
  const message = error instanceof Error ? error.message : '';
  if (/UNIQUE constraint failed: users\.username/u.test(message)) return new AccountConflictError('username');
  if (/UNIQUE constraint failed: users\.email/u.test(message)) {
    return new AccountConflictError('email');
  }
  return null;
}
