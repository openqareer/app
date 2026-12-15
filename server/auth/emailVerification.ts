import { createHash, createHmac, randomInt } from 'node:crypto';
import { deriveKey } from './derivedHmacKey';
import type { LimitStore } from './limitStore';
import { MemoryLimitStore } from './memoryLimitStore';

export { EMAIL_VERIFICATION_CUTOVER_AT } from '../data/emailVerificationSchema';
export const EMAIL_VERIFICATION_TTL_MS = 15 * 60 * 1_000;
export const EMAIL_VERIFICATION_RESEND_MS = 60 * 1_000;
export const EMAIL_VERIFICATION_RATE_LIMIT_MS = 60 * 60 * 1_000;
export const EMAIL_VERIFICATION_MAX_ATTEMPTS = 5;
export const EMAIL_VERIFICATION_MAX_SENDS_PER_HOUR = 5;

export interface EmailVerificationDelivery {
  readonly candidateId: string;
  readonly email: string;
  readonly displayName: string | null;
  readonly code: string;
  readonly expiresAt: string;
}

export interface EmailVerificationDeliveryFailure {
  readonly errorCategory: 'provider-response' | 'provider-unavailable' | 'delivery-failed';
  readonly responseCode: number | null;
  readonly recipientHash: string;
}

export function newEmailVerificationCode(fixedCode?: string): string {
  return fixedCode ?? String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function emailVerificationCodeHash(
  candidateId: string,
  code: string,
  secret: Buffer,
): string {
  return createHmac('sha256', deriveKey(secret, 'email-verification-code'))
    .update(`openqareer-email-verification-v1\u0000${candidateId}\u0000${code}`)
    .digest('hex');
}

export function emailVerificationDeliveryFailure(
  email: string,
  error: unknown,
  secret: Buffer,
): EmailVerificationDeliveryFailure {
  const responseCode = responseCodeFrom(error);
  return {
    errorCategory:
      responseCode !== null
        ? 'provider-response'
        : error instanceof TypeError
          ? 'provider-unavailable'
          : 'delivery-failed',
    responseCode,
    recipientHash: createHmac('sha256', deriveKey(secret, 'email-delivery-recipient'))
      .update(email.trim().toLowerCase())
      .digest('hex'),
  };
}

function responseCodeFrom(error: unknown): number | null {
  if (typeof error !== 'object' || error === null) return null;
  const record = error as { status?: unknown; statusCode?: unknown };
  const code = typeof record.statusCode === 'number' ? record.statusCode : record.status;
  return typeof code === 'number' && Number.isInteger(code) && code >= 100 && code <= 599
    ? code
    : null;
}

export function isVerificationTestAddress(
  email: string,
  bypassDomains: readonly string[],
): boolean {
  const domain = email.slice(email.lastIndexOf('@') + 1).trim().toLowerCase().replace(/\.+$/u, '');
  return bypassDomains.some((value) => {
    const bypass = value.trim().toLowerCase().replace(/\.+$/u, '');
    return bypass.length > 0 && (domain === bypass || domain.endsWith(`.${bypass}`));
  });
}

export class EmailVerificationRateLimiter {
  constructor(private readonly store: LimitStore = new MemoryLimitStore()) {}

  async checkAndRecord(
    email: string,
    clientIp: string,
    now: number,
    accountId?: string,
  ): Promise<number | null> {
    return this.store.checkAndRecord(emailVerificationLimitKeys(email, clientIp, accountId), {
      max: EMAIL_VERIFICATION_MAX_SENDS_PER_HOUR,
      windowMs: EMAIL_VERIFICATION_RATE_LIMIT_MS,
    }, now);
  }
}

export function emailVerificationLimitKeys(email: string, clientIp: string, accountId: string | undefined): string[] {
  const normalizedEmail = email.trim().toLowerCase();
  const dimensions = [
    ['email', normalizedEmail],
    ['ip', clientIp.trim()],
    ['pair', normalizedEmail + '\u0000' + clientIp.trim()],
    ...(accountId ? [['account', accountId] as [string, string]] : []),
  ];
  return dimensions.map(
    ([scope, value]) => `verification:${scope}:${createHash('sha256').update(value).digest('hex')}`,
  );
}
