import type { CandidateLanguageChoice } from './accountOpsStore';
import type { InterfaceLanguage } from '../../shared/i18n/language';
import type { LimitStore } from './limitStore';
import type { CandidateIdentity, CandidateStore } from '../data/candidateStore';
import type {
  AdminPermission,
  AdminPermissionOverrides,
  AdminPermissions,
  ProductRole,
} from '../../shared/roleMatrix';

export type UserRole = ProductRole;

export interface AdminPermissionSnapshot {
  role: UserRole;
  overrides: AdminPermissionOverrides;
  permissions: AdminPermissions;
}

export interface CareerPartnerCandidate {
  userId: string;
  candidateId: string;
  displayName: string | null;
  headline: string | null;
  location: string | null;
}

export interface CareerPartnerCandidatePage {
  total: number;
  items: CareerPartnerCandidate[];
  nextOffset: number | null;
}

/** B649: возможности интерфейса в ответах входа и `/auth/me`. */
export interface CabinetFeatures {
  readonly cabinetB640: boolean;
  /** B642: запись и расшифровка разговоров включены на сервере. */
  readonly interviewRecording: boolean;
}

export interface AuthPrincipal {
  userId: string;
  username: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  isTest: boolean;
  /** B845: язык интерфейса; `null` — человек ещё не выбирал. */
  interfaceLanguage?: InterfaceLanguage | null;
  candidate: CandidateIdentity | null;
  emailVerified?: boolean;
  emailVerificationEmailSent?: boolean;
  emailVerificationResendAfterSeconds?: number;
  /** B401: сессию открыл администратор «войти как кандидат»; защиту входа она не меняет. */
  impersonatedBy?: string;
}

export interface RegistrationProfile {
  email?: string;
  displayName?: string;
  timezone?: string;
  /** Trusted provider assertion; never accepted from the public registration schema. */
  emailVerified?: boolean;
  /** Server-derived network context for verification delivery limits. */
  clientIp?: string;
}

export interface AccountSnapshot {
  username: string;
  email: string | null;
  displayName: string | null;
  profile: {
    headline: string | null;
    location: string | null;
    workMode: 'office' | 'hybrid' | 'remote' | 'flexible' | null;
    timezone?: string | null;
    updatedAt: string | null;
  };
  sessions: Array<{
    id: string;
    current: boolean;
    createdAt: string;
    lastSeenAt: string;
    expiresAt: string;
    /** B754: «iPhone · Safari»; `null` — устройство не распознано. */
    deviceLabel: string | null;
    /** B843: адрес входа; виден только в списке своих сессий. */
    ip: string | null;
  }>;
}

export interface AccountProfileUpdate {
  email?: string | null;
  displayName?: string | null;
  headline?: string | null;
  location?: string | null;
  workMode?: AccountSnapshot['profile']['workMode'];
  timezone?: string | null;
}

export interface PasswordResetDelivery {
  email: string;
  displayName: string | null;
  token: string;
}

/** B755: письмо о новом ключе входа. */
/** B755: письмо о входе в приложение через системный лист — какое устройство и когда. */
export interface AppSignInDelivery {
  readonly email: string;
  readonly displayName: string | null;
  readonly deviceLabel: string;
  readonly at: Date;
}

export interface PasskeyAddedDelivery {
  readonly email: string;
  readonly displayName: string | null;
  readonly passkeyId: string;
  readonly deviceLabel: string | null;
}

export interface SeedAccount {
  username: string;
  password: string;
  role: Exclude<UserRole, 'CareerPartner'>;
}

export type SubscriptionTier = 'free' | 'pro' | 'executive' | 'enterprise';
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled';

export interface AdminUserRecord {
  id: string;
  username: string;
  role: UserRole;
  isTest: boolean;
  email: string | null;
  displayName: string | null;
  headline: string | null;
  location: string | null;
  workMode: string | null;
  candidateId: string | null;
  blockedAt: string | null;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt: string | null;
  subscriptionNotes: string | null;
  timezone?: string | null;
  createdAt: string;
  activeSessions: number;
  lastSeenAt: string | null;
}

export interface AdminUserPage {
  total: number;
  users: AdminUserRecord[];
}

export interface AdminUserQuery {
  query?: string;
  searchField?: 'all' | 'username' | 'email' | 'displayName';
  role?: UserRole;
  tier?: SubscriptionTier;
  blocked?: boolean;
  sortBy?: 'name' | 'role' | 'tier' | 'created' | 'sessions';
  sortDirection?: 'asc' | 'desc';
  limit: number;
  offset: number;
}

export interface AdminAuditQuery {
  query?: string;
  action?: string;
  sortDirection?: 'asc' | 'desc';
  limit: number;
  offset: number;
}

interface AdminAuditRecord {
  id: string;
  actorUserId: string;
  actorUsername: string;
  action: string;
  subjectUserId: string | null;
  subjectUsername: string | null;
  detail: string | null;
  createdAt: string;
}

export interface AdminAuditPage {
  total: number;
  records: AdminAuditRecord[];
}

export interface AdminUserUpdateInput {
  email?: string | null;
  displayName?: string | null;
  headline?: string | null;
  location?: string | null;
  workMode?: string | null;
  timezone?: string | null;
  role?: UserRole;
  subscriptionTier?: SubscriptionTier;
  subscriptionStatus?: SubscriptionStatus;
  subscriptionExpiresAt?: string | null;
  subscriptionNotes?: string | null;
}

export interface SessionAuth {
  /** B859: снимает дату конца договора у возвращённого аккаунта. */
  restoreContract?(candidateId: string): Promise<void>;
  /** B859: порядок удаления аккаунта кандидата — дата конца договора, данные, пользователь. */
  eraseCandidateAccount(candidateId: string, purge: () => unknown): Promise<void>;
  /** Счётчики лимитов до входа; без него маршруты считают в памяти процесса. */
  readonly limitStore?: LimitStore;
  register(
    usernameInput: string,
    password: string,
    candidateStore: CandidateStore,
    profile?: RegistrationProfile,
    clientDeviceId?: string,
    onEmailVerificationFailure?: (
      failure: import('./emailVerification').EmailVerificationDeliveryFailure,
    ) => void,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string }>;
  login(
    identifierInput: string,
    password: string,
    clientDeviceId?: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string } | null>;
  isUsernameTaken(username: string): Promise<boolean>;
  authenticate(sessionToken: string): Promise<AuthPrincipal | null>;
  logout(sessionToken: string): Promise<void>;
  /** B810: запрет входа после запроса на удаление данных. */
  setDeletionGate?(gate: (candidateId: string) => string | null): void;
  /** B810: закрыть все сессии кандидата. */
  revokeCandidateSessions?(candidateId: string): Promise<number>;
  /** B401: сессия после второго фактора. */
  issueSessionForUser?(
    userId: string,
    clientDeviceId?: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string } | null>;
  /** B401: пароль вместо кода при отключении защиты и выдаче новых кодов. */
  passwordMatches?(userId: string, password: string): Promise<boolean>;
  verifyEmail?(
    sessionToken: string,
    code: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string } | null>;
  resendEmailVerification?(
    sessionToken: string,
    clientIp: string,
  ): Promise<{ principal: AuthPrincipal; emailVerificationEmailSent: boolean } | null>;
  changeUnverifiedEmail?(
    sessionToken: string,
    email: string,
    currentPassword: string,
    clientIp: string,
  ): Promise<{ principal: AuthPrincipal; emailVerificationEmailSent: boolean } | null>;
  requestAccountEmailChange?(
    sessionToken: string,
    email: string,
    currentPassword: string,
    clientIp: string,
  ): Promise<
    | {
        status: 'pending';
        pending: { email: string; expiresAt: string; resendAfterSeconds: number };
      }
    | { status: 'updated'; principal: AuthPrincipal; sessionToken: string }
    | null
  >;
  getPendingAccountEmailChange?(
    sessionToken: string,
  ): Promise<{ email: string; expiresAt: string; resendAfterSeconds: number } | null>;
  verifyAccountEmailChange?(
    sessionToken: string,
    code: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string } | null>;
  saveInterfaceLanguage?(userId: string, language: InterfaceLanguage): Promise<void>;
  getAccount?(sessionToken: string): Promise<AccountSnapshot | null>;
  labelSession?(sessionToken: string, label: string): Promise<void>;
  recordSessionIp?(sessionToken: string, ip: string): Promise<void>;
  /** B755: письмо владельцу о новом ключе входа; без почты или без отправителя — ничего. */
  notifyPasskeyAdded?(userId: string, passkeyId: string, deviceLabel: string | null): Promise<void>;
  /** B755: сессия приложения по коду из системного листа — с названием «Приложение OpenQareer · Mac». */
  issueAppSession?(
    userId: string,
    clientDeviceId?: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string } | null>;
  /** B755: письмо о входе в приложение; без почты или без отправителя — ничего. */
  notifyAppSignIn?(userId: string, at: Date): Promise<void>;
  revokeAccountSession?(
    sessionToken: string,
    sessionId: string,
  ): Promise<'revoked' | 'current' | 'not_found' | null>;
  /** Server-only recipient lookup for queued candidate email delivery. */
  getCandidateEmail?(candidateId: string): Promise<string | null>;
  /** n02: пояс из «Приложения» для 09:00 сводки уведомлений; `null` — не выбран. */
  getCandidateTimezone?(candidateId: string): Promise<string | null>;
  /** B845: выбор языка для писем и Telegram; кому выбор открыт, решает `candidateLetterLanguage`. */
  getCandidateLanguage?(candidateId: string): Promise<CandidateLanguageChoice | null>;
  /** B173: proof of which published documents the account accepted, and when. */
  recordLegalConsent?(input: {
    userId: string;
    versionId: string;
    documents: readonly string[];
    acceptedAt?: string;
  }): Promise<void>;
  /** Writes one row to the admin action journal (admin_audit). */
  recordAdminAction?(entry: {
    actor: AuthPrincipal;
    action: string;
    subjectUserId?: string | null;
    subjectUsername?: string | null;
    detail?: string | null;
  }): Promise<void>;
  listUsers?(input: AdminUserQuery): Promise<AdminUserPage>;
  getUser?(userId: string): Promise<AdminUserRecord | null>;
  getAdminPermissionSnapshot?(userId: string): Promise<AdminPermissionSnapshot | null>;
  setAdminPermission?(
    targetUserId: string,
    permission: AdminPermission,
    enabled: boolean,
    actorPrincipal: AuthPrincipal,
  ): Promise<AdminPermissionSnapshot>;
  listCareerPartnerCandidates?(
    partnerUserId: string,
    limit: number,
    offset: number,
  ): Promise<CareerPartnerCandidatePage>;
  getAssignedCareerPartnerCandidate?(
    partnerUserId: string,
    candidateUserId: string,
  ): Promise<CareerPartnerCandidate | null>;
  assignCandidateToPartner?(
    partnerUserId: string,
    candidateUserId: string,
    actorPrincipal: AuthPrincipal,
  ): Promise<boolean>;
  removeCandidateFromPartner?(
    partnerUserId: string,
    candidateUserId: string,
    actorPrincipal: AuthPrincipal,
  ): Promise<boolean>;
  setUserRole?(
    targetUserId: string,
    newRole: UserRole,
    actorPrincipal?: AuthPrincipal,
  ): Promise<AdminUserRecord>;
  setUserBlocked?(
    targetUserId: string,
    blocked: boolean,
    actorPrincipal?: AuthPrincipal,
  ): Promise<AdminUserRecord>;
  updateUserByAdmin?(
    targetUserId: string,
    input: AdminUserUpdateInput,
    actorPrincipal?: AuthPrincipal,
  ): Promise<AdminUserRecord>;
  adminSetUserPassword?(
    targetUserId: string,
    newPassword: string,
    actorPrincipal?: AuthPrincipal,
  ): Promise<void>;
  impersonateUser?(
    targetUserId: string,
    actorPrincipal?: AuthPrincipal,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string }>;
  deleteUserByAdmin?(targetUserId: string, actorPrincipal?: AuthPrincipal): Promise<void>;
  listAudit?(query?: AdminAuditQuery): Promise<AdminAuditPage>;
  updateAccount?(
    sessionToken: string,
    input: AccountProfileUpdate,
  ): Promise<AccountSnapshot | null>;
  changePassword?(
    sessionToken: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string } | null>;
  requestPasswordReset?(identifier: string): Promise<void>;
  resetPassword?(
    token: string,
    newPassword: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string }>;
  revokeOtherSessions?(sessionToken: string): Promise<number | null>;
}
