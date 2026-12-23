import { createHash } from 'node:crypto';
import { interfaceLocale, t } from '../../shared/i18n/t';
import { SOURCE_LANGUAGE } from '../../shared/i18n/language';
import { deviceLabelText } from '../../shared/deviceLabelText';
import { requestLanguage } from '../i18n/requestLanguage';
import type { AppSignInDelivery } from './authTypes';
import { escapeHtml } from './passkeyAddedEmail';
import { privacyFooterHtml } from './emailPrivacyFooter';

interface AppSignInNotifierOptions {
  readonly apiKey: string;
  readonly from: string;
  readonly publicBaseUrl: string;
  readonly fetchImpl?: typeof fetch;
}

/** Часового пояса читателя сервер не знает: по-русски — Москва, остальным — UTC (B845). */
function signInTime(at: Date): string {
  const russian = requestLanguage() === SOURCE_LANGUAGE;
  const time = new Intl.DateTimeFormat(interfaceLocale(), {
    timeZone: russian ? 'Europe/Moscow' : 'UTC',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(at);
  return russian ? t('{time} по Москве', { time }) : `${time} UTC`;
}

/**
 * B755: письмо владельцу о входе в приложение через системный лист — сразу, с устройством и
 * временем. Решение оркестратора (вариант «без кода сверки»): о каждом таком входе владелец
 * узнаёт по почте и может завершить сессию в «Вход и безопасность».
 */
export function buildAppSignInNotifier({
  apiKey,
  from,
  publicBaseUrl,
  fetchImpl = fetch,
}: AppSignInNotifierOptions): (input: AppSignInDelivery) => Promise<void> {
  return async (input) => {
    const securityUrl = new URL('/app/account/security', publicBaseUrl).toString();
    const greeting = input.displayName
      ? t('Здравствуйте, {name}!', { name: escapeHtml(input.displayName) })
      : t('Здравствуйте!');
    const when = signInTime(input.at);
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'User-Agent': 'openqareer/1.0',
        'Idempotency-Key': `app-sign-in/${createHash('sha256')
          .update(`${input.email}/${input.at.toISOString()}`)
          .digest('hex')
          .slice(0, 40)}`,
      },
      body: JSON.stringify({
        from,
        to: [input.email],
        subject: t('Вход в приложение OpenQareer'),
        html: appSignInHtml(greeting, input.deviceLabel, when, securityUrl),
      }),
    });
    if (!response.ok) {
      throw new Error(`app sign-in email rejected with status ${response.status}`);
    }
  };
}

function appSignInHtml(
  greeting: string,
  deviceLabel: string,
  when: string,
  securityUrl: string,
): string {
  return `<!doctype html>
<html lang="${requestLanguage()}">
  <body style="margin:0;background:#f4f7f6;font-family:Arial,sans-serif;color:#17211f">
    <main style="max-width:560px;margin:0 auto;padding:32px 24px">
      <p style="margin:0 0 16px;font-size:16px;line-height:1.5">${greeting}</p>
      <p style="margin:0 0 24px;font-size:16px;line-height:1.5">${t('Выполнен вход в ваш аккаунт OpenQareer: «{device}», {when}.', { device: escapeHtml(deviceLabelText(deviceLabel)), when: escapeHtml(when) })}</p>
      <a href="${escapeHtml(securityUrl)}" style="display:inline-block;padding:12px 18px;border-radius:12px;background:#2f6f62;color:#ffffff;text-decoration:none;font-weight:700">${t('Вход и безопасность')}</a>
      <p style="margin:24px 0 0;color:#60736e;font-size:13px;line-height:1.5">${t('Если это были не вы, завершите эту сессию в «Вход и безопасность» и смените пароль.')}</p>
      ${privacyFooterHtml()}
    </main>
  </body>
</html>`;
}
