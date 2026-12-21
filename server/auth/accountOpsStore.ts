import type { InterfaceLanguage } from '../../shared/i18n/language';
import type { LegalConsentRecord, RetentionSweepResult } from './legalConsentStore';
import type { SessionRow } from './authServiceCoreQueries';

/** Тестовая учётка для посева: пароль уже захеширован, id и дата создания — прежние, если запись была. */
export interface SeedAccountWrite {
  readonly id: string;
  readonly username: string;
  readonly role: 'candidate' | 'admin';
  readonly passwordSalt: string;
  readonly passwordHash: string;
  readonly candidateId: string | null;
  readonly createdAt: string;
  readonly now: string;
}

export interface ProfileWrite {
  readonly email: string | null;
  readonly displayName: string | null;
  readonly headline: string | null;
  readonly location: string | null;
  readonly workMode: string | null;
  readonly timezone: string | null;
  readonly now: string;
}

/** Что нужно, чтобы ответить кандидату на его языке вне запроса: в письме и в Telegram. */
export interface CandidateLanguageChoice {
  readonly username: string;
  readonly interfaceLanguage: InterfaceLanguage | null;
}

export interface CandidateContact {
  readonly candidate_id: string;
  readonly email: string;
  readonly display_name: string | null;
  readonly role: 'candidate' | 'admin';
  readonly is_test: number;
  readonly created_at: string;
}

export interface ConsentWrite {
  readonly userId: string;
  readonly versionId: string;
  readonly documents: readonly string[];
  readonly acceptedAt?: string;
  readonly contractEndedAt?: string;
}

export interface AuditWrite {
  readonly actorUserId: string;
  readonly actorUsername: string;
  readonly action: string;
  readonly subjectUserId?: string | null;
  readonly subjectUsername?: string | null;
  readonly detail?: string | null;
}

export type RevokeSessionResult = 'revoked' | 'current' | 'not_found';

/**
 * Остальные записи входа (B859): сессии кандидата, профиль, посев тестовых учёток, согласия и журнал.
 * SQLite в процессе или PostgreSQL по сети; каждый метод — одна атомарная операция.
 */
export interface AccountOpsStore {
  /**
   * Запись о кандидате рядом с пользователями. Данные кандидата живут в своём хранилище; пользователь
   * ссылается на запись по id (и из неё берутся класс данных и язык). SQLite: записи уже в той же базе,
   * ничего не делает. PostgreSQL: создаёт запись, если её нет.
   */
  mirrorCandidate(candidate: { id: string; dataClass: 'synthetic' | 'personal'; locale: 'ru-RU' | 'en-US' }): Promise<void>;
  /** Убирает запись о кандидате вместе с пользователем (каскадом); SQLite — ничего: удаляет хранилище кандидатов. */
  forgetCandidate(candidateId: string): Promise<void>;
  upsertSeedAccount(seed: SeedAccountWrite): Promise<void>;
  /** B810: все сессии кандидата — браузер, приложение, вход от имени. */
  revokeCandidateSessions(candidateId: string): Promise<number>;
  /** Название пишется один раз: сессия не меняет устройство. */
  labelSession(tokenHash: string, label: string): Promise<void>;
  /** B843: пишется один раз; вход администратора за кандидата адреса не оставляет. */
  recordSessionIp(tokenHash: string, ip: string): Promise<void>;
  listSessions(userId: string, now: string): Promise<SessionRow[]>;
  updateProfile(userId: string, profile: ProfileWrite): Promise<void>;
  /** B845: отдельно от профиля — правка профиля в другой вкладке выбор языка не затирает. */
  saveInterfaceLanguage(userId: string, language: InterfaceLanguage, now: string): Promise<void>;
  revokeOtherSessions(userId: string, keepTokenHash: string): Promise<number>;
  revokeAccountSession(
    userId: string,
    currentTokenHash: string,
    sessionId: string,
    now: string,
  ): Promise<RevokeSessionResult>;
  candidateTimezone(candidateId: string): Promise<string | null>;
  candidateLanguage(candidateId: string): Promise<CandidateLanguageChoice | null>;
  candidateContact(candidateId: string): Promise<CandidateContact | null>;
  recordConsent(input: ConsentWrite): Promise<void>;
  listConsents(userId: string): Promise<readonly LegalConsentRecord[]>;
  /** Дата прекращения договора — точка отсчёта опубликованных трёх лет. */
  stampContractEnd(userId: string, endedAt: string): Promise<void>;
  /** То же для пользователя карточки кандидата: зовётся до удаления, пока связь с пользователем цела. */
  stampContractEndByCandidate(candidateId: string, endedAt: string): Promise<void>;
  /**
   * Аккаунт вернулся: дата конца договора снимается, иначе уборка по сроку сотрёт согласия живого
   * пользователя. Дату ставит только удаление, поэтому у живого аккаунта законной даты не бывает.
   */
  clearContractEndByCandidate(candidateId: string): Promise<void>;
  recordAudit(entry: AuditWrite): Promise<void>;
  /** Уборка по опубликованной таблице сроков хранения (B195 / PRB-014): акцепты, согласия на возможности, журнал. */
  purgeExpiredRetention(now: string, limit: number): Promise<RetentionSweepResult>;
}
