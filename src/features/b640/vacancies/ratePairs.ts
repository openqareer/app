import { isRussianInterface } from '../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { convertAmount, currencyCode, type CurrencyRates } from '../../../../shared/currencyRates';

const RATE_SIGN: Readonly<Record<string, string>> = { USD: '$', EUR: '€', AED: 'AED' };

const money = (amount: number, currency: string): string =>
  new Intl.NumberFormat(interfaceLocale(), {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

/**
 * Курсы для подсказки. По-русски и при показе в рублях — сколько рублей стоит единица
 * валюты; в остальных кабинетах — к показываемой валюте, без рублей рядом (B845).
 */
export function ratePairs(
  rates: CurrencyRates,
  codes: readonly string[],
  target: string,
): string[] {
  if (isRussianInterface() || target === 'RUB') {
    return codes.flatMap((code) => {
      const value = rates.rubPerUnit[code];
      if (value === undefined) return [];
      const rate = new Intl.NumberFormat(interfaceLocale(), { maximumFractionDigits: 1 }).format(
        value,
      );
      return [t('1 {sign} = {rate} ₽', { sign: RATE_SIGN[code] ?? code, rate })];
    });
  }
  return codes
    .filter((code) => currencyCode(code) !== currencyCode(target))
    .flatMap((code) => {
      const value = convertAmount(1, code, target, rates);
      return value === undefined
        ? []
        : [`${money(1, currencyCode(code))} = ${money(value, target)}`];
    });
}
