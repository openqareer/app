/**
 * B926: зарплата ленты главной в валюте посетителя по курсу ЦБ. Пересчитанная сумма помечена «≈»,
 * как в кабинете; без курса или с непонятной подписью остаётся сумма работодателя.
 */
import type { AppMoneyCurrency } from './b640AppPreferences';
import { convertAmount, currencyCode, type CurrencyRates } from './currencyRates';
import { CONVERTED_MARK, readSalaryLabel } from './landingStats';

const SIGN_CODE: Readonly<Record<string, string>> = {
  '₽': 'RUB',
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '₸': 'KZT',
  '₴': 'UAH',
  Br: 'BYN',
};

const TARGET_SIGN: Readonly<Record<AppMoneyCurrency, string>> = {
  RUB: '₽',
  USD: '$',
  EUR: '€',
  AED: 'AED',
};

export interface ShownSalary {
  readonly bound: string;
  readonly values: readonly number[];
  readonly currency: string;
  readonly period: string;
  readonly converted: boolean;
}

/** Пересчёт не точнее трёх знаков: «≈ 8 001 234 ₽» читалось бы как обещание. */
function rounded(value: number): number {
  const step = value >= 10_000 ? 1_000 : value >= 1_000 ? 100 : value >= 100 ? 10 : 1;
  return Math.round(value / step) * step;
}

/** Сумма для показа; null, когда подпись не разобрана. */
export function convertSalary(
  label: string,
  target: AppMoneyCurrency,
  rates: CurrencyRates | undefined,
): ShownSalary | null {
  const parts = readSalaryLabel(label);
  if (!parts) return null;
  const code = SIGN_CODE[parts.sign] ?? (/^[A-Z]{3}$/u.test(parts.sign) ? parts.sign : undefined);
  if (!code) return null;
  const { bound, period } = parts;
  const own: ShownSalary = {
    bound,
    values: parts.values,
    currency: currencyCode(code),
    period,
    converted: false,
  };
  if (own.currency === target) return own;
  const values = parts.values.map((value) =>
    rounded(convertAmount(value, code, target, rates) ?? 0),
  );
  if (values.some((value) => value <= 0)) return own;
  return { bound, values: [...new Set(values)], currency: target, period, converted: true };
}

/** Сумма уже в этой валюте или пересчитывается в неё по имеющемуся курсу. */
export function isShownIn(
  label: string,
  target: AppMoneyCurrency,
  rates: CurrencyRates | undefined,
): boolean {
  return convertSalary(label, target, rates)?.currency === target;
}

/** В подписи разобраны и сумма, и валюта. */
export function namesCurrency(label: string): boolean {
  return convertSalary(label, 'USD', undefined) !== null;
}

/** Подпись ленты в валюте посетителя, в том же виде, что и подпись каталога. */
export function convertSalaryLabel(
  label: string,
  target: AppMoneyCurrency,
  rates: CurrencyRates | undefined,
): string {
  const salary = convertSalary(label, target, rates);
  if (!salary?.converted) return label;
  const amount = salary.values.map((value) => value.toLocaleString('ru-RU')).join(' — ');
  const body = `${salary.bound}${amount} ${TARGET_SIGN[target]}`;
  return `${CONVERTED_MARK}${[body, salary.period].filter(Boolean).join(' ')}`;
}
