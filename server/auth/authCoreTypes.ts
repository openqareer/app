import type { AdminAccessPersistence } from './adminAccessStore';
import type { AdminUserPersistence } from './adminUserStore';
import type { AccountOpsStore } from './accountOpsStore';
import type { AuthStorage } from './authStorage';
import type { EmailVerificationStore } from './emailVerificationStore';
import type { CandidateStore } from '../data/candidateStore';
import type { PasskeyAddedDelivery, PasswordResetDelivery } from './authTypes';
import type { EmailDomainDnsFailure, EmailDomainResolver } from './emailDomainCheck';

/** Rolling sessions expire after 30 days without activity (owner decision 2026-09-20). */
export const SESSION_IDLE_DAYS = 30;
export const SESSION_IDLE_MS = SESSION_IDLE_DAYS * 24 * 60 * 60 * 1_000;
export const PASSWORD_RESET_HOURS = 1;

export interface AuthServiceOptions {
  /** B859: хранение админ-доступа; по умолчанию — SQLite на соединении службы входа. */
  readonly adminAccess?: AdminAccessPersistence;
  /** B859: хранение управления пользователями; по умолчанию — SQLite на соединении службы входа. */
  readonly adminUsers?: AdminUserPersistence;
  /** B859: весь вход целиком на одной базе; задаёт все остальные хранилища сразу, смешивать нельзя. */
  readonly storage?: AuthStorage;
  /** При `storage` согласия на возможности остаются в SQLite: их срок убирает эта функция (число удалённых). */
  readonly capabilityConsentPurge?: (cutoffIso: string, limit: number) => number;
  /** B859: сессии, профиль, согласия и журнал; по умолчанию — SQLite на соединении службы входа. */
  readonly accountOps?: AccountOpsStore;
  /** B859: строки подтверждения почты; по умолчанию — SQLite на соединении службы входа. */
  readonly emailVerificationStore?: EmailVerificationStore;
  databasePath: string;
  /** Секрет, из которого выводится ключ HMAC для ключей лимитов; общий у всех узлов. */
  limitKeySecret?: Buffer;
  onPasswordReset?: (input: PasswordResetDelivery) => Promise<void>;
  onPasskeyAdded?: (input: PasskeyAddedDelivery) => Promise<void>;
  candidateStore?: CandidateStore;
  emailDomainResolver?: EmailDomainResolver;
  emailMxCheckBypassDomains?: readonly string[];
  onEmailDomainDnsFailure?: (failure: EmailDomainDnsFailure) => void;
}
