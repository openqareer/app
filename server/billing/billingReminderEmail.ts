import { interfaceLocale, t } from '../../shared/i18n/t';
import type { RenewalReminderSenderInput } from './renewalRunner';
import type { ServerConfig } from '../config';
import { formatTariffPrice } from '../../shared/tariffPrices';
import { isValidTimezone } from '../../shared/timezoneUtils';

const PLAN_NAMES = { basic: 'Standard', pro: 'Pro', max: 'Max' } as const;

export async function sendBillingRenewalReminder(
  emailConfig: NonNullable<ServerConfig['accountEmail']>,
  reminder: RenewalReminderSenderInput,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const formatter = new Intl.DateTimeFormat(interfaceLocale(), {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: isValidTimezone(reminder.timezone) ? reminder.timezone! : 'UTC',
  });
  const chargeAt = formatter.format(new Date(reminder.periodEnd));
  const amount =
    reminder.currency === 'RUB'
      ? new Intl.NumberFormat(interfaceLocale(), {
          style: 'currency',
          currency: 'RUB',
          maximumFractionDigits: 0,
        }).format(reminder.priceMinor / 100)
      : formatTariffPrice(reminder.priceMinor, reminder.currency);
  const plan = PLAN_NAMES[reminder.planId];
  const text = [
    t('Здравствуйте.'),
    '',
    t('Списание за тариф {plan} запланировано на {chargeAt}. Сумма — {amount}.', {
      plan,
      chargeAt,
      amount,
    }),
    t(
      'Автопродление можно отключить в OpenQareer в разделе «Подписка и оплата». При отмене доступ останется до конца оплаченного периода.',
    ),
    new URL('/app/account/billing', emailConfig.publicBaseUrl).toString(),
  ].join('\n');
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${emailConfig.apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: emailConfig.from,
      to: [reminder.email],
      subject: t('Списание за тариф {plan} {chargeAt}', { plan, chargeAt }),
      text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error('billing_reminder_delivery_failed');
}
