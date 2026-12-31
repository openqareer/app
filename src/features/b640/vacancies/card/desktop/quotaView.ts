import { interfaceLocale, t } from '../../../../../../shared/i18n/t';
import { dayMonth } from '../../../../../../shared/i18n/dates';
import type { B640ApplicationQuota } from '../../../../../../shared/b640Vacancies';

export type QuotaView =
  | { readonly kind: 'left'; readonly text: string }
  | { readonly kind: 'out'; readonly title: string; readonly text: string };

const ZONE = 'Europe/Moscow';
const MONTH = new Intl.DateTimeFormat(interfaceLocale(), { month: 'long', timeZone: ZONE });
const DAY_MS = 86_400_000;

/** Остаток откликов макета: «Осталось 18 откликов в этом месяце» или «Отклики на декабрь закончились». */
export function quotaView(quota: B640ApplicationQuota | null): QuotaView | null {
  if (!quota || quota.limit === null || quota.remaining === null) return null;
  const left = Math.max(quota.remaining, 0);
  if (left > 0) {
    return {
      kind: 'left',
      text: t(
        '{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}} в этом месяце',
        { left },
      ),
    };
  }
  const renews = quota.renewsAt ? new Date(quota.renewsAt) : null;
  const valid = renews && !Number.isNaN(renews.getTime()) ? renews : null;
  const more = t('На тарифе выше откликов больше.');
  if (!valid) return { kind: 'out', title: t('Отклики закончились'), text: more };
  return {
    kind: 'out',
    title: t('Отклики на {month} закончились', {
      month: MONTH.format(new Date(valid.getTime() - DAY_MS)),
    }),
    text: `${t('Новые появятся {day}.', { day: dayMonth(valid, 'long', ZONE) })} ${more}`,
  };
}
