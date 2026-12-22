import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { isRussianInterface } from '../../../../shared/i18n/dates';
import { contributionName } from './relocationTaxNames';
import { placeLabel } from '../../i18n/placeLabel';
import type { CountryFitEvaluation, MobilityScenarioId } from '../../../../shared/countryFit/types';
import { russianCityName } from '../../../../shared/salaryCountryCities';
import { calculateAnnualPayroll } from '../../../../shared/taxCalculators';

const MONTHS = 12;

export const vacanciesLabel = (count: number): string =>
  t('{total} {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}', {
    // По-русски число здесь без пробела между разрядами, как в принятом экране.
    total: isRussianInterface()
      ? String(count)
      : new Intl.NumberFormat(interfaceLocale()).format(count),
    count,
  });

const countries = (count: number): string =>
  t('{count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}', { count });
const cities = (count: number): string =>
  t(
    '{count, plural, one {# город России} few {# города России} many {# городов России} other {# города России}}',
    { count },
  );
const placesCount = (count: number): string =>
  t('{count, plural, one {# место} few {# места} many {# мест} other {# места}}', { count });

/** Заголовок C06: страны, города России или оба вместе. */
export function placesTitle(countryCount: number, cityCount = 0): string {
  if (cityCount === 0)
    return t('{countries}, куда можно уехать', { countries: countries(countryCount) });
  if (countryCount === 0) return t('{cities}, куда можно уехать', { cities: cities(cityCount) });
  return t('{places}, куда можно уехать: {countries} и {cities}', {
    places: placesCount(countryCount + cityCount),
    countries: countries(countryCount),
    cities: cities(cityCount),
  });
}

const thousands = (amount: number): number => Math.round(amount / 1000);

/** Вилка города России в тысячах рублей. */
export const cityRange = (low: number, high: number): string =>
  t('Вилка в городе: {low}–{high} тыс. ₽', { low: thousands(low), high: thousands(high) });

export const cityName = (slug: string): string => russianCityName(slug, slug);

/** Название города для показа: на языке кабинета; `cityName` остаётся русским ключом данных. */
export const cityLabel = (slug: string): string => placeLabel(cityName(slug));

const MODE: Readonly<Record<MobilityScenarioId, string>> = {
  domestic_market: t('работа по найму на месте'),
  employer_sponsorship: t('релокация от работодателя'),
  job_seeker_visa: t('виза для поиска работы'),
  digital_nomad: t('удалённая работа из страны'),
  simple_mobility: t('въезд без визы'),
};

const FALLBACK: MobilityScenarioId = 'employer_sponsorship';

export interface WorkRight {
  readonly tag: 'ok' | 'part' | 'miss';
  readonly text: string;
  /** Путь работы в стране для подписи строки; `null` — путь не проверен. */
  readonly mode: string | null;
  /** Путь для расчёта трат; без проверенного пути — переезд с работодателем. */
  readonly scenarioId: MobilityScenarioId;
}

/** «Право работать» по правилам страны и анкете кандидата. */
export function workRight(fit: CountryFitEvaluation): WorkRight {
  const open = fit.scenarios.find((scenario) => scenario.status === 'available');
  const conditional = fit.scenarios.find((scenario) => scenario.status === 'barriers');
  if (open) {
    const mode = MODE[open.id];
    return {
      tag: 'ok',
      text: t('Право работать: есть · {mode}', { mode }),
      mode,
      scenarioId: open.id,
    };
  }
  if (fit.status === 'legally_unavailable')
    return { tag: 'miss', text: t('Права работать нет'), mode: null, scenarioId: FALLBACK };
  if (conditional) {
    const mode = MODE[conditional.id];
    return {
      tag: 'part',
      text: t('Право работать: с условиями · {mode}', { mode }),
      mode,
      scenarioId: conditional.id,
    };
  }
  return {
    tag: 'part',
    text: t('Право работать: неизвестно · виза не проверена'),
    mode: null,
    scenarioId: FALLBACK,
  };
}

/** Город России: работа по найму на месте, визы нет. */
export const cityRight = (): WorkRight => ({
  tag: 'ok',
  text: t('Право работать: есть · без визы'),
  mode: t('без визы'),
  scenarioId: 'domestic_market',
});

export interface TaxLine {
  readonly label: string;
  readonly amount: number;
  readonly minus: boolean;
}

export interface PlaceTaxes {
  readonly currency: string;
  readonly lines: readonly TaxLine[];
  readonly net: number;
}

/** Месяц до налогов → налог, взносы и «на руки» по шкале страны. */
export function placeTaxes(countryCode: string, grossMonthly: number): PlaceTaxes | null {
  try {
    const payroll = calculateAnnualPayroll(countryCode, grossMonthly * MONTHS);
    const month = (value: number) => Math.round(value / MONTHS);
    const tax = payroll.incomeTax.amount + payroll.solidaritySurcharge;
    return {
      currency: payroll.currency,
      lines: [
        { label: t('Доход до налогов'), amount: grossMonthly, minus: false },
        { label: t('Налог на доход'), amount: month(tax), minus: true },
        ...payroll.employeeContributions.items.map((item) => ({
          label: contributionName(item.name),
          amount: month(item.amount),
          minus: true,
        })),
      ],
      net: Math.round(payroll.netMonthlyIncome),
    };
  } catch {
    return null;
  }
}

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat(interfaceLocale(), {
    style: 'currency',
    currency,
    ...(isRussianInterface() ? {} : { currencyDisplay: 'narrowSymbol' }),
    maximumFractionDigits: 0,
  }).format(amount);
}
