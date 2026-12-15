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
}
