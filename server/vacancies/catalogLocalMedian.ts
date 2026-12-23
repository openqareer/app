/**
 * B918: на странице другого языка медиана идёт только в валюте страны города, из вилок с периодом,
 * названным источником. Нет такой группы вилок — нет ни строки, ни вопроса о зарплате.
 */
import { interfaceLocale } from '../../shared/i18n/t';
import { salaryPeriods } from './salaryLabelLocalized';
import type { SalaryGroup, SalaryStats } from './catalogSalaryStats';
import { MIN_SECTION_SAMPLE } from './catalogSectionFacts';

export interface LocalMedian {
  readonly value: string;
  readonly low: string;
  readonly high: string;
  /** «в год» на языке страницы. */
  readonly period: string;
  readonly sample: number;
}

const PERIOD_SOURCE: Readonly<Record<SalaryGroup['period'], string>> = {
  hour: 'в час',
  month: 'в месяц',
  year: 'в год',
};

/** Вызывать внутри `inLanguage`: числа и знак валюты — по языку страницы. */
export function localMedian(
  currency: string | undefined,
  stats: SalaryStats | undefined,
): LocalMedian | undefined {
  // Группы отсортированы по числу вилок: первая в этой валюте — самая большая.
  const group = stats?.groups?.find(
    (item) => item.currency === currency && item.sample >= MIN_SECTION_SAMPLE,
  );
  if (!group) return undefined;
  const format = new Intl.NumberFormat(interfaceLocale(), {
    style: 'currency',
    currency: group.currency,
    maximumFractionDigits: 0,
  });
  const money = (value: number) => format.format(value).replace(/\u202f/gu, '\u00a0');
  return {
    value: money(group.median),
    low: money(group.low),
    high: money(group.high),
    period: salaryPeriods()[PERIOD_SOURCE[group.period]]!,
    sample: group.sample,
  };
}
