/** g06z «Отклики закончились»: период тарифа из `GET /candidate/billing/quotas`. */
import { interfaceLocale, t } from '../../../../../shared/i18n/t';

export interface ApplicationPeriod {
  readonly startedAt: string;
  readonly endsAt: string | null;
  readonly calendarMonth: boolean;
  readonly sent: number;
  readonly invited: number;
}

/** «ноябрь», «November». */
const monthName = (iso: string): string =>
  new Intl.DateTimeFormat(interfaceLocale(), { month: 'long', timeZone: 'UTC' }).format(
    new Date(iso),
  );

/** Старый сервер поля не присылает: тогда `null`, и блок остаётся с прежним текстом. */
export function readApplicationPeriod(summary: unknown): ApplicationPeriod | null {
  const value = (summary as { readonly applicationPeriod?: Partial<ApplicationPeriod> } | null)
    ?.applicationPeriod;
  const valid =
    value &&
    typeof value.startedAt === 'string' &&
    !Number.isNaN(Date.parse(value.startedAt)) &&
    typeof value.calendarMonth === 'boolean' &&
    Number.isInteger(value.sent) &&
    Number.isInteger(value.invited);
  return valid ? (value as ApplicationPeriod) : null;
}

export function quotaPeriodText(period: ApplicationPeriod): {
  readonly title: string;
  readonly line: string;
} {
  const { sent, invited } = period;
  return period.calendarMonth
    ? {
        title: t('Отклики на {month} закончились', { month: monthName(period.startedAt) }),
        line: t(
          'За месяц: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.',
          { sent, invited },
        ),
      }
    : {
        title: t('Отклики на этот период закончились'),
        line: t(
          'За период: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.',
          { sent, invited },
        ),
      };
}
