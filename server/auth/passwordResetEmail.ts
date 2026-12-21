import { createHash } from 'node:crypto';
import type { PasswordResetDelivery } from './authService';
import { privacyFooterHtml } from './emailPrivacyFooter';
import { requestLanguage } from '../i18n/requestLanguage';

interface PasswordResetNotifierOptions {
  apiKey: string;
  from: string;
  publicBaseUrl: string;
  fetchImpl?: typeof fetch;
}

export function buildPasswordResetNotifier({
  apiKey,
  from,
  publicBaseUrl,
  fetchImpl = fetch,
}: PasswordResetNotifierOptions): (input: PasswordResetDelivery) => Promise<void> {
  return async (input) => {
    // Письма на своём языке есть у русского и английского.
    const english = requestLanguage() !== 'ru';
    const resetUrl = new URL(english ? '/en/reset-password' : '/reset-password', publicBaseUrl);
    resetUrl.searchParams.set('token', input.token);
    const text = english ? EMAIL_TEXT.en : EMAIL_TEXT.ru;
    const name = input.displayName ? escapeHtml(input.displayName) : null;
    const greeting = name ? text.greetingNamed(name) : text.greeting;
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'User-Agent': 'openqareer/1.0',
        'Idempotency-Key': `password-reset/${createHash('sha256')
          .update(input.token)
          .digest('hex')
          .slice(0, 40)}`,
      },
      body: JSON.stringify({
        from,
        to: [input.email],
        subject: text.subject,
        html: passwordResetHtml(text, greeting, resetUrl.toString(), english ? 'en' : 'ru'),
      }),
    });
    if (!response.ok) {
      throw new Error(`password reset email rejected with status ${response.status}`);
    }
  };
}

interface EmailText {
  readonly subject: string;
  readonly greeting: string;
  readonly greetingNamed: (name: string) => string;
  readonly title: string;
  readonly intro: string;
  readonly action: string;
  readonly ignore: string;
}

const EMAIL_TEXT: Readonly<Record<'ru' | 'en', EmailText>> = {
  ru: {
    subject: 'Сброс пароля — OpenQareer',
    greeting: 'Здравствуйте!',
    greetingNamed: (name) => `Здравствуйте, ${name}!`,
    title: 'Сброс пароля',
    intro:
      'Мы получили запрос на сброс пароля. Ссылка действует один час и сработает только один раз.',
    action: 'Задать новый пароль',
    ignore: 'Если вы не запрашивали сброс, ничего делать не нужно.',
  },
  en: {
    subject: 'Reset your OpenQareer password',
    greeting: 'Hello,',
    greetingNamed: (name) => `Hello ${name},`,
    title: 'Reset your password',
    intro:
      'We received a request to reset your password. The link works once and expires in one hour.',
    action: 'Set a new password',
    ignore: 'If you did not request a reset, you can ignore this email.',
  },
};

function passwordResetHtml(
  text: EmailText,
  greeting: string,
  resetUrl: string,
  language: 'ru' | 'en',
): string {
  return `<!doctype html>
<html lang="${language}">
  <body style="margin:0;background:#f4f7f6;color:#17352f;font-family:Arial,sans-serif">
    <main style="max-width:560px;margin:32px auto;padding:32px;background:#ffffff;border:1px solid #d8e5e1;border-radius:20px">
      <p style="margin:0 0 16px;color:#2f6f62;font-weight:700">OpenQareer</p>
      <h1 style="margin:0 0 16px;font-size:26px">${text.title}</h1>
      <p style="margin:0 0 12px;line-height:1.6">${greeting}</p>
      <p style="margin:0 0 24px;line-height:1.6">${text.intro}</p>
      <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:12px 18px;border-radius:12px;background:#2f6f62;color:#ffffff;text-decoration:none;font-weight:700">${text.action}</a>
      <p style="margin:24px 0 0;color:#60736e;font-size:13px;line-height:1.5">${text.ignore}</p>
      ${privacyFooterHtml()}
    </main>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return character;
    }
  });
}
