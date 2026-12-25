import { t } from '../../../../../shared/i18n/t';
import { dayMonth, isRussianInterface } from '../../../../../shared/i18n/dates';
import {
  formatMarketSalaryRange,
  convertMarketSalary,
  formatSalaryAmount,
} from '../../../../../shared/marketSalaryEstimate';
import {
  convertAmount,
  sameCurrency,
  type CurrencyRates,
} from '../../../../../shared/currencyRates';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { formatStatedCompensation } from '../../../vacancies/vacancyCompensation';
import { moneyView, type MoneyCurrency } from '../format';
import type { Expectation } from './moneyScale';
import { fallbackCurrency } from '../../account/fallbackCurrency';

const TARGETS: readonly MoneyCurrency[] = ['RUB', 'USD', 'EUR', 'AED', 'ORIG'];

/** B593: валюта, в которой показываем суммы: выбор в «Приложении», затем валюта условий, иначе по языку интерфейса. */
export function targetMoneyCurrency(
  preferred: string | null,
  conditions: string | undefined,
): MoneyCurrency {
  const code = (preferred ?? conditions)?.toUpperCase();
  return TARGETS.find((value) => value === code) ?? fallbackCurrency();
}

export interface MoneyLines {
  /** Крупная сумма. */
  readonly big: string;
  readonly small: string;
  /** «в вакансии 5–6,5 тыс. $, курс ЦБ на 10.11» — только у пересчитанных денег. */
  readonly converted?: string;
  /** Текст ⓘ: рынок по роли и ожидания кандидата, без площадок и дат (решение владельца 30.11). */
  readonly tip: string;
}

function ratesDate(rates: CurrencyRates): string {
  if (!isRussianInterface()) return dayMonth(new Date(`${rates.date}T00:00:00Z`), 'short', 'UTC');
  const [, month, day] = rates.date.split('-');
  return `${day}.${month}`;
}

const NO_MARKET = t('Рынка по этой роли нет: мало вакансий с зарплатой.');

/** Точка в конце фразы; сумма в валюте уже кончается на «тыс.». */
const sentence = (text: string): string => (text.endsWith('.') ? text : `${text}.`);

type MarketView = NonNullable<MatchedVacancyItem['explanation']['marketSalary']>;

/** «380–520 тыс. ₽, 96 вакансий»: число — только если сервер его знает (B800). */
function marketText(market: MarketView, tail: (count: number) => string): string {
  const range = formatMarketSalaryRange(market).replace(/^≈ /u, '');
  const count = market.vacancyCount ?? 0;
  return count > 0 ? `${range}, ${tail(count)}` : range;
}

const withSalary = (count: number): string =>
  t(
    '{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} с зарплатой',
    { count },
  );
const vacanciesOnly = (count: number): string =>
  t('{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}', {
    count,
  });

/** B935: оценка рынка — в выбранной валюте, как строка списка. */
export function withDisplayMarket(
  item: MatchedVacancyItem,
  currency: string | undefined,
  rates: CurrencyRates | undefined,
): MatchedVacancyItem {
  const market = item.explanation.marketSalary;
  if (!market) return item;
  const marketSalary = convertMarketSalary(market, currency, rates);
  return marketSalary === market
    ? item
    : { ...item, explanation: { ...item.explanation, marketSalary } };
}

/** B935: ожидания в подписи — в той же валюте, что и рынок. */
export function shownExpectation(
  expectation: Expectation | undefined,
  currency: string | undefined,
  rates: CurrencyRates | undefined,
): Expectation | undefined {
  if (!expectation || !currency || currency === 'ORIG') return expectation;
  if (sameCurrency(expectation.currency, currency)) return expectation;
  const amount = convertAmount(expectation.amount, expectation.currency, currency, rates);
  return amount === undefined ? expectation : { amount: Math.round(amount / 100) * 100, currency };
}

/** «Рынок по роли 380–520 тыс. ₽, 96 вакансий с зарплатой. Ваши ожидания — 500 тыс. ₽.» */
export function moneyTip(item: MatchedVacancyItem, expectation?: Expectation): string {
  const market = item.explanation.marketSalary;
  if (!market) return NO_MARKET;
  const range = marketText(market, withSalary);
  const mine = expectation
    ? t('Ваши ожидания — {value}', {
        value: sentence(formatSalaryAmount(expectation.amount, expectation.currency)),
      })
    : '';
  return `${sentence(t('Рынок по роли {range}', { range }))}${mine ? ` ${mine}` : ''}`;
}

function marketLines(item: MatchedVacancyItem, expectation?: Expectation): MoneyLines | null {
  const market = item.explanation.marketSalary;
  if (!market) return null;
  return {
    big: formatMarketSalaryRange(market),
    small: t('Оценка OpenQareer'),
    tip: moneyTip(item, expectation),
  };
}

/** Деньги карточки: сумма вакансии (при необходимости пересчитанная) или оценка рынка. */
export function moneyLines(
  item: MatchedVacancyItem,
  rates: CurrencyRates | undefined,
  currency: MoneyCurrency,
  expectation?: Expectation,
): MoneyLines | null {
  const shown = withDisplayMarket(item, currency, rates);
  const mine = shownExpectation(expectation, currency, rates);
  const salary = shown.cluster.salary;
  if (!salary || (salary.from === undefined && salary.to === undefined)) {
    return marketLines(shown, mine);
  }
  const view = moneyView(item, { currency, rates });
  const converted =
    view.title && rates
      ? t('в вакансии {money}, курс ЦБ на {day}', {
          money: formatStatedCompensation(salary, rates),
          day: ratesDate(rates),
        })
      : undefined;
  return {
    big: view.text,
    small: t('в вакансии'),
    ...(converted ? { converted } : {}),
    tip: moneyTip(shown, mine),
  };
}

/** aria-label шкалы: «Шкала: рынок 380–520 тыс. ₽, 96 вакансий; вилка вакансии и ваши ожидания 500 тыс. ₽ отмечены». */
export function scaleLabel(
  item: MatchedVacancyItem,
  parts: { readonly fork: boolean; readonly me: boolean },
  expectation?: Expectation,
): string {
  const market = item.explanation.marketSalary;
  const head = market
    ? t('рынок {range}', { range: marketText(market, vacanciesOnly) })
    : t('рынка по роли нет');
  const mine =
    parts.me && expectation
      ? formatSalaryAmount(expectation.amount, expectation.currency)
      : undefined;
  if (parts.fork && mine) {
    return t('Шкала: {head}; вилка вакансии и ваши ожидания {mine} отмечены', { head, mine });
  }
  if (parts.fork) return t('Шкала: {head}; вилка вакансии отмечена', { head });
  if (mine) return t('Шкала: {head}; ваши ожидания {mine} отмечены', { head, mine });
  return t('Шкала: {head}', { head });
}
