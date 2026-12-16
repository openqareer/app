import { timingSafeEqual } from 'node:crypto';
import type { AccountEmailChangeRow, EmailVerificationStore } from './emailVerificationStore';
import type { UserAccountStore, VerificationWrite } from './userAccountStore';
import type { LimitStore } from './limitStore';
import {
  EMAIL_VERIFICATION_CUTOVER_AT,
  EMAIL_VERIFICATION_MAX_ATTEMPTS,
  EMAIL_VERIFICATION_MAX_SENDS_PER_HOUR,
  EMAIL_VERIFICATION_RATE_LIMIT_MS,
  EMAIL_VERIFICATION_RESEND_MS,
  EMAIL_VERIFICATION_TTL_MS,
  emailVerificationCodeHash,
  emailVerificationDeliveryFailure,
  EmailVerificationRateLimiter,
  emailVerificationLimitKeys,
  isVerificationTestAddress,
  newEmailVerificationCode,
  type EmailVerificationDelivery,
  type EmailVerificationDeliveryFailure,
} from './emailVerification';
import {
  AuthEmailVerificationDeliveryError,
  AuthEmailVerificationExpiredError,
  AuthEmailVerificationInvalidCodeError,
  AuthEmailVerificationLockedError,
  AuthEmailVerificationNotRequiredError,
  AuthEmailVerificationRateLimitError,
  AuthEmailVerificationResendTooSoonError,
  AuthAccountEmailChangeNotPendingError,
  AuthAccountEmailChangeStaleError,
  AuthEmailTakenError,
} from './authErrors';

export interface EmailVerificationAccount {
  readonly candidateId: string | null;
  readonly createdAt: string;
  readonly displayName: string | null;
  readonly email: string | null;
  readonly isTest: boolean;
  readonly role: 'candidate' | 'admin';
  readonly trustedEmail?: boolean;
}

export interface EmailVerificationStatus {
  readonly emailVerified?: boolean;
  readonly emailVerificationEmailSent?: boolean;
  readonly emailVerificationResendAfterSeconds?: number;
}

export interface EmailVerificationServiceOptions {
  readonly store: EmailVerificationStore;
  readonly required: boolean;
  readonly hashKey?: Buffer;
  readonly fixedCode?: string;
  readonly bypassDomains: readonly string[];
  readonly sendEmail?: (delivery: EmailVerificationDelivery) => Promise<void>;
  /** Операции записи, которым нужна транзакция (B859): сами они её не открывают. */
  readonly accounts: UserAccountStore;
  readonly limits: LimitStore;
}

export interface PendingAccountEmailChange {
  readonly email: string;
  readonly expiresAt: string;
  readonly resendAfterSeconds: number;
}

export class EmailVerificationService {
  private readonly store: EmailVerificationStore;
  private readonly required: boolean;
  private readonly hashKey?: Buffer;
  private readonly fixedCode?: string;
  private readonly bypassDomains: readonly string[];
  private readonly sendEmail?: EmailVerificationServiceOptions['sendEmail'];
  private readonly rateLimiter: EmailVerificationRateLimiter;
  private readonly accounts: UserAccountStore;

  constructor(options: EmailVerificationServiceOptions) {
    this.store = options.store;
    this.required = options.required;
    this.hashKey = options.hashKey;
    this.fixedCode = options.fixedCode;
    this.bypassDomains = options.bypassDomains;
    this.sendEmail = options.sendEmail;
    this.accounts = options.accounts;
    this.rateLimiter = new EmailVerificationRateLimiter(options.limits);
    if (this.required && !this.hashKey) {
      throw new Error('email verification hash key is required');
    }
  }

  requiresVerification(account: EmailVerificationAccount): boolean {
    if (!this.required || !account.candidateId || !account.email) return false;
    if (account.role !== 'candidate' || account.isTest || account.trustedEmail) return false;
    return Date.parse(account.createdAt) >= Date.parse(EMAIL_VERIFICATION_CUTOVER_AT);
  }

  async status(account: EmailVerificationAccount, now = Date.now()): Promise<EmailVerificationStatus> {
    if (!this.required) return {};
    if (!this.requiresVerification(account)) return { emailVerified: true };
    const row = account.candidateId ? await this.store.read(account.candidateId) : undefined;
    if (row?.verified_at) return { emailVerified: true };
    const retryAfter = resendWaitSeconds(row?.last_sent_at ?? null, now);
    return {
      emailVerified: false,
      emailVerificationEmailSent: Boolean(row?.last_sent_at),
      ...(retryAfter > 0 ? { emailVerificationResendAfterSeconds: retryAfter } : {}),
    };
  }

  /**
   * Что записать вместе с новой учёткой и что отправить; сам ничего не пишет (B859): запись
   * делает `UserAccountStore.createAccount` одной транзакцией с вставкой пользователя.
   */
  planNewAccount(
    account: EmailVerificationAccount,
    now = Date.now(),
  ): { write: VerificationWrite; delivery?: EmailVerificationDelivery } | undefined {
    if (!account.candidateId || !account.email) return undefined;
    if (!this.required) return undefined;
    if (!this.requiresVerification(account)) {
      return {
        write: { kind: 'verified', candidateId: account.candidateId, verifiedAt: new Date(now).toISOString() },
      };
    }
    const code = this.newCode(account.email);
    const codeHash = emailVerificationCodeHash(account.candidateId, code, this.requiredHashKey());
    return {
      write: {
        kind: 'pending',
        candidateId: account.candidateId,
        codeHash,
        expiresAt: new Date(now + EMAIL_VERIFICATION_TTL_MS).toISOString(),
      },
      delivery: this.delivery(account, code, now),
    };
  }

  async reserveInitialSend(account: EmailVerificationAccount, clientIp: string, now = Date.now()): Promise<void> {
    if (!this.requiresVerification(account) || !account.email) return;
    await this.reserve(account.email, clientIp, now, registrationAccountId(account));
  }

  async sendPrepared(
    delivery: EmailVerificationDelivery,
    now = Date.now(),
    onDeliveryFailure?: (failure: EmailVerificationDeliveryFailure) => void,
  ): Promise<boolean> {
    await this.store.markSent(delivery.candidateId, new Date(now).toISOString());
    try {
      await this.send(delivery);
      return true;
    } catch (error) {
      await this.store.clearPending(delivery.candidateId);
      if (this.hashKey && onDeliveryFailure) {
        try {
          onDeliveryFailure(emailVerificationDeliveryFailure(delivery.email, error, this.hashKey));
        } catch {
          // Logging failure must not turn an accepted registration into an API error.
        }
      }
      return false;
    }
  }

  async verify(candidateId: string, code: string, now = Date.now()): Promise<void> {
    const row = await this.store.read(candidateId);
    if (row?.verified_at) return;
    if (!row?.expires_at || Date.parse(row.expires_at) <= now || !row.code_hash) {
      throw new AuthEmailVerificationExpiredError();
    }
    if (row.attempts >= EMAIL_VERIFICATION_MAX_ATTEMPTS) {
      throw new AuthEmailVerificationLockedError();
    }
    if (!this.matches(candidateId, code, row.code_hash)) {
      const attempts = (await this.store.addFailedAttempt(candidateId)) ?? row.attempts + 1;
      if (attempts >= EMAIL_VERIFICATION_MAX_ATTEMPTS) {
        throw new AuthEmailVerificationLockedError();
      }
      throw new AuthEmailVerificationInvalidCodeError();
    }
    if (await this.store.confirm(candidateId, new Date(now).toISOString(), row.code_hash)) return;
    // Условие не выполнилось: параллельный запрос успел подтвердить, исчерпать попытки или код сменился.
    const current = await this.store.read(candidateId);
    if (current?.verified_at) return;
    if (current && current.attempts >= EMAIL_VERIFICATION_MAX_ATTEMPTS) throw new AuthEmailVerificationLockedError();
    throw new AuthEmailVerificationExpiredError();
  }

  async resend(account: EmailVerificationAccount, clientIp: string, now = Date.now()): Promise<boolean> {
    if (!this.requiresVerification(account) || !account.candidateId || !account.email) return true;
    const previous = await this.store.read(account.candidateId);
    if (previous?.verified_at) return true;
    const retryAfter = resendWaitSeconds(previous?.last_sent_at ?? null, now);
    if (retryAfter > 0) throw new AuthEmailVerificationResendTooSoonError(retryAfter);
    await this.reserve(account.email, clientIp, now, account.candidateId);
    const code = this.newCode(account.email);
    await this.writePending(account.candidateId, code, now);
    await this.store.markSent(account.candidateId, new Date(now).toISOString());
    try {
      await this.send(this.delivery(account, code, now));
      return true;
    } catch (error) {
      await this.store.restore(account.candidateId, previous);
      throw error;
    }
  }

  /**
   * Смена неподтверждённой почты (B859): проверки, лимит, новый код и запись адреса —
   * одна операция хранилища, транзакцию открывает оно.
   */
  async prepareAddressChange(
    account: EmailVerificationAccount,
    userId: string,
    email: string,
    clientIp: string,
    now = Date.now(),
  ): Promise<EmailVerificationDelivery> {
    if (!account.candidateId) throw new AuthEmailVerificationNotRequiredError();
    const code = this.newCode(email);
    const result = await this.accounts.changeUnverifiedEmail({
      userId,
      candidateId: account.candidateId,
      newEmail: email,
      required: this.requiresVerification(account),
      nowMs: now,
      resendMs: EMAIL_VERIFICATION_RESEND_MS,
      codeHash: emailVerificationCodeHash(account.candidateId, code, this.requiredHashKey()),
      expiresAt: new Date(now + EMAIL_VERIFICATION_TTL_MS).toISOString(),
      limit: {
        keys: emailVerificationLimitKeys(email, clientIp, account.candidateId),
        rule: { max: EMAIL_VERIFICATION_MAX_SENDS_PER_HOUR, windowMs: EMAIL_VERIFICATION_RATE_LIMIT_MS },
      },
    });
    if (result.status === 'email_taken') throw new AuthEmailTakenError();
    if (result.status === 'not_required') throw new AuthEmailVerificationNotRequiredError();
    if (result.status === 'too_soon') throw new AuthEmailVerificationResendTooSoonError(result.retryAfterSeconds);
    if (result.status === 'rate_limited') throw new AuthEmailVerificationRateLimitError(result.retryAfterSeconds);
    return this.delivery({ ...account, email }, code, now);
  }

  async requestAccountEmailChange(
    account: EmailVerificationAccount,
    userId: string,
    currentEmail: string | null,
    newEmail: string,
    clientIp: string,
    now = Date.now(),
  ): Promise<PendingAccountEmailChange> {
    if (!this.required || !this.hashKey || !account.candidateId) {
      throw new AuthEmailVerificationNotRequiredError();
    }
    const previous = await this.store.readAccountEmailChange(account.candidateId);
    const retryAfter = resendWaitSeconds(previous?.last_sent_at ?? null, now);
    if (retryAfter > 0) throw new AuthEmailVerificationResendTooSoonError(retryAfter);
    await this.reserve(newEmail, clientIp, now, account.candidateId);

    const code = this.newCode(newEmail);
    const request: AccountEmailChangeRow = {
      candidate_id: account.candidateId,
      user_id: userId,
      current_email: currentEmail,
      new_email: newEmail,
      code_hash: emailVerificationCodeHash(account.candidateId, code, this.requiredHashKey()),
      expires_at: new Date(now + EMAIL_VERIFICATION_TTL_MS).toISOString(),
      attempts: 0,
      last_sent_at: new Date(now).toISOString(),
    };
    await this.store.writeAccountEmailChange(request);
    try {
      await this.send(this.delivery({ ...account, email: newEmail }, code, now));
    } catch {
      await this.restoreAccountEmailChange(account.candidateId, previous);
      throw new AuthEmailVerificationDeliveryError();
    }
    return {
      email: newEmail,
      expiresAt: request.expires_at,
      resendAfterSeconds: resendWaitSeconds(request.last_sent_at, now),
    };
  }

  async pendingAccountEmailChange(
    candidateId: string,
    now = Date.now(),
  ): Promise<PendingAccountEmailChange | null> {
    const request = await this.store.readAccountEmailChange(candidateId);
    if (!request || Date.parse(request.expires_at) <= now) return null;
    return {
      email: request.new_email,
      expiresAt: request.expires_at,
      resendAfterSeconds: resendWaitSeconds(request.last_sent_at, now),
    };
  }

  /** Подтверждение смены почты одной операцией хранилища; возвращает новый адрес. */
  async verifyAccountEmailChange(candidateId: string, code: string, now = Date.now()): Promise<string> {
    const result = await this.accounts.verifyEmailChange({
      candidateId,
      nowMs: now,
      submittedCodeHash: emailVerificationCodeHash(candidateId, code, this.requiredHashKey()),
      maxAttempts: EMAIL_VERIFICATION_MAX_ATTEMPTS,
    });
    switch (result.status) {
      case 'ok':
        return result.newEmail;
      case 'not_pending':
        throw new AuthAccountEmailChangeNotPendingError();
      case 'expired':
        throw new AuthEmailVerificationExpiredError();
      case 'locked':
        throw new AuthEmailVerificationLockedError();
      case 'stale':
        throw new AuthAccountEmailChangeStaleError();
      case 'email_taken':
        throw new AuthEmailTakenError();
      case 'invalid_code':
        throw result.locked ? new AuthEmailVerificationLockedError() : new AuthEmailVerificationInvalidCodeError();
    }
  }

  async invalidateAddressChange(candidateId: string): Promise<void> {
    await this.store.clearPending(candidateId);
  }

  private newCode(email: string): string {
    return newEmailVerificationCode(
      this.fixedCode && isVerificationTestAddress(email, this.bypassDomains)
        ? this.fixedCode
        : undefined,
    );
  }

  private async send(delivery: EmailVerificationDelivery): Promise<void> {
    if (!this.sendEmail) {
      throw new AuthEmailVerificationDeliveryError();
    }
    await this.sendEmail(delivery);
  }

  private delivery(
    account: EmailVerificationAccount,
    code: string,
    now: number,
  ): EmailVerificationDelivery {
    if (!account.candidateId || !account.email) {
      throw new Error('email verification requires a candidate and address');
    }
    return {
      candidateId: account.candidateId,
      email: account.email,
      displayName: account.displayName,
      code,
      expiresAt: new Date(now + EMAIL_VERIFICATION_TTL_MS).toISOString(),
    };
  }

  private async reserve(email: string, clientIp: string, now: number, accountId?: string): Promise<void> {
    const retryAfter = await this.rateLimiter.checkAndRecord(email, clientIp, now, accountId);
    if (retryAfter !== null) throw new AuthEmailVerificationRateLimitError(retryAfter);
  }

  private async writePending(candidateId: string, code: string, now: number): Promise<void> {
    const codeHash = emailVerificationCodeHash(candidateId, code, this.requiredHashKey());
    await this.store.writePending(candidateId, codeHash, new Date(now + EMAIL_VERIFICATION_TTL_MS).toISOString());
  }

  private async restoreAccountEmailChange(candidateId: string, previous: AccountEmailChangeRow | undefined): Promise<void> {
    if (previous) await this.store.writeAccountEmailChange(previous);
    else await this.store.deleteAccountEmailChange(candidateId);
  }

  private matches(candidateId: string, code: string, storedHash: string): boolean {
    const expected = Buffer.from(emailVerificationCodeHash(candidateId, code, this.requiredHashKey()), 'hex');
    const stored = Buffer.from(storedHash, 'hex');
    return expected.length === stored.length && timingSafeEqual(expected, stored);
  }

  private requiredHashKey(): Buffer {
    if (!this.hashKey) throw new Error('email verification hash key is required');
    return this.hashKey;
  }
}

function resendWaitSeconds(lastSentAt: string | null, now: number): number {
  if (!lastSentAt) return 0;
  return Math.max(0, Math.ceil((Date.parse(lastSentAt) + EMAIL_VERIFICATION_RESEND_MS - now) / 1_000));
}

function registrationAccountId(account: EmailVerificationAccount): string | undefined {
  return account.candidateId && account.candidateId !== 'pending-registration'
    ? account.candidateId
    : undefined;
}
