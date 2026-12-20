import type { InterfaceLanguage } from '../../shared/i18n/language';
import { reportAuthError } from './authErrorLog';
import { retentionCutoffFor } from '../domain/dataRetention';
import { migrateAccountSchema } from './accountSchemaMigrations';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { withEffectiveProTrial } from '../billing/proTrial';
import type { CandidateStore } from '../data/candidateStore';
import type { LegalConsentRecord, RetentionSweepResult } from './legalConsentStore';
import type {
  UserRole,
  AuthPrincipal,
  RegistrationProfile,
  AccountSnapshot,
  AccountProfileUpdate,
  SeedAccount,
  AdminUserRecord,
  AdminUserPage,
  AdminUserQuery,
  AdminAuditQuery,
  AdminAuditPage,
  AdminUserUpdateInput,
  SessionAuth,
} from './authTypes';
import {
  AuthUsernameTakenError,
  AuthEmailTakenError,
  AuthInvalidPasswordError,
  AuthInvalidResetTokenError,
  AuthUserBlockedError,
  AuthAccountDeletionRequestedError,
  AuthEmailDomainUnreachableError,
} from './authErrors';
import { isReservedUsername } from '../../shared/reservedUsernames';
import { isValidTimezone } from '../../shared/timezoneUtils';
import type { SessionDeletionLog } from './sessionRepository';
import { SqliteLimitStore } from './sqliteLimitStore';
import type { LimitStore } from './limitStore';
import { SqliteUserAccountStore } from './sqliteUserAccountStore';
import type { NewRegisteredUser, UserAccountStore } from './userAccountStore';
import { createAdminAccessMethods } from './adminAccessMethods';
import { SqliteAdminAccessPersistence } from './sqliteAdminAccessPersistence';
import { AdminUserStore } from './adminUserStore';
import type { AccountOpsStore } from './accountOpsStore';
import { SqliteAccountOpsStore } from './sqliteAccountOpsStore';
import { SqliteAdminUserPersistence } from './sqliteAdminUserPersistence';
import { collapseLegacySessions } from './authServiceCoreQueries';
import {
  canonicalEmailOrThrow,
  derivePassword,
  hashToken,
  normalizeEmail,
  normalizeUsername,
  principalFromRow,
  type UserRow,
} from './authCoreUtils';
import { createEmailDomainChecker, DEFAULT_MX_CHECK_BYPASS_DOMAINS } from './emailDomainCheck';
import { PASSWORD_RESET_HOURS, SESSION_IDLE_MS, type AuthServiceOptions } from './authCoreTypes';
export { SESSION_IDLE_DAYS } from './authCoreTypes';
export type { AuthServiceOptions } from './authCoreTypes';

export type {
  UserRole,
  AuthPrincipal,
  RegistrationProfile,
  AccountSnapshot,
  AccountProfileUpdate,
  PasswordResetDelivery,
  SeedAccount,
  AdminUserRecord,
  AdminUserPage,
  AdminUserQuery,
  AdminAuditQuery,
  AdminAuditPage,
  AdminUserUpdateInput,
  SessionAuth,
} from './authTypes';
export type { UserRow } from './authCoreUtils';
export { canonicalEmailOrThrow, derivePassword, normalizeUsername } from './authCoreUtils';

export {
  AuthUsernameTakenError,
  AuthEmailTakenError,
  AuthInvalidPasswordError,
  AuthInvalidResetTokenError,
  AuthDisposableEmailError,
  AuthEmailDomainUnreachableError,
} from './authErrors';
import { SQLITE_HTTP_BUSY_TIMEOUT_MS, applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';

export class AuthServiceCore implements SessionAuth {
  private deletionGate?: (candidateId: string) => string | null;
  declare readonly getAdminPermissionSnapshot: NonNullable<
    SessionAuth['getAdminPermissionSnapshot']
  >;
  declare readonly setAdminPermission: NonNullable<SessionAuth['setAdminPermission']>;
  declare readonly listCareerPartnerCandidates: NonNullable<
    SessionAuth['listCareerPartnerCandidates']
  >;
  declare readonly getAssignedCareerPartnerCandidate: NonNullable<
    SessionAuth['getAssignedCareerPartnerCandidate']
  >;
  declare readonly assignCandidateToPartner: NonNullable<SessionAuth['assignCandidateToPartner']>;
  declare readonly removeCandidateFromPartner: NonNullable<
    SessionAuth['removeCandidateFromPartner']
  >;
  protected readonly database: DatabaseSync;
  /** B859: управление пользователями администратором; хранение — SQLite на соединении службы или PostgreSQL. */
  protected readonly adminUsers: AdminUserStore;
  /** B859: сессии, профиль, согласия и журнал; SQLite на соединении службы или PostgreSQL. */
  protected readonly accountOps: AccountOpsStore;
  readonly accountStore: UserAccountStore;
  /** Счётчики лимитов до входа: в базе, переживают перезапуск (B859). */
  readonly limitStore: LimitStore;
  private readonly capabilityConsentPurge: ((cutoffIso: string, limit: number) => number) | undefined;
  private readonly limitPurge: { start(): void; stop(): void };
  private readonly onPasswordReset?: AuthServiceOptions['onPasswordReset'];
  private readonly onPasskeyAdded?: AuthServiceOptions['onPasskeyAdded'];
  protected readonly checkEmailDomain: ReturnType<typeof createEmailDomainChecker>;
  protected candidateStore?: CandidateStore;
  private sessionLog?: SessionDeletionLog;

  constructor(options: AuthServiceOptions) {
    this.onPasswordReset = options.onPasswordReset;
    this.onPasskeyAdded = options.onPasskeyAdded;
    this.candidateStore = options.candidateStore;
    this.checkEmailDomain = createEmailDomainChecker({
      resolver: options.emailDomainResolver,
      bypassDomains: options.emailMxCheckBypassDomains ?? DEFAULT_MX_CHECK_BYPASS_DOMAINS,
      onDnsFailure: options.onEmailDomainDnsFailure,
    });
    this.database = new DatabaseSync(options.databasePath, {
      timeout: 5_000,
      enableForeignKeyConstraints: true,
      defensive: true,
    });
    // Секрет ключей лимитов общий у всех узлов; без него (тесты) счётчики живут до перезапуска.
    const storage = options.storage;
    this.capabilityConsentPurge = storage ? options.capabilityConsentPurge : undefined;
    if (storage) {
      // Весь вход на PostgreSQL: соединение SQLite остаётся только для чтения пробного периода Pro.
      this.limitStore = storage.limitStore;
      this.limitPurge = storage.purge;
      this.accountStore = storage.accountStore;
      this.accountOps = storage.accountOps;
      this.adminUsers = new AdminUserStore(storage.adminUsers, () => this.candidateDossiers());
      Object.assign(this, createAdminAccessMethods(storage.adminAccess));
      applySqliteBusyTimeout(this.database, SQLITE_HTTP_BUSY_TIMEOUT_MS);
    } else {
      const sqliteLimits = new SqliteLimitStore(this.database, options.limitKeySecret ?? randomBytes(32));
      this.limitStore = sqliteLimits;
      this.limitPurge = { start: () => sqliteLimits.startPurging(), stop: () => sqliteLimits.stopPurging() };
      this.adminUsers = new AdminUserStore(
        options.adminUsers ?? new SqliteAdminUserPersistence(this.database),
        () => this.candidateDossiers(),
      );
      this.accountOps = options.accountOps ?? new SqliteAccountOpsStore(this.database);
      this.accountStore = new SqliteUserAccountStore(this.database, sqliteLimits);
      Object.assign(
        this,
        createAdminAccessMethods(options.adminAccess ?? new SqliteAdminAccessPersistence(this.database)),
      );
      this.database.exec('PRAGMA journal_mode = WAL;');
      applySqliteBusyTimeout(this.database, SQLITE_HTTP_BUSY_TIMEOUT_MS);
      migrateAccountSchema(this.database);
    }
    this.limitPurge.start();
  }

  /**
   * Удаление аккаунта кандидата: сначала дата конца договора, затем данные (`purge`), затем пользователь.
   * Пользователь уходит последним, поэтому после сбоя на любом шаге удаление повторяется целиком.
   * `purge` возвращает `false`, если удалять уже нельзя (аккаунт вернули).
   */
  async eraseCandidateAccount(candidateId: string, purge: () => unknown): Promise<void> {
    await this.accountOps.stampContractEndByCandidate(candidateId, new Date().toISOString());
    if (purge() === false) return this.restoreContract(candidateId);
    await this.accountOps.forgetCandidate(candidateId);
  }

  /** Удаление отменено («Вернуть аккаунт», администратором или обходом): даты конца договора нет. */
  async restoreContract(candidateId: string): Promise<void> {
    await this.accountOps.clearContractEndByCandidate(candidateId);
  }

  /** Карточка кандидата живёт в своём хранилище: роль «кандидат» создаёт её, удаление пользователя убирает. */
  private candidateDossiers() {
    const candidates = (): CandidateStore => {
      if (!this.candidateStore) throw new Error('CandidateStore не инициализирован.');
      return this.candidateStore;
    };
    return {
      create: async () => {
        const candidate = candidates().createCandidate({ dataClass: 'personal', locale: 'ru-RU' });
        try {
          await this.accountOps.mirrorCandidate({ id: candidate.id, dataClass: 'personal', locale: 'ru-RU' });
        } catch (error) {
          // Запись не легла рядом с пользователями: карточку в хранилище кандидатов не оставляем сиротой.
          candidates().deleteCandidate(candidate.id);
          throw error;
        }
        return candidate.id;
      },
      discard: async (candidateId: string) => {
        candidates().deleteCandidate(candidateId);
        await this.accountOps.forgetCandidate(candidateId);
      },
      // Ответ deleteCandidate не важен: при повторе данных уже нет, а пользователя всё равно надо удалить.
      remove: (candidateId: string) =>
        this.eraseCandidateAccount(candidateId, () => void candidates().deleteCandidate(candidateId)),
    };
  }

  setCandidateStore(candidateStore: CandidateStore): void {
    this.candidateStore = candidateStore;
  }

  async register(
    usernameInput: string,
    password: string,
    candidateStore: CandidateStore,
    profile: RegistrationProfile = {},
    clientDeviceId?: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string }> {
    const username = normalizeUsername(usernameInput);
    const email = profile.email ? canonicalEmailOrThrow(profile.email) : null;
    const displayName = profile.displayName?.trim() || null;
    if (isReservedUsername(username) || (await this.findUser(username))) throw new AuthUsernameTakenError();
    if (email && (await this.findUserByEmail(email))) throw new AuthEmailTakenError();
    if (email && (await this.checkEmailDomain(email)) === 'unreachable') {
      throw new AuthEmailDomainUnreachableError();
    }
    const salt = randomBytes(16);
    const passwordHash = await derivePassword(password, salt);
    const candidate = candidateStore.createCandidate({ dataClass: 'personal', locale: 'ru-RU' });
    const now = new Date().toISOString();
    try {
      await this.accountOps.mirrorCandidate({ id: candidate.id, dataClass: 'personal', locale: 'ru-RU' });
      await this.accountStore.insertRegistered(
        this.newRegisteredUser(
          username,
          email,
          displayName,
          salt,
          passwordHash,
          candidate.id,
          now,
          profile.timezone,
        ),
      );
    } catch (error) {
      candidateStore.deleteCandidate(candidate.id);
      await this.accountOps
        .forgetCandidate(candidate.id)
        .catch((forgetError: unknown) => reportAuthError('auth-forget-candidate-failed', forgetError));
      if ((await this.findUser(username))) throw new AuthUsernameTakenError();
      if (email && (await this.findUserByEmail(email))) throw new AuthEmailTakenError();
      throw error;
    }
    const authenticated = clientDeviceId
      ? await this.login(username, password, clientDeviceId)
      : await this.login(username, password);
    if (!authenticated) throw new Error('registered account cannot authenticate');
    return authenticated;
  }

  protected newRegisteredUser(
    username: string,
    email: string | null,
    displayName: string | null,
    salt: Buffer,
    passwordHash: Buffer,
    candidateId: string,
    now: string,
    timezone?: string | null,
  ): NewRegisteredUser {
    const validTimezone =
      timezone?.trim() && isValidTimezone(timezone.trim()) ? timezone.trim() : null;
    return {
      id: randomUUID(),
      username,
      email,
      displayName,
      passwordSalt: salt.toString('base64'),
      passwordHash: passwordHash.toString('base64'),
      candidateId,
      timezone: validTimezone,
      now,
    };
  }

  async seedAccounts(accounts: SeedAccount[], candidateStore: CandidateStore): Promise<void> {
    for (const account of accounts) {
      const username = normalizeUsername(account.username);
      const existing = await this.findUser(username);
      if (existing && existing.role !== account.role) {
        throw new Error('seed account role cannot change');
      }
      let candidateId = account.role === 'candidate' ? (existing?.candidate_id ?? null) : null;
      if (account.role === 'candidate' && !candidateId) {
        candidateId = candidateStore.createCandidate({
          dataClass: 'synthetic',
          locale: 'ru-RU',
        }).id;
        await this.accountOps.mirrorCandidate({ id: candidateId, dataClass: 'synthetic', locale: 'ru-RU' });
      }
      const salt = randomBytes(16);
      const passwordHash = await derivePassword(account.password, salt);
      const now = new Date().toISOString();
      await this.accountOps.upsertSeedAccount({
        id: existing?.id ?? randomUUID(),
        username,
        role: account.role,
        passwordSalt: salt.toString('base64'),
        passwordHash: passwordHash.toString('base64'),
        candidateId,
        createdAt: existing?.user_created_at ?? now,
        now,
      });
    }
  }

  async isUsernameTaken(username: string): Promise<boolean> {
    const normalized = normalizeUsername(username);
    return isReservedUsername(normalized) || (await this.findUser(normalized)) !== null;
  }

  /** Set by the app once its logger exists: session deletions are logged with a reason (PRB-041). */
  setLogger(log: SessionDeletionLog): void {
    this.sessionLog = log;
  }

  async login(
    identifierInput: string,
    password: string,
    clientDeviceId?: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string } | null> {
    const identifier = normalizeUsername(identifierInput);
    const user = identifier.includes('@')
      ? ((await this.findUserByEmail(normalizeEmail(identifier))) ?? (await this.findUser(identifier)))
      : (await this.findUser(identifier));

    if (!user) return null;
    if (user.blocked_at) throw new AuthUserBlockedError();

    const salt = Buffer.from(user.password_salt, 'base64');
    const expected = Buffer.from(user.password_hash, 'base64');
    const actual = await derivePassword(password, salt);
    if (!timingSafeEqual(actual, expected)) {
      return null;
    }

    return this.issueSession(user, clientDeviceId);
  }

  /** B810: когда сотрутся данные кандидата, если он запросил удаление; иначе `null`. */
  setDeletionGate(gate: (candidateId: string) => string | null): void {
    this.deletionGate = gate;
  }

  private deletionDue = (candidateId: string | null): string | null =>
    candidateId ? (this.deletionGate?.(candidateId) ?? null) : null;

  async saveInterfaceLanguage(userId: string, language: InterfaceLanguage): Promise<void> {
    await this.accountOps.saveInterfaceLanguage(userId, language, new Date().toISOString());
  }

  /** B810: закрывает все сессии кандидата, включая вход приложения и вход от имени. */
  async revokeCandidateSessions(candidateId: string): Promise<number> {
    return this.accountOps.revokeCandidateSessions(candidateId);
  }

  /** Новая скользящая сессия пользователя; B401: её же выдаёт вход после кода второго фактора. */
  protected async issueSession(
    user: UserRow,
    clientDeviceId?: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string }> {
    const purgeAfter = this.deletionDue(user.candidate_id);
    if (purgeAfter) throw new AuthAccountDeletionRequestedError(purgeAfter);
    const sessionToken = `oqs_${randomBytes(32).toString('base64url')}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_IDLE_MS);
    await this.accountStore.createSession(
      { userId: user.id, tokenHash: hashToken(sessionToken), expiresAt, now, clientDeviceId },
      this.sessionLog,
    );
    return { principal: await this.principalForRow(user), sessionToken };
  }

  async authenticate(sessionToken: string): Promise<AuthPrincipal | null> {
    if (!/^oqs_[A-Za-z0-9_-]{40,}$/.test(sessionToken)) {
      return null;
    }
    const now = new Date().toISOString();
    const tokenHash = hashToken(sessionToken);
    const found = await this.accountStore.findSessionUser(tokenHash, now);
    if (!found || this.deletionDue(found.user.candidate_id)) {
      return null;
    }
    const slidTo = new Date(Date.now() + SESSION_IDLE_MS).toISOString();
    await this.accountStore.slideSession(tokenHash, now, slidTo);
    const principal = await this.principalForRow(found.user);
    return found.impersonatedBy ? { ...principal, impersonatedBy: found.impersonatedBy } : principal;
  }

  async logout(sessionToken: string): Promise<void> {
    await this.accountStore.deleteSession(hashToken(sessionToken));
  }

  async listUsers(input: AdminUserQuery): Promise<AdminUserPage> {
    return this.adminUsers.listUsers(input);
  }

  async getUser(userId: string): Promise<AdminUserRecord | null> {
    const user = await this.adminUsers.getUser(userId);
    return user ? withEffectiveProTrial(this.database, user, new Date().toISOString()) : null;
  }

  async setUserRole(
    targetUserId: string,
    newRole: UserRole,
    actorPrincipal?: AuthPrincipal,
  ): Promise<AdminUserRecord> {
    return this.adminUsers.setUserRole(targetUserId, newRole, actorPrincipal);
  }

  async setUserBlocked(
    targetUserId: string,
    blocked: boolean,
    actorPrincipal?: AuthPrincipal,
  ): Promise<AdminUserRecord> {
    return this.adminUsers.setUserBlocked(targetUserId, blocked, actorPrincipal);
  }

  async updateUserByAdmin(
    targetUserId: string,
    input: AdminUserUpdateInput,
    actorPrincipal?: AuthPrincipal,
  ): Promise<AdminUserRecord> {
    return this.adminUsers.updateUserByAdmin(targetUserId, input, actorPrincipal);
  }

  async adminSetUserPassword(
    targetUserId: string,
    newPassword: string,
    actorPrincipal?: AuthPrincipal,
  ): Promise<void> {
    await this.adminUsers.adminSetUserPassword(targetUserId, newPassword, actorPrincipal);
  }

  async impersonateUser(
    targetUserId: string,
    actorPrincipal?: AuthPrincipal,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string }> {
    const user = await this.adminUsers.getUser(targetUserId);
    if (!user) throw new Error('Пользователь не найден.');
    if (user.blockedAt) throw new AuthUserBlockedError();

    const userRow = await this.findUserById(targetUserId);
    if (!userRow) throw new Error('Пользователь не найден.');
    // B810: иначе cookie администратора заменилась бы сразу мёртвой сессией.
    if (this.deletionDue(userRow.candidate_id)) throw new Error('Пользователь запросил удаление.');

    const sessionToken = `oqs_${randomBytes(32).toString('base64url')}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_IDLE_MS);
    await this.accountStore.createSession(
      {
        userId: user.id,
        tokenHash: hashToken(sessionToken),
        expiresAt,
        now,
        impersonatedBy: actorPrincipal?.userId ?? 'admin',
      },
      this.sessionLog,
    );

    if (actorPrincipal) {
      await this.accountOps.recordAudit({
        actorUserId: actorPrincipal.userId,
        actorUsername: actorPrincipal.username,
        action: 'impersonate_user',
        subjectUserId: user.id,
        subjectUsername: user.username,
        detail: 'Admin impersonated candidate workspace session',
      });
    }

    return {
      principal: await this.principalForRow(userRow),
      sessionToken,
    };
  }

  async deleteUserByAdmin(targetUserId: string, actorPrincipal?: AuthPrincipal): Promise<void> {
    await this.adminUsers.deleteUserByAdmin(targetUserId, actorPrincipal);
    // Договор прекращён — с этой даты идут опубликованные три года хранения
    // записи об акцепте (B195). Само согласие переживает аккаунт: без него
    // доказать принятое было бы нечем.
    await this.accountOps.stampContractEnd(targetUserId, new Date().toISOString());
  }

  async listAudit(query?: AdminAuditQuery): Promise<AdminAuditPage> {
    return this.adminUsers.listAudit(query);
  }

  /** B754: название устройства сессии, если его ещё нет. */
  async labelSession(sessionToken: string, label: string): Promise<void> {
    if (!sessionToken) return;
    await this.accountOps.labelSession(hashToken(sessionToken), label);
  }

  async getAccount(sessionToken: string): Promise<AccountSnapshot | null> {
    const principal = await this.authenticate(sessionToken);
    if (!principal) return null;
    const user = await this.findUserById(principal.userId);
    if (!user) return null;
    const currentTokenHash = hashToken(sessionToken);
    const sessions = await this.accountOps.listSessions(user.id, new Date().toISOString());
    return {
      username: user.username,
      email: user.email,
      displayName: user.display_name,
      profile: {
        headline: user.headline,
        location: user.location,
        workMode: user.work_mode,
        timezone: user.timezone,
        updatedAt: user.profile_updated_at,
      },
      sessions: collapseLegacySessions(sessions, currentTokenHash).map((session) => ({
        id: session.token_hash.slice(0, 16),
        current: session.token_hash === currentTokenHash,
        createdAt: session.created_at,
        lastSeenAt: session.last_seen_at,
        expiresAt: session.expires_at,
        deviceLabel: session.device_label ?? null,
        // Адреса видит только сам кандидат, не администратор, вошедший за него.
        ip: principal.impersonatedBy ? null : (session.ip ?? null),
      })),
    };
  }

  async updateAccount(sessionToken: string, input: AccountProfileUpdate): Promise<AccountSnapshot | null> {
    const principal = await this.authenticate(sessionToken);
    if (!principal) return null;
    const user = await this.findUserById(principal.userId);
    if (!user) return null;
    const email =
      input.email === undefined
        ? user.email
        : input.email
          ? canonicalEmailOrThrow(input.email)
          : null;
    const owner = email ? (await this.findUserByEmail(email)) : null;
    if (owner && owner.id !== user.id) throw new AuthEmailTakenError();
    const normalizeNullable = (value: string | null | undefined, fallback: string | null) =>
      value === undefined ? fallback : value?.trim() || null;
    const nextTimezone =
      input.timezone === undefined
        ? user.timezone
        : input.timezone && isValidTimezone(input.timezone)
          ? input.timezone.trim()
          : null;
    const now = new Date().toISOString();
    await this.accountOps.updateProfile(user.id, {
      email,
      displayName: normalizeNullable(input.displayName, user.display_name),
      headline: normalizeNullable(input.headline, user.headline),
      location: normalizeNullable(input.location, user.location),
      workMode: input.workMode === undefined ? user.work_mode : input.workMode,
      timezone: nextTimezone,
      now,
    });
    return await this.getAccount(sessionToken);
  }

  /**
   * Stores what the candidate accepted at registration: the exact published
   * version and the moment. Written in the same database as the account, so a
   * user row can never exist without its consent row after B173.
   */
  async recordLegalConsent(input: {
    userId: string;
    versionId: string;
    documents: readonly string[];
    acceptedAt?: string;
    contractEndedAt?: string;
  }): Promise<void> {
    await this.accountOps.recordConsent(input);
  }

  async recordAdminAction(entry: {
    actor: AuthPrincipal;
    action: string;
    subjectUserId?: string | null;
    subjectUsername?: string | null;
    detail?: string | null;
  }): Promise<void> {
    await this.accountOps.recordAudit({
      actorUserId: entry.actor.userId,
      actorUsername: entry.actor.username,
      action: entry.action,
      subjectUserId: entry.subjectUserId,
      subjectUsername: entry.subjectUsername,
      detail: entry.detail,
    });
  }

  /** Записи акцепта одного пользователя (B195). */
  async listConsents(userId: string): Promise<readonly LegalConsentRecord[]> {
    return this.accountOps.listConsents(userId);
  }

  /** Уборка по опубликованной таблице сроков хранения (B195 / PRB-014). */
  async purgeExpiredRetention(now: string = new Date().toISOString(), limit = 500): Promise<RetentionSweepResult> {
    const result = await this.accountOps.purgeExpiredRetention(now, limit);
    const cutoff = retentionCutoffFor('записи об акцепте юридических документов', now);
    if (this.capabilityConsentPurge && cutoff) this.capabilityConsentPurge(cutoff, limit);
    return result;
  }

  async changePassword(
    sessionToken: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string } | null> {
    const principal = await this.authenticate(sessionToken);
    if (!principal) return null;
    const user = await this.findUserById(principal.userId);
    if (!user) return null;
    const currentHash = await derivePassword(
      currentPassword,
      Buffer.from(user.password_salt, 'base64'),
    );
    if (!timingSafeEqual(currentHash, Buffer.from(user.password_hash, 'base64'))) {
      throw new AuthInvalidPasswordError();
    }
    const salt = randomBytes(16);
    const passwordHash = await derivePassword(newPassword, salt);
    await this.accountStore.changePassword({
      userId: user.id,
      salt: salt.toString('base64'),
      hash: passwordHash.toString('base64'),
      now: new Date().toISOString(),
    });
    const authenticated = await this.login(user.username, newPassword);
    if (!authenticated) throw new Error('changed password cannot authenticate');
    return authenticated;
  }

  async notifyPasskeyAdded(
    userId: string,
    passkeyId: string,
    deviceLabel: string | null,
  ): Promise<void> {
    const user = await this.findUserById(userId);
    if (!user?.email || !this.onPasskeyAdded) return;
    await this.onPasskeyAdded({
      email: user.email,
      displayName: user.display_name,
      passkeyId,
      deviceLabel,
    });
  }

  async requestPasswordReset(identifierInput: string): Promise<void> {
    const identifier = identifierInput.trim().toLowerCase();
    const user = identifier.includes('@')
      ? (await this.findUserByEmail(identifier))
      : (await this.findUser(identifier));
    if (!user?.email || !this.onPasswordReset) return;
    const token = `oqr_${randomBytes(32).toString('base64url')}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + PASSWORD_RESET_HOURS * 60 * 60 * 1_000);
    await this.accountStore.replacePasswordResetToken(
      user.id,
      hashToken(token),
      expiresAt.toISOString(),
      now.toISOString(),
    );
    await this.onPasswordReset({
      email: user.email,
      displayName: user.display_name,
      token,
    });
  }

  async resetPassword(
    token: string,
    newPassword: string,
  ): Promise<{ principal: AuthPrincipal; sessionToken: string }> {
    if (!/^oqr_[A-Za-z0-9_-]{40,}$/.test(token)) {
      throw new AuthInvalidResetTokenError();
    }
    const now = new Date().toISOString();
    const row = await this.accountStore.findByResetToken(hashToken(token), now);
    if (!row) throw new AuthInvalidResetTokenError();
    const salt = randomBytes(16);
    const passwordHash = await derivePassword(newPassword, salt);
    const consumed = await this.accountStore.consumePasswordReset(hashToken(token), {
      userId: row.id,
      salt: salt.toString('base64'),
      hash: passwordHash.toString('base64'),
      now,
    });
    if (!consumed) throw new AuthInvalidResetTokenError();
    const authenticated = await this.login(row.username, newPassword);
    if (!authenticated) throw new Error('reset password cannot authenticate');
    return authenticated;
  }

  async revokeOtherSessions(sessionToken: string): Promise<number | null> {
    const principal = await this.authenticate(sessionToken);
    if (!principal) return null;
    return this.accountOps.revokeOtherSessions(principal.userId, hashToken(sessionToken));
  }

  async revokeAccountSession(
    sessionToken: string,
    sessionId: string,
  ): Promise<'revoked' | 'current' | 'not_found' | null> {
    const principal = await this.authenticate(sessionToken);
    if (!principal) return null;
    return this.accountOps.revokeAccountSession(
      principal.userId,
      hashToken(sessionToken),
      sessionId,
      new Date().toISOString(),
    );
  }

  close(): void {
    this.limitPurge.stop();
    this.database.close();
  }

  protected async principalForRow(row: UserRow): Promise<AuthPrincipal> {
    return principalFromRow(row);
  }

  protected findUser(username: string): Promise<UserRow | null> {
    return this.accountStore.findByUsername(username);
  }

  protected findUserById(userId: string): Promise<UserRow | null> {
    return this.accountStore.findById(userId);
  }

  protected findUserByEmail(email: string): Promise<UserRow | null> {
    return this.accountStore.findByEmail(email);
  }
}
