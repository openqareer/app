import { isRussianInterface } from '../../../shared/i18n/dates';

const SIGNS: Readonly<Record<string, string>> = { USD: '$', EUR: '€', GBP: '£' };

/** B935: обозначение валюты у поля ввода; «₽» — только в русском интерфейсе, иначе «RUB». */
export function currencyUnit(currency: string): string {
  const code = currency.toUpperCase();
  if (code === 'RUB' || code === 'RUR') return isRussianInterface() ? '₽' : 'RUB';
  return SIGNS[code] ?? code;
}

/** «$3 000», «3 000 AED» — сумма целиком со своим обозначением. */
export function withCurrencyUnit(amounts: string, currency: string): string {
  const unit = currencyUnit(currency);
  return unit.length === 1 && unit !== '₽' ? `${unit}${amounts}` : `${amounts} ${unit}`;
}
