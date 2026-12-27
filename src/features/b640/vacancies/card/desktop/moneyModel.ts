import { interfaceLocale, t } from '../../../../../../shared/i18n/t';
import { dayMonth, isRussianInterface } from '../../../../../../shared/i18n/dates';
import { cityIn } from '../../../profile/cityCases';
import { placeLabel } from '../../../../i18n/placeLabel';
import { convertAmount, type CurrencyRates } from '../../../../../../shared/currencyRates';
import { monthlySalary, salaryPeriodOf } from '../../../../../../shared/monthlyRubSalary';
import {
  convertMarketSalary,
  formatMarketSalaryRange,
  formatSalaryAmount,
  type MarketSalaryEstimateView,
} from '../../../../../../shared/marketSalaryEstimate';
import type { MatchedVacancyItem } from '../../../../coach/cabinetTypes';
import { salaryMoneyView, type MoneyCurrency } from '../../format';
import type { Expectation } from '../moneyScale';

export interface ScaleModel {
  readonly market?: { readonly left: number; readonly width: number };
  readonly vacancy?: { readonly left: number; readonly width: number };
  readonly me?: number;
  readonly minLabel: string;
  readonly maxLabel: string;
  readonly marketKey?: string;
  readonly meKey?: string;
}

export interface MoneyModel {
  readonly big: string;
  readonly sub: string;
  /** «≈ 370–460 тыс. ₽ по курсу ЦБ на 1 декабря». */
  readonly converted?: string;
  readonly scale?: ScaleModel;
  /** «Можно просить от 260 тыс. ₽.» */
  readonly advice?: string;
}

export interface MoneyInput {
  readonly item: MatchedVacancyItem;
  /** Рынок роли (C5); у вакансии без зарплаты тот же, что в строке подборки. */
  readonly market: MarketSalaryEstimateView | undefined;
  readonly rates: CurrencyRates | undefined;
  readonly currency: MoneyCurrency;
  readonly expectation?: Expectation | undefined;
}

type Range = readonly [number, number];

function isRouble(currency: string): boolean {
  return ['RUR', 'RUB'].includes(currency.toUpperCase());
}

const NUMBER = new Intl.NumberFormat(interfaceLocale(), { maximumFractionDigits: 0 });

/** Число на оси и в ключе: у рублей от 10 000 — тысячи («220»), иначе целиком («4 000»). */
function shortAmount(value: number, currency: string): string {
  return value >= 10_000 && isRouble(currency)
    ? String(Math.round(value / 1000))
    : NUMBER.format(value);
}

const SIGNS: Readonly<Record<string, string>> = { USD: '$', EUR: '€', GBP: '£' };

/** «310 тыс. ₽», «5 000 €»: место знака и слова задаёт язык. */
function withUnit(amount: string, currency: string, thousands = false): string {
  if (isRouble(currency)) {
    return thousands ? t('{amount} тыс. ₽', { amount }) : t('{amount} ₽', { amount });
  }
  return t('{amount} {sign}', {
    amount,
    sign: SIGNS[currency.toUpperCase()] ?? currency.toUpperCase(),
  });
}

/** Сумма в валюте как в макете: «4 000–5 000 €». У рублей остаётся общая запись подборки. */
function foreignRange(salary: {
  readonly from?: number;
  readonly to?: number;
  readonly currency?: string;
}): string | undefined {
  const { from, to, currency } = salary;
  if (!currency || isRouble(currency)) return undefined;
  const amounts = [from, to].filter((value) => value !== undefined);
  const body = [...new Set(amounts)].map((value) => NUMBER.format(value)).join('–');
  const money = withUnit(body, currency);
  if (from === undefined) return t('до {money}', { money });
  return to === undefined ? t('от {money}', { money }) : money;
}

function rangeKey([from, to]: Range, currency: string): string {
  const range = `${shortAmount(from, currency)}–${shortAmount(to, currency)}`;
  return isRouble(currency) ? range : withUnit(range, currency);
}

interface ScaleInput {
  readonly currency: string;
  readonly market?: Range;
  readonly vacancy?: Range;
  readonly me?: number;
  readonly city?: string;
}

/** Общая ось от меньшего значения до большего: рынок, вилка вакансии и ожидания. */
export function scaleModel({
  currency,
  market,
  vacancy,
  me,
  city,
}: ScaleInput): ScaleModel | undefined {
  if (!market && !vacancy) return undefined;
  const values = [...(market ?? []), ...(vacancy ?? []), ...(me === undefined ? [] : [me])];
  const low = Math.min(...values);
  const span = Math.max(...values) - low;
  if (span <= 0) return undefined;
  const at = (value: number) => Math.round(((value - low) / span) * 100);
  const part = ([from, to]: Range) => ({
    left: at(from),
    width: Math.max(Math.round(((to - from) / span) * 100), 2),
  });
  return {
    ...(market
      ? {
          market: part(market),
          marketKey: city
            ? t('Рынок роли в {city}: {range}', { city, range: rangeKey(market, currency) })
            : t('Рынок роли: {range}', { range: rangeKey(market, currency) }),
        }
      : {}),
    ...(vacancy ? { vacancy: part(vacancy) } : {}),
    ...(me === undefined
      ? {}
      : {
          me: at(me),
          meKey: t('Ваши ожидания: от {amount}', { amount: shortAmount(me, currency) }),
        }),
    minLabel: shortAmount(low, currency),
    maxLabel: withUnit(shortAmount(low + span, currency), currency, low + span >= 10_000),
  };
}

/** Предложный падеж только для городов, где он известен; иначе город не называем. */
function cityInPhrase(city: string | null | undefined): string | undefined {
  if (!city) return undefined;
  return isRussianInterface() ? (cityIn(city) ?? undefined) : placeLabel(city);
}

function adviceOf(
  range: Range,
  me: number | undefined,
  currency: string,
  hasCeiling: boolean,
): string {
  const above = hasCeiling && me !== undefined && me > range[1];
  const amount = above ? range[1] : Math.max(range[0], me ?? range[0]);
  // Сумма в валюте уже кончается на «тыс.»: второй точки нет.
  const sum = isRouble(currency)
    ? formatSalaryAmount(amount, currency)
    : withUnit(NUMBER.format(amount), currency);
  const advice = above
    ? t('Ваши ожидания выше: здесь платят до {sum}.', { sum })
    : t('Можно просить от {sum}.', { sum });
  return advice.replace(/\.\.$/u, '.');
}

const PERIOD_WORDS = {
  month: t('в месяц'),
  year: t('в год'),
  hour: t('в час'),
  unknown: '',
} as const;

/** Подпись суммы: период не повторяется, если он уже стоит в крупной строке. */
function subLine(big: string, period: keyof typeof PERIOD_WORDS, gross: boolean | undefined) {
  const words = PERIOD_WORDS[period];
  const tax = gross === undefined ? '' : gross ? t('до вычета налога') : t('на руки');
  return [big.includes(words) ? '' : words, tax].filter(Boolean).join(' ');
}

/** Шкала и «сколько просить» — только в известной валюте: чужую сумме не приписываем. */
function compare(
  input: Pick<MoneyInput, 'item' | 'market' | 'rates' | 'expectation'>,
  period: keyof typeof PERIOD_WORDS,
): Pick<MoneyModel, 'scale' | 'advice'> {
  const { item, market, rates, expectation } = input;
  const salary = item.cluster.salary;
  const stated =
    salary && (salary.from !== undefined || salary.to !== undefined) ? salary : undefined;
  const monthly = stated ? monthlySalary(stated, rates) : undefined;
  const base = stated ? (monthly?.currency ?? stated.currency) : market?.currency;
  if (!base) return {};
  const vacancy: Range | undefined =
    monthly && (monthly.from ?? monthly.to) !== undefined
      ? [(monthly.from ?? monthly.to)!, (monthly.to ?? monthly.from)!]
      : undefined;
  // Пересчитанные в валюту суммы — до сотен: «2 391 €» выглядело бы точной цифрой.
  const into = (value: number, from: string) => {
    if (from === base) return value;
    const converted = convertAmount(value, from, base, rates);
    if (converted === undefined || isRouble(base)) return converted;
    return Math.round(converted / 100) * 100;
  };
  const low = market ? into(market.low, market.currency) : undefined;
  const high = market ? into(market.high, market.currency) : undefined;
  const marketRange: Range | undefined =
    low !== undefined && high !== undefined ? [low, high] : undefined;
  const me = expectation ? into(expectation.amount, expectation.currency) : undefined;
  const city = market?.inCity ? cityInPhrase(item.cluster.canonicalLocation) : undefined;
  const scale = scaleModel({ currency: base, market: marketRange, vacancy, me, city });
  const range = vacancy ?? marketRange;
  const ceiling = !stated || stated.to !== undefined;
  return {
    ...(scale ? { scale } : {}),
    ...(range && period !== 'hour' && period !== 'unknown'
      ? { advice: adviceOf(range, me, base, ceiling) }
      : {}),
  };
}

/** «≈ 370–460 тыс. ₽ по курсу ЦБ на 1 декабря». */
function convertedLine(money: string, ratesDate: string, yearly: boolean): string {
  const day = dayMonth(new Date(`${ratesDate}T00:00:00Z`), 'long', 'UTC');
  return yearly
    ? t('{money} в месяц по курсу ЦБ на {day}', { money, day })
    : t('{money} по курсу ЦБ на {day}', { money, day });
}

/** Деньги карточки: сумма вакансии (или оценка), пересчёт, шкала и сколько просить. */
export function moneyModel({
  item,
  market: estimate,
  rates,
  currency,
  expectation,
}: MoneyInput): MoneyModel | null {
  const salary = item.cluster.salary;
  const stated =
    salary && (salary.from !== undefined || salary.to !== undefined) ? salary : undefined;
  if (!stated && !estimate) return null;
  // B935: оценка рынка — в выбранной валюте; вилка самой вакансии остаётся в своей.
  const market = estimate ? convertMarketSalary(estimate, currency, rates) : estimate;
  const period = stated ? salaryPeriodOf(stated, rates) : 'month';
  const original = stated ? salaryMoneyView(stated, { currency: 'ORIG', rates }).text : undefined;
  const shown = stated ? salaryMoneyView(stated, { currency, rates }) : undefined;
  const converted =
    shown?.title && rates && shown.text !== original
      ? convertedLine(shown.text, rates.date, period === 'year')
      : undefined;
  const big = (stated && foreignRange(stated)) ?? original ?? formatMarketSalaryRange(market!);
  return {
    big,
    sub: stated ? subLine(big, period, stated.gross) : t('Оценка OpenQareer'),
    ...(converted ? { converted } : {}),
    // Рядом со своей вилкой рынок переводится в её валюту из исходной, не из показанной.
    ...compare({ item, market: stated ? estimate : market, rates, expectation }, period),
  };
}
