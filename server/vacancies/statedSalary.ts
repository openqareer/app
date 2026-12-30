import type { UnifiedVacancy, VacancySalary } from '../domain/unifiedVacancy';
import { shownSalaryPeriod } from '../../shared/monthlyRubSalary';
import { withTextSalary } from './textSalary';

/**
 * B988: работодатель назвал двум вакансиям разную зарплату. Сравниваются только его суммы — поле
 * источника или вилка из текста, рыночные оценки сюда не попадают. Нижняя граница без верхней
 * («от 120 000») открыта, поэтому с большей суммой она пересекается.
 */
type Stated = Pick<
  UnifiedVacancy,
  'title' | 'location' | 'salary' | 'description' | 'fullDescription'
>;

const HOURLY_AMOUNT = String.raw`\d{1,2}(?:\.\d{1,2})?`;
/** «hiring range is $35.79-$35.99», «$19.00 - $22.00 per hour»; годовые вилки читает `textSalary`. */
const HOURLY_RANGE = new RegExp(
  String.raw`(?<![\p{L}\d$])\$\s?(${HOURLY_AMOUNT})\s?(?:[-–—]|to)\s?\$\s?(${HOURLY_AMOUNT})(?![\d,.]*\d|\s?[kKmM%])`,
  'gu',
);
const PAY_BEFORE = /\b(?:pay|salary|wage|wages|rate|compensation|hiring range)\b[^$]{0,60}$/iu;
const HOUR_AFTER = /^\s*(?:USD\s*)?(?:\/\s?|per\s|an\s)?\s?(?:hour|hr)/iu;
const NEARBY = 90;

function hourlyFromText(text: string): VacancySalary | undefined {
  const found = new Map<string, VacancySalary>();
  for (const match of text.matchAll(HOURLY_RANGE)) {
    const end = match.index + match[0].length;
    const isPay =
      PAY_BEFORE.test(text.slice(Math.max(0, match.index - NEARBY), match.index)) ||
      HOUR_AFTER.test(text.slice(end, end + 20));
    const [from, to] = [Number(match[1]), Number(match[2])];
    if (isPay && from <= to)
      found.set(`${from}-${to}`, { from, to, currency: 'USD', period: 'hour' });
  }
  // Несколько вилок — по городам или уровням: какая здесь своя, неизвестно.
  return found.size === 1 ? [...found.values()][0] : undefined;
}

export function statedSalaryOf(vacancy: Stated): VacancySalary | undefined {
  const { salary } = withTextSalary(vacancy);
  if (salary?.from || salary?.to) return salary;
  return hourlyFromText(vacancy.fullDescription || vacancy.description || '');
}

const currencyOf = (salary: VacancySalary): string =>
  (salary.currency ?? 'RUR').trim().toUpperCase().replace(/^RUB$/u, 'RUR');

/** Валюта и период одни, а вилки не пересекаются. Названа одна или период разный — решает текст. */
export function hasOtherSalary(
  a: VacancySalary | undefined,
  b: VacancySalary | undefined,
): boolean {
  if (!a || !b || currencyOf(a) !== currencyOf(b)) return false;
  const period = shownSalaryPeriod(a, undefined);
  if (period === 'unknown' || period !== shownSalaryPeriod(b, undefined)) return false;
  const isBelow = (low: VacancySalary, high: VacancySalary): boolean =>
    Boolean(low.to && high.from && low.to < high.from);
  return isBelow(a, b) || isBelow(b, a);
}
