import { t } from '../../../../../shared/i18n/t';
import { convertAmount, type CurrencyRates } from '../../../../../shared/currencyRates';
import { formatMarketSalaryRange } from '../../../../../shared/marketSalaryEstimate';
import { monthlySalary } from '../../../../../shared/monthlyRubSalary';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { moneyTip, shownExpectation, withDisplayMarket } from '../card/moneyLines';
import { moneyScale, type Expectation } from '../card/moneyScale';
import { moneyView, type MoneyOptions } from '../format';

/** Сумма строки «Деньги»: из вакансии, иначе оценка рынка числом. */
export function detailMoneyText(item: MatchedVacancyItem, options: MoneyOptions): string {
  const { text } = moneyView(item, options);
  if (text !== t('не указана')) return text;
  const market = withDisplayMarket(item, options.currency, options.rates).explanation.marketSalary;
  if (market?.low === undefined || market.high === undefined) return t('не указаны');
  return formatMarketSalaryRange({
    low: market.low,
    high: market.high,
    currency: market.currency,
  });
}

/** «Откуда это число» у денег сводки — та же подсказка, что у карточки (v04/v06b2, 30.11). */
export function detailMoneyNote(
  item: MatchedVacancyItem,
  expectation?: Expectation,
  options?: MoneyOptions,
): string {
  const shown = withDisplayMarket(item, options?.currency, options?.rates);
  return moneyTip(shown, shownExpectation(expectation, options?.currency, options?.rates));
}

/** «ожидания внутри вилки»; нет ожиданий или сравнить не с чем — `undefined`. */
export function expectationCaption(
  item: MatchedVacancyItem,
  rates: CurrencyRates | undefined,
  expectation: Expectation | undefined,
): string | undefined {
  const salary = monthlySalary(item.cluster.salary, rates);
  const scale = moneyScale(item.explanation.marketSalary, salary, rates, expectation);
  if (!scale?.verdict) return undefined;
  return scale.verdictAgainst === 'fork'
    ? t(
        '{verdict, select, below {ожидания ниже вилки} inside {ожидания внутри вилки} other {ожидания выше вилки}}',
        { verdict: scale.verdict },
      )
    : t(
        '{verdict, select, below {ожидания ниже оценки} inside {ожидания внутри оценки} other {ожидания выше оценки}}',
        { verdict: scale.verdict },
      );
}

/** Место ожиданий на оси полосы, %; валюта без курса — `undefined`. */
export function expectationMark(
  axis: { readonly top: number; readonly currency: string },
  rates: CurrencyRates | undefined,
  expectation: Expectation | undefined,
): number | undefined {
  if (!expectation) return undefined;
  const amount = convertAmount(expectation.amount, expectation.currency, axis.currency, rates);
  return amount === undefined ? undefined : Math.min((amount / axis.top) * 100, 100);
}
