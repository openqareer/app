import { createHash } from 'node:crypto';
import type { EmailVerificationDelivery } from './emailVerification';
import { privacyFooterText } from './emailPrivacyFooter';
import { requestLanguage } from '../i18n/requestLanguage';

interface EmailVerificationNotifierOptions {
  readonly apiKey: string;
  readonly from: string;
  readonly fetchImpl?: typeof fetch;
}

export interface EmailVerificationSenderOptions {
  readonly apiKey?: string;
  readonly from?: string;
  readonly environment: string | undefined;
  readonly writeDevelopmentCode?: (line: string) => void;
}

export class EmailVerificationProviderResponseError extends Error {
  constructor(readonly statusCode: number) {
    super('email verification provider rejected the message');
    this.name = 'EmailVerificationProviderResponseError';
  }
}

export function buildEmailVerificationSender(
  options: EmailVerificationSenderOptions,
): ((input: EmailVerificationDelivery) => Promise<void>) | undefined {
  const { apiKey, from } = options;
  if (apiKey && from) return buildEmailVerificationNotifier({ apiKey, from });
  if (options.environment === 'production') return undefined;
  const write = options.writeDevelopmentCode ?? ((line) => process.stderr.write(line));
  return async ({ code }) => {
    write(JSON.stringify({ event: 'email_verification_dev_code', code }) + '\n');
  };
}

export function buildEmailVerificationNotifier({
  apiKey,
  from,
  fetchImpl = fetch,
}: EmailVerificationNotifierOptions): (input: EmailVerificationDelivery) => Promise<void> {
  return async (input) => {
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'User-Agent': 'openqareer/1.0',
        'Idempotency-Key': emailVerificationIdempotencyKey(input),
      },
      body: JSON.stringify({
        from,
        to: [input.email],
        subject: emailVerificationSubject(),
        text: emailVerificationEmailText(input.code),
      }),
    });
    if (!response.ok) {
      throw new EmailVerificationProviderResponseError(response.status);
    }
  };
}

/** B874: язык письма — язык запроса; у кого письма на своём языке нет, тот получает английское. */
export function emailVerificationSubject(): string {
  return requestLanguage() !== 'ru'
    ? 'Your OpenQareer verification code'
    : 'Код подтверждения email — OpenQareer';
}

export function emailVerificationEmailText(code: string): string {
  const body =
    requestLanguage() !== 'ru'
      ? `Your verification code is ${code}. It is valid for 15 minutes. If you did not request it, ignore this email.`
      : `Ваш код подтверждения: ${code}. Он действует 15 минут. Если это были не вы, проигнорируйте письмо.`;
  return `${body}\n\n${privacyFooterText()}`;
}

function emailVerificationIdempotencyKey(input: EmailVerificationDelivery): string {
  return `email-verification/${createHash('sha256')
    .update(`${input.candidateId}\u0000${input.code}`)
    .digest('hex')
    .slice(0, 40)}`;
}
