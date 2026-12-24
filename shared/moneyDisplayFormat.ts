import { convertAmount, sameCurrency, type CurrencyRates } from './currencyRates';
import { formatMarketSalaryRange, formatSalaryAmount } from './marketSalaryEstimate';
import { interfaceLocale, t } from './i18n/t';

/** B935: в чём показывать суммы: выбранная валюта и курсы (без курсов не пересчитываем). */
export interface MoneyDisplay {
  readonly currency: string;
  readonly rates?: CurrencyRates;
}

const RUBLE = new Set(['RUB', 'RUR']);

/** Сумма целиком в выбранной валюте («≈» у пересчитанной); без курса — в своей. */
export function incomeIn(amount: number, currency: string, money: MoneyDisplay): string {
  const target = money.currency === 'ORIG' ? currency : money.currency;
  const converted = sameCurrency(currency, target)
    ? undefined
    : convertAmount(amount, currency, target, money.rates);
  if (converted === undefined) {
    return RUBLE.has(currency)
      ? t('{amounts} ₽', { amounts: amount.toLocaleString(interfaceLocale()) })
      : formatSalaryAmount(amount, currency);
  }
  return `≈ ${formatSalaryAmount(Math.round(converted / 100) * 100, target)}`;
}

/** Пересчёт до сотен: «2 391 €» выглядело бы точной цифрой. */
function rounded(amount: number, money: MoneyDisplay): number | undefined {
  const value = convertAmount(amount, 'RUB', money.currency, money.rates);
  return value === undefined ? undefined : Math.round(value / 100) * 100;
}

/**
 * Рублёвая вилка в выбранной валюте: «≈ $3–5 тыс.». `undefined` — пересчитывать не во что
 * или нечем, вызывающий показывает рубли как раньше.
 */
export function formatRubleRange(
  min: number | undefined,
  max: number | undefined,
  money: MoneyDisplay,
): string | undefined {
  if (RUBLE.has(money.currency) || money.currency === 'ORIG') return undefined;
  const low = min ? rounded(min, money) : undefined;
  const high = max ? rounded(max, money) : undefined;
  if (low !== undefined && high !== undefined) {
    return formatMarketSalaryRange({ low, high, currency: money.currency });
  }
  const single = low ?? high;
  if (single === undefined) return undefined;
  const amount = `≈ ${formatSalaryAmount(single, money.currency)}`;
  return low === undefined
    ? t('до {money}', { money: amount })
    : t('от {money}', { money: amount });
}
