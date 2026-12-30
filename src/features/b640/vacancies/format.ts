import { dayMonth, isRussianInterface } from '../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { placeLabel } from '../../i18n/placeLabel';
import { convertAmount, sameCurrency, type CurrencyRates } from '../../../../shared/currencyRates';
import { ratePairs } from './ratePairs';
import { marketSalaryLabel } from '../../../../shared/marketSalaryEstimate';
import {
  monthlyAmount,
  salaryPeriodOf,
  type SalaryPeriod,
} from '../../../../shared/monthlyRubSalary';
import type { VacancyFitTier } from '../../../../shared/vacancyFitPercent';
import { workFormatLabel } from '../../../../shared/vacancyWorkFormat';
import type { MatchedVacancyItem } from '../../coach/cabinetTypes';
import { compactPlaceLabel } from '../../vacancies/VacancyScreenRowCells';
import {
  formatCompensationCompact,
  formatPeriodAmounts,
} from '../../vacancies/vacancyCompensation';
import { hasRemoteMark, vacancyRemoteLabel } from '../../vacancies/vacancyRemoteLabel';
import { vacancyFormat } from '../../vacancies/vacancyScreenCriteria';

/** Валюта показа денег: рубли, доллары, евро или «Как в вакансии». */
export type MoneyCurrency = 'RUB' | 'USD' | 'EUR' | 'AED' | 'ORIG';

export interface MoneyOptions {
  readonly currency: MoneyCurrency;
  readonly rates?: CurrencyRates;
}

export interface MoneyView {
  /** Полная строка: «≈ 545–636 тыс. ₽». */
  readonly text: string;
  /** Сумма без знака рубля — для ячейки, где «₽» стоит отдельным элементом. */
  readonly amount?: string;
  readonly unit?: string;
  /** Подсказка с исходной суммой и курсом — только у пересчитанных денег. */
  readonly title?: string;
  /** B803: вакансия без зарплаты, показана оценка OpenQareer. */
  readonly estimate?: boolean;
}

const TIER_WORDS: Readonly<Record<VacancyFitTier, string>> = {
  hi: t('сильное'),
  good: t('хорошее'),
  mid: t('частичное'),
  low: t('слабое'),
};

export function fitTierWord(tier: VacancyFitTier): string {
  return TIER_WORDS[tier];
}

export function pluralRu(count: number, one: string, few: string, many: string): string {
  const tens = count % 100;
  const units = count % 10;
  if (units === 1 && tens !== 11) return one;
  if (units >= 2 && units <= 4 && (tens < 12 || tens > 14)) return few;
  return many;
}

export function vacanciesWord(count: number): string {
  return t('{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}', {
    count,
  });
}

function shortDate(date: Date, withYear: boolean): string {
  return new Intl.DateTimeFormat(interfaceLocale(), {
    day: '2-digit',
    month: '2-digit',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'Europe/Moscow',
  }).format(date);
}

/** Дата по ISO-строке: «11.11», для другого года — «10.11.2025»; неверная — пусто. */
export function isoRowDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return shortDate(date, date.getUTCFullYear() !== now.getUTCFullYear());
}

/** Дата строки: «11.11», для другого года — «10.11.2025». */
export function rowDate(item: MatchedVacancyItem, now: Date = new Date()): string {
  const date = new Date(item.cluster.sources[0]?.observedAt ?? item.cluster.firstObservedAt);
  if (Number.isNaN(date.getTime())) return '';
  return shortDate(date, date.getUTCFullYear() !== now.getUTCFullYear());
}

/** Метки удалёнки макета: «Удалённо · везде», «Удалённо · только США». */
export function remoteLabel(cluster: {
  readonly canonicalLocation?: string;
  readonly isRemote: boolean;
  readonly remoteScope?: string;
}): string {
  const label = vacancyRemoteLabel(cluster);
  if (label === t('Удалённо из любой страны')) return t('Удалённо · везде');
  const [lead, ...scope] = label.split(/[,:]\s*/u);
  return scope.length > 0 ? `${lead} · ${scope.join(', ')}` : label;
}

/** Место вакансии; города нет — пустая строка: место в строке не пишем совсем. */
export function rowGeo(item: MatchedVacancyItem): string {
  const { cluster } = item;
  if (cluster.isRemote && vacancyFormat(item) === 'remote') return remoteLabel(cluster);
  // B764: «Remote» в месте — подпись удалёнки по-русски, даже если формат указан иначе.
  if (hasRemoteMark(cluster.canonicalLocation)) return remoteLabel(cluster);
  if (cluster.canonicalLocation) return compactPlaceLabel(placeLabel(cluster.canonicalLocation));
  return cluster.isRemote ? t('Удалённо') : '';
}

/** До стольких городов называем все; при большем числе — первые два и «ещё N». */
const ALL_CITIES_SHOWN = 3;
const FIRST_CITIES = 2;

/** B879: «Москва, Казань» в строке списка; подпись удалёнки городов не перечисляет. */
export function rowGeoCities(item: MatchedVacancyItem): string {
  const geo = rowGeo(item);
  const cities = item.cluster.places?.map((place) => placeLabel(place.city));
  if (!cities || geo.startsWith(t('Удалённо'))) return geo;
  if (cities.length <= ALL_CITIES_SHOWN) return cities.join(', ');
  const rest = cities.length - FIRST_CITIES;
  return t('{cities}, ещё {rest}', { cities: cities.slice(0, FIRST_CITIES).join(', '), rest });
}

export function rowFormat(item: MatchedVacancyItem): string {
  return workFormatLabel(vacancyFormat(item)) ?? '';
}

function isRouble(currency: string | undefined): boolean {
  const code = (currency ?? '').trim().toUpperCase();
  return code === 'RUB' || code === 'RUR' || code === '₽';
}

function splitRouble(text: string): MoneyView {
  return text.endsWith(' ₽') ? { text, amount: text.slice(0, -2), unit: '₽' } : { text };
}

/**
 * Курс ЦБ в подсказке: по-русски и для рублёвых сумм — доллар и евро к рублю (дирхам, когда в нём
 * показываем); в остальных кабинетах — курс валюты вакансии к показываемой (B845).
 */
function ratesNote(rates: CurrencyRates, target: MoneyCurrency, source: string): string {
  const [, month, day] = rates.date.split('-');
  const shortDay = isRussianInterface()
    ? `${day}.${month}`
    : dayMonth(new Date(rates.date), 'short', 'UTC');
  const inRubles = isRussianInterface() || target === 'RUB' || sameCurrency(source, 'RUB');
  const codes = target === 'AED' ? ['USD', 'EUR', 'AED'] : ['USD', 'EUR'];
  const pairs = inRubles ? ratePairs(rates, codes, 'RUB') : ratePairs(rates, [source], target);
  return pairs.length > 0
    ? t('курс ЦБ на {date}: {pairs}', { date: shortDay, pairs: pairs.join(', ') })
    : t('курс ЦБ на {date}', { date: shortDay });
}

type ClusterSalary = NonNullable<MatchedVacancyItem['cluster']['salary']>;

/** B765: колонка — в месяц (правило периода общее с сервером), ставка в час — как есть. */
function shownAmounts(salary: ClusterSalary, period: SalaryPeriod): ClusterSalary {
  if (period === 'hour') return salary;
  return {
    ...salary,
    from: monthlyAmount(salary.from, period),
    to: monthlyAmount(salary.to, period),
  };
}

/** Деньги строки и карточки: в выбранной валюте по курсу ЦБ, без курса — как в вакансии. */
export function moneyView(item: MatchedVacancyItem, options: MoneyOptions): MoneyView {
  return salaryMoneyView(item.cluster.salary, options);
}

/**
 * B803: строка списка — вилка вакансии, а без неё оценка openqareer в том же пересчёте, всегда
 * с «≈» и подсказкой «Оценка openqareer, дата».
 */
export function rowMoneyView(item: MatchedVacancyItem, options: MoneyOptions): MoneyView {
  const salary = item.cluster.salary;
  const market = item.explanation.marketSalary;
  if ((salary && (salary.from !== undefined || salary.to !== undefined)) || !market)
    return moneyView(item, options);
  const { low, high, currency, period } = market;
  const view = salaryMoneyView({ from: low, to: high, currency, period }, options, true);
  const text = view.text.startsWith('≈') ? view.text : `≈ ${view.text}`;
  const amount = view.amount && !view.amount.startsWith('≈') ? `≈ ${view.amount}` : view.amount;
  const label = marketSalaryLabel(market.computedAt);
  return {
    ...view,
    text,
    ...(amount ? { amount } : {}),
    title: view.title ? `${label}. ${view.title}` : label,
    estimate: true,
  };
}

/** То же правило для суммы без строки подборки — у своей вакансии кандидата (B676). */
export function salaryMoneyView(
  salary: ClusterSalary | undefined,
  options: MoneyOptions,
  estimate = false,
): MoneyView {
  if (!salary || (salary.from === undefined && salary.to === undefined))
    return { text: formatCompensationCompact(salary) };
  const period = salaryPeriodOf(salary, options.rates);
  const original = formatPeriodAmounts(salary, period);
  const target = options.currency;
  const source = salary.currency ?? '';
  // Период неизвестен — сумма как в вакансии: пересчёт в месяц и в ₽ был бы выдумкой.
  if (target === 'ORIG' || !source || period === 'unknown') return splitRouble(original);
  if (target === 'RUB' && isRouble(source) && period === 'month') return splitRouble(original);
  const shown = shownAmounts(salary, period);
  const convert = (amount: number | undefined) =>
    amount === undefined ? undefined : convertAmount(amount, source, target, options.rates);
  const from = convert(shown.from);
  const to = convert(shown.to);
  const missing =
    (shown.from !== undefined && from === undefined) ||
    (shown.to !== undefined && to === undefined);
  if (missing || !options.rates) return splitRouble(original);
  const hourly = period === 'hour';
  const sum = formatCompensationCompact({ ...salary, from, to, currency: target });
  const converted = hourly ? t('{sum} в час', { sum }) : sum;
  if (converted === original) return splitRouble(original);
  const view = hourly ? { text: `≈ ${converted}` } : splitRouble(`≈ ${converted}`);
  const rates = ratesNote(options.rates, target, source);
  return {
    ...view,
    title: estimate
      ? t('В валюте оценки {original}; {rates}', { original, rates })
      : t('В вакансии {original}; {rates}', { original, rates }),
  };
}

/** Внешний адрес вакансии: в ссылку и буфер идут только http и https. */
export function safeHttpUrl(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
