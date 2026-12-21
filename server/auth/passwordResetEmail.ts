import { createHash } from 'node:crypto';
import { isTranslatedAuthLanguage, localizeAuthTarget } from '../../shared/authLanguagePath';
import type { CabinetLanguage } from '../../shared/i18n/language';
import { t } from '../../shared/i18n/t';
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
    const resetUrl = new URL(resetPath(requestLanguage()), publicBaseUrl);
    resetUrl.searchParams.set('token', input.token);
    const text = emailText(input.displayName);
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
        html: passwordResetHtml(text, resetUrl.toString()),
      }),
    });
    if (!response.ok) {
      throw new Error(`password reset email rejected with status ${response.status}`);
    }
  };
}

/** Язык без своей страницы сброса ведём на английскую. */
function resetPath(language: CabinetLanguage): string {
  const page = language === 'ru' || isTranslatedAuthLanguage(language) ? language : 'en';
  return localizeAuthTarget('/reset-password', page);
}

interface EmailText {
  readonly subject: string;
  readonly greeting: string;
  readonly title: string;
  readonly intro: string;
  readonly action: string;
  readonly ignore: string;
}

function emailText(displayName: string | null): EmailText {
  return {
    subject: t('Сброс пароля — OpenQareer'),
    greeting: displayName
      ? t('Здравствуйте, {name}!', { name: escapeHtml(displayName) })
      : t('Здравствуйте!'),
    title: t('Сброс пароля'),
    intro: t(
      'Мы получили запрос на сброс пароля. Ссылка действует один час и сработает только один раз.',
    ),
    action: t('Задать новый пароль'),
    ignore: t('Если вы не запрашивали сброс, ничего делать не нужно.'),
  };
}

function passwordResetHtml(text: EmailText, resetUrl: string): string {
  return `<!doctype html>
<html lang="${requestLanguage()}">
  <body style="margin:0;background:#f4f7f6;color:#17352f;font-family:Arial,sans-serif">
    <main style="max-width:560px;margin:32px auto;padding:32px;background:#ffffff;border:1px solid #d8e5e1;border-radius:20px">
      <p style="margin:0 0 16px;color:#2f6f62;font-weight:700">OpenQareer</p>
      <h1 style="margin:0 0 16px;font-size:26px">${text.title}</h1>
      <p style="margin:0 0 12px;line-height:1.6">${text.greeting}</p>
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
