import { interfaceLocale, t } from '../../../shared/i18n/t';
import { DECIMAL_BELOW } from '../../../shared/marketSalaryEstimate';
import type { CurrencyRates } from '../../../shared/currencyRates';
import { shownSalaryPeriod, type SalaryPeriod } from '../../../shared/monthlyRubSalary';
import type { MatchedVacancyItem } from '../coach/cabinetTypes';

type Salary = MatchedVacancyItem['cluster']['salary'];

const CURRENCY_SYMBOLS: Record<string, string> = {
  usd: '$',
  eur: '€',
  rub: '₽',
  rur: '₽', // hh.ru still reports roubles as RUR
  gbp: '£',
};

const ROUBLE: ReadonlySet<string> = new Set(['rub', 'rur', '₽']);

function currencyCode(currency?: string): string {
  return (currency ?? '').trim().toLowerCase();
}

/** `450000` → `450` (тысячи). Небольшая сумма в валюте — с долей: «2,4», не «2» (B935). */
function thousandsAmount(amount: number, currency?: string): string {
  const small = amount < DECIMAL_BELOW && !ROUBLE.has(currencyCode(currency));
  return new Intl.NumberFormat(interfaceLocale(), {
    maximumFractionDigits: small ? 1 : 0,
  }).format(amount / 1000);
}

/** «450–600 тыс. ₽», «$190–240 тыс.», «5 000 тыс. JPY» — как деньги в макете 4. */
function withCurrency(amounts: string, currency?: string): string {
  const code = currencyCode(currency);
  if (ROUBLE.has(code)) return t('{amounts} тыс. ₽', { amounts });
  const sign = CURRENCY_SYMBOLS[code];
  if (sign) return t('{sign}{amounts} тыс.', { sign, amounts });
  return code
    ? t('{amounts} тыс. {code}', { amounts, code: code.toUpperCase() })
    : t('{amounts} тыс.', { amounts });
}

/**
 * Компактная строка вилки для строки списка вакансий: «450–600 тыс. ₽»,
 * одна граница — с префиксом «от»/«до», без данных — «не указана».
 */
export function formatCompensationCompact(salary: Salary): string {
  if (!salary || (salary.from === undefined && salary.to === undefined)) {
    return t('не указана');
  }
  if (Math.max(salary.from ?? 0, salary.to ?? 0) < THOUSAND) return plainCompensation(salary);
  const [from, to] = [salary.from, salary.to].map((amount) =>
    amount === undefined ? undefined : thousandsAmount(amount, salary.currency),
  );
  if (from !== undefined && to !== undefined) {
    // Himalayas отдаёт одну сумму как from = to: «€500–500 тыс.» читается как ошибка (29.10).
    return withCurrency(from === to ? from : `${from}–${to}`, salary.currency);
  }
  if (from !== undefined) {
    return t('от {value}', { value: withCurrency(from, salary.currency) });
  }
  return t('до {value}', { value: withCurrency(to as string, salary.currency) });
}

const PERIOD_WORDS: Readonly<Record<SalaryPeriod, string>> = {
  hour: t('в час'),
  month: '',
  year: t('в год'),
  unknown: '',
};

function periodTail(period: SalaryPeriod): string {
  const word = PERIOD_WORDS[period];
  return word ? ` ${word}` : '';
}

/** Сумма как в вакансии, с периодом: «$218–265 тыс. в год», «$250–400 в час». */
export function formatStatedCompensation(salary: Salary, rates?: CurrencyRates): string {
  if (!salary || (salary.from === undefined && salary.to === undefined))
    return formatCompensationCompact(salary);
  return formatPeriodAmounts(salary, shownSalaryPeriod(salary, rates));
}

export function formatPeriodAmounts(salary: NonNullable<Salary>, period: SalaryPeriod): string {
  const sum = period === 'hour' ? formatRateAmounts(salary) : formatCompensationCompact(salary);
  return `${sum}${periodTail(period)}`;
}

/** Слова периода для строк, которые сумму пишут сами. */
export function compensationPeriodWord(salary: NonNullable<Salary>, rates?: CurrencyRates): string {
  return periodTail(shownSalaryPeriod(salary, rates));
}

const THOUSAND = 1000;

/**
 * B765 (B645 23.11): ставка и суммы меньше тысячи — целыми числами, без «$0–0 тыс.»:
 * «$200–300 в час», «€115–130», «от $900».
 */
function plainCompensation(salary: NonNullable<Salary>): string {
  const amounts = formatRateAmounts(salary);
  const tail = periodTail(salary.period === 'hour' ? 'hour' : 'month');
  if (salary.from !== undefined && salary.to !== undefined) return `${amounts}${tail}`;
  const bound =
    salary.from !== undefined
      ? t('от {value}', { value: amounts })
      : t('до {value}', { value: amounts });
  return `${bound}${tail}`;
}

/** B765: почасовая ставка целыми суммами, без «тыс.»: «$250–400», «900–1 200 ₽». */
export function formatRateAmounts(salary: Salary): string {
  const plain = new Intl.NumberFormat(interfaceLocale(), { maximumFractionDigits: 0 });
  const parts = [salary?.from, salary?.to].filter((value): value is number => value !== undefined);
  const amounts = [...new Set(parts)].map((value) => plain.format(value)).join('–');
  const code = currencyCode(salary?.currency);
  if (ROUBLE.has(code)) return t('{amounts} ₽', { amounts });
  const sign = CURRENCY_SYMBOLS[code];
  if (sign) return `${sign}${amounts}`;
  return code ? `${amounts} ${code.toUpperCase()}` : amounts;
}
