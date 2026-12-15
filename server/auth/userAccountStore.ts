import type { LimitRule } from './limitStore';
import type { UserRow } from './authCoreUtils';
import type { SessionDeletionLog } from './sessionRepository';

export interface NewRegisteredUser {
  readonly id: string;
  readonly username: string;
  readonly email: string | null;
  readonly displayName: string | null;
  readonly passwordSalt: string;
  readonly passwordHash: string;
  readonly candidateId: string;
  readonly timezone: string | null;
  readonly now: string;
}

/** Строка подтверждения почты, которая пишется вместе с учёткой. */
export type VerificationWrite =
  | { readonly kind: 'verified'; readonly candidateId: string; readonly verifiedAt: string }
  | {
      readonly kind: 'pending';
      readonly candidateId: string;
      readonly codeHash: string;
      readonly expiresAt: string;
    };

/** Имя или почта уже заняты: решает уникальное ограничение базы, а не чтение перед записью. */
export class AccountConflictError extends Error {
  constructor(readonly field: 'username' | 'email') {
    super(`account ${field} is already taken`);
    this.name = 'AccountConflictError';
  }
}

export interface ChangeUnverifiedEmailInput {
  readonly userId: string;
  readonly candidateId: string;
  readonly newEmail: string;
  /** Нужно ли этой учётке подтверждение почты вообще (иначе «не требуется»). */
  readonly required: boolean;
  readonly nowMs: number;
  readonly resendMs: number;
  readonly codeHash: string;
  readonly expiresAt: string;
  readonly limit: { readonly keys: readonly string[]; readonly rule: LimitRule };
}

export type ChangeUnverifiedEmailResult =
  | { readonly status: 'ok' }
  | { readonly status: 'email_taken' }
  | { readonly status: 'not_required' }
  | { readonly status: 'too_soon' | 'rate_limited'; readonly retryAfterSeconds: number };

export interface VerifyEmailChangeInput {
  readonly candidateId: string;
  readonly nowMs: number;
  readonly submittedCodeHash: string;
  readonly maxAttempts: number;
}

export type VerifyEmailChangeResult =
  | { readonly status: 'ok'; readonly newEmail: string }
  | { readonly status: 'not_pending' | 'expired' | 'locked' | 'stale' | 'email_taken' }
  | { readonly status: 'invalid_code'; readonly locked: boolean };

export interface NewPassword {
  readonly userId: string;
  readonly salt: string;
  readonly hash: string;
  readonly now: string;
}

export interface NewSession {
  readonly userId: string;
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly now: Date;
  readonly clientDeviceId?: string;
  readonly impersonatedBy?: string;
}

export interface SessionUser {
  readonly user: UserRow;
  readonly impersonatedBy: string | null;
}

/**
 * Хранилище учётных записей и сессий для входа (B859). Все методы асинхронные: за ним может
 * стоять SQLite в процессе или PostgreSQL по сети. Реализация не держит транзакцию между
 * вызовами: всё, что должно быть атомарным, делает один метод (`createSession`).
 */
export interface UserAccountStore {
  findByUsername(username: string): Promise<UserRow | null>;
  findById(userId: string): Promise<UserRow | null>;
  /** Сравнивает по канонической форме адреса, в том числе со старыми записями. */
  findByEmail(email: string): Promise<UserRow | null>;
  /** Выбрасывает ошибку, если имя или почта заняты. */
  insertRegistered(user: NewRegisteredUser): Promise<void>;
  /**
   * Одна операция: учётка и (если нужна) строка подтверждения почты пишутся атомарно.
   * Занятость имени и почты решает уникальное ограничение; при конфликте — `AccountConflictError`,
   * и ничего не записано. Транзакция целиком внутри реализации, вызывающий её не открывает.
   */
  createAccount(user: NewRegisteredUser, verification: VerificationWrite | null): Promise<void>;
  readVerification(candidateId: string): Promise<{ readonly verified: boolean } | null>;
  /** Пользователь по неистёкшей сессии; заблокированного не возвращает. */
  findSessionUser(tokenHash: string, now: string): Promise<SessionUser | null>;
  slideSession(tokenHash: string, lastSeenAt: string, expiresAt: string): Promise<void>;
  /** Атомарно: чистит истёкшие, заменяет сессию того же устройства, вставляет новую. */
  createSession(session: NewSession, log?: SessionDeletionLog): Promise<void>;
  deleteSession(tokenHash: string): Promise<void>;
  setBlocked(userId: string, blockedAt: string | null): Promise<void>;

  /**
   * Одна операция на каждую запись, которой нужна атомарность (B859): транзакцию открывает
   * только реализация, вызывающий её не видит.
   */
  /** Пароль, все сессии и ключи входа без пароля сбрасываются вместе. */
  changePassword(password: NewPassword): Promise<void>;
  /** Заменяет все прежние токены сброса пароля пользователя одним новым. */
  replacePasswordResetToken(userId: string, tokenHash: string, expiresAt: string, now: string): Promise<void>;
  findByResetToken(tokenHash: string, now: string): Promise<UserRow | null>;
  /** Токен гасится один раз; `false`, если его уже погасили. Пароль, сессии и ключи — вместе с ним. */
  consumePasswordReset(tokenHash: string, password: NewPassword): Promise<boolean>;
  changeUnverifiedEmail(input: ChangeUnverifiedEmailInput): Promise<ChangeUnverifiedEmailResult>;
  verifyEmailChange(input: VerifyEmailChangeInput): Promise<VerifyEmailChangeResult>;
}
