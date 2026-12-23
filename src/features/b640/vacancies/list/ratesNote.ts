import { dayMonth, isRussianInterface } from '../../../../../shared/i18n/dates';
import { t } from '../../../../../shared/i18n/t';
import type { CurrencyRates } from '../../../../../shared/currencyRates';
import { fallbackCurrency } from '../../account/fallbackCurrency';
import type { MoneyCurrency } from '../format';
import { ratePairs } from '../ratePairs';

/** Текст ⓘ у «Денег»: курс ЦБ с датой; без курса ⓘ нет. */
export function ratesTipText(
  rates: CurrencyRates | undefined,
  currency?: MoneyCurrency,
): string | null {
  if (!rates) return null;
  const [, month, day] = rates.date.split('-');
  const shortDay = isRussianInterface()
    ? `${day}.${month}`
    : dayMonth(new Date(rates.date), 'short', 'UTC');
  const target = !currency || currency === 'ORIG' ? fallbackCurrency() : currency;
  const pairs = ratePairs(rates, ['USD', 'EUR'], target);
  if (pairs.length === 0) return null;
  return t('Пересчёт по курсу ЦБ на {date}: {pairs}. Нет курса — исходная сумма без «≈».', {
    date: shortDay,
    pairs: pairs.join(', '),
  });
}
