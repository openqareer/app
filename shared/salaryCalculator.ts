/**
 * B569: the public take-home calculator (`/tools/salary-calculator`). Every
 * figure comes from `calculateSalaryPayroll`; the page owns only the choice
 * of countries, defaults, month-by-month Russian withholding and formatting.
 */
import { interfaceLanguage, interfaceLocale, t } from './i18n/t';
import { calculateSalaryPayroll } from './taxCalculators';
import { getPayrollTaxData, payrollSources } from './taxData';
import type { CountryCode, TaxDataSource } from './taxData/types';

export type CalcCountry = CountryCode;
export type CalcMode = 'gross' | 'net';

export interface CalcCountryInfo {
  readonly code: CalcCountry;
  readonly label: string;
  readonly currency: string;
  readonly symbol: string;
  readonly defaultGross: number;
  readonly primary: boolean;
  readonly note: string;
}

export const CALC_COUNTRIES: readonly CalcCountryInfo[] = [
  {
    code: 'RU',
    get label() {
      return t('Россия');
    },
    currency: 'RUB',
    symbol: '₽',
    defaultGross: 300000,
    primary: true,
    get note() {
      return t('Налоговый резидент РФ, без вычетов.');
    },
  },
  {
    code: 'DE',
    get label() {
      return t('Германия');
    },
    currency: 'EUR',
    symbol: '€',
    defaultGross: 5000,
    primary: true,
    get note() {
      return t(
        'I налоговый класс, без церковного налога, медстраховка со средней надбавкой 2,9 %, без детей.',
      );
    },
  },
  {
    code: 'CY',
    get label() {
      return t('Кипр');
    },
    currency: 'EUR',
    symbol: '€',
    defaultGross: 4000,
    primary: true,
    get note() {
      return t('Соцстрахование вычтено из базы, GeSY не вычитается, без индивидуальных вычетов.');
    },
  },
  {
    code: 'RS',
    get label() {
      return t('Сербия');
    },
    currency: 'RSD',
    symbol: 'RSD',
    defaultGross: 300000,
    primary: true,
    get note() {
      return t('Штатный работник, без годового налога на высокий доход.');
    },
  },
  {
    code: 'AE',
    get label() {
      return t('ОАЭ');
    },
    currency: 'AED',
    symbol: 'AED',
    defaultGross: 25000,
    primary: true,
    get note() {
      return t('Иностранный работник: подоходного налога и обязательных взносов нет.');
    },
  },
  {
    code: 'GE',
    get label() {
      return t('Грузия');
    },
    currency: 'GEL',
    symbol: '₾',
    defaultGross: 5000,
    primary: true,
    get note() {
      return t('Без накопительной пенсии.');
    },
  },
  {
    code: 'GB',
    get label() {
      return t('Великобритания');
    },
    currency: 'GBP',
    symbol: '£',
    defaultGross: 4500,
    primary: false,
    get note() {
      return t('Англия, Уэльс и Северная Ирландия (2026–27), National Insurance категории A.');
    },
  },
  {
    code: 'AM',
    get label() {
      return t('Армения');
    },
    currency: 'AMD',
    symbol: '֏',
    defaultGross: 600000,
    primary: false,
    get note() {
      return t('ВНЖ по работе: подоходный налог, накопительная пенсия и военный взнос.');
    },
  },
  {
    code: 'KZ',
    get label() {
      return t('Казахстан');
    },
    currency: 'KZT',
    symbol: '₸',
    defaultGross: 750000,
    primary: false,
    get note() {
      return t('Налоговый резидент: ОПВ, ОСМС и базовый вычет 30 МРП в месяц.');
    },
  },
  {
    code: 'TR',
    get label() {
      return t('Турция');
    },
    currency: 'TRY',
    symbol: '₺',
    defaultGross: 85000,
    primary: false,
    get note() {
      return t('Наёмный работник: SGK, страхование от безработицы и гербовый сбор.');
    },
  },
  {
    code: 'UZ',
    get label() {
      return t('Узбекистан');
    },
    currency: 'UZS',
    // На языковой странице — код валюты, как в `formatCalcMoney`.
    get symbol() {
      return interfaceLanguage() === 'ru' ? 'сум' : 'UZS';
    },
    defaultGross: 12000000,
    primary: false,
    get note() {
      return t('Налоговый резидент: ставка 12 %, пенсионный взнос включён в налог.');
    },
  },
  {
    code: 'BY',
    get label() {
      return t('Беларусь');
    },
    currency: 'BYN',
    symbol: 'Br',
    defaultGross: 4500,
    primary: false,
    get note() {
      return t('Без вычетов на детей, ФСЗН 1 % в пределах лимита по Белстату.');
    },
  },
  {
    code: 'ME',
    get label() {
      return t('Черногория');
    },
    currency: 'EUR',
    symbol: '€',
    defaultGross: 2500,
    primary: false,
    get note() {
      return t('Подгорица, надбавка к налогу 15 %, предел пенсионного взноса за 2025 г.');
    },
  },
];

/** B919: страны, которых на русской странице нет: они появляются на переведённых. */
export const EXTRA_CALC_COUNTRIES: readonly CalcCountryInfo[] = [
  {
    code: 'US',
    get label() {
      return t('США');
    },
    currency: 'USD',
    symbol: '$',
    defaultGross: 8000,
    primary: false,
    get note() {
      return t(
        'Только федеральный налог и FICA, налог штата не учтён. Одинокий работник, стандартный вычет.',
      );
    },
  },
  {
    code: 'ES',
    get label() {
      return t('Испания');
    },
    currency: 'EUR',
    symbol: '€',
    defaultGross: 3000,
    primary: false,
    get note() {
      return t(
        'Постоянный договор, без детей, 12 выплат в год; региональная часть налога взята по одной условной шкале.',
      );
    },
  },
  {
    code: 'BR',
    get label() {
      return t('Бразилия');
    },
    currency: 'BRL',
    symbol: 'R$',
    defaultGross: 8000,
    primary: false,
    get note() {
      return t('Трудовой договор (CLT), без иждивенцев и тринадцатой зарплаты.');
    },
  },
  {
    code: 'FR',
    get label() {
      return t('Франция');
    },
    currency: 'EUR',
    symbol: '€',
    defaultGross: 3500,
    primary: false,
    get note() {
      return t(
        'Без статуса cadre и дополнительной медстраховки, один налоговый пай. Налог на высокие доходы (CEHR) не учтён.',
      );
    },
  },
];

const NBSP = '\u00a0';
export const CALC_PATH = '/tools/salary-calculator';

/** На языковой странице первой идёт своя страна; Россия и Беларусь — только в полном списке. */
const ABROAD_PRIMARY: readonly CalcCountry[] = ['DE', 'GB', 'CY', 'AE', 'ME', 'RS'];
const ABROAD_PRIMARY_COUNT = 6;

/** Страны в полосе выбора: на русской странице прежние, на других начиная со своей. */
export function primaryCountries(home: CalcCountry): readonly CalcCountryInfo[] {
  if (home === 'RU') return CALC_COUNTRIES.filter((country) => country.primary);
  return [...new Set([home, ...ABROAD_PRIMARY])]
    .slice(0, ABROAD_PRIMARY_COUNT)
    .map((code) => calcCountry(code)!);
}

/** Полный список в порядке страницы: сначала те, что в полосе. */
export function calcCountries(home: CalcCountry): readonly CalcCountryInfo[] {
  if (home === 'RU') return CALC_COUNTRIES;
  const first = primaryCountries(home);
  const all = [...CALC_COUNTRIES, ...EXTRA_CALC_COUNTRIES];
  return [...first, ...all.filter((country) => !first.includes(country))];
}
export const RU_HIGH_RATE_FROM = 2_400_000;
function monthNames(): readonly string[] {
  return [
    t('Январь'),
    t('Февраль'),
    t('Март'),
    t('Апрель'),
    t('Май'),
    t('Июнь'),
    t('Июль'),
    t('Август'),
    t('Сентябрь'),
    t('Октябрь'),
    t('Ноябрь'),
    t('Декабрь'),
  ];
}

export function calcCountry(code: string): CalcCountryInfo | undefined {
  return (
    CALC_COUNTRIES.find((country) => country.code === code) ??
    EXTRA_CALC_COUNTRIES.find((country) => country.code === code)
  );
}

/** Русская запись — «300 000 ₽»; на других языках денежная запись языка страницы. */
export function formatCalcMoney(
  amount: number,
  country: Pick<CalcCountryInfo, 'currency' | 'symbol'>,
): string {
  const locale = interfaceLocale();
  if (locale === 'ru-RU') {
    return `${Math.round(amount).toLocaleString('ru-RU')}${NBSP}${country.symbol}`;
  }
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: country.currency,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

/** Ставка в процентах: по-русски «13 %», как на странице всегда было. */
export function formatCalcPercent(percent: number, russianSpace: string = NBSP): string {
  const locale = interfaceLocale();
  if (locale === 'ru-RU') return `${percent}${russianSpace}%`;
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(
    percent / 100,
  );
}

function payroll(code: CalcCountry, annualGross: number) {
  return calculateSalaryPayroll(code, annualGross, {
    germanyChildless: true,
    georgiaPensionParticipant: false,
    uaeNational: false,
  });
}

/** Monthly gross that leaves `net` a month after tax, found by bisection. */
export function grossFromNet(code: CalcCountry, net: number): number {
  if (net <= 0) return 0;
  let low = net;
  let high = net * 3;
  while (payroll(code, high * 12).netMonthlyIncome < net && high < 1e10) high *= 2;
  for (let step = 0; step < 50; step += 1) {
    const mid = (low + high) / 2;
    if (payroll(code, mid * 12).netMonthlyIncome < net) low = mid;
    else high = mid;
  }
  return Math.round(high);
}

export interface MonthRow {
  readonly month: string;
  readonly cumulative: number;
  readonly rate: number;
  readonly tax: number;
  readonly net: number;
  readonly raised: boolean;
}

export interface CalcResult {
  readonly country: CalcCountryInfo;
  readonly gross: number;
  readonly netMonthly: number;
  readonly incomeTax: number;
  readonly contributions: number;
  readonly annualTax: number;
  readonly taxRatePct: number;
  readonly netYear: number;
  /** Russia only: the month the withholding rate first exceeded 13 %. */
  readonly raisedFrom: string | undefined;
  readonly months: readonly MonthRow[];
  readonly assumptions: readonly string[];
  readonly sources: readonly TaxDataSource[];
}

function russianMonths(gross: number): readonly MonthRow[] {
  const taxTo = (cumulative: number) =>
    cumulative <= 0 ? 0 : payroll('RU', cumulative).incomeTax.amount;
  return monthNames().map((month, index) => {
    const cumulative = gross * (index + 1);
    const tax = taxTo(cumulative) - taxTo(cumulative - gross);
    const edge = taxTo(cumulative) - taxTo(cumulative - 1);
    const rate = Math.round(edge * 100);
    return { month, cumulative, rate, tax, net: gross - tax, raised: rate > 13 };
  });
}

export function calculateSalary(code: CalcCountry, amount: number, mode: CalcMode): CalcResult {
  const country = calcCountry(code) ?? CALC_COUNTRIES[0];
  const gross = mode === 'gross' ? amount : grossFromNet(country.code, amount);
  const result = payroll(country.code, gross * 12);
  const months = country.code === 'RU' ? russianMonths(gross) : [];
  const annualTax = gross * 12 - result.netAnnualIncome;
  const taxRatePct = gross > 0 ? Math.round((annualTax / (gross * 12)) * 1000) / 10 : 0;
  return {
    country,
    gross,
    netMonthly: result.netMonthlyIncome,
    incomeTax: result.incomeTax.amount + result.solidaritySurcharge,
    contributions: result.employeeContributions.total,
    annualTax,
    taxRatePct,
    netYear: result.netAnnualIncome,
    raisedFrom: months.find((row) => row.raised)?.month,
    months,
    assumptions: result.assumptions,
    sources: payrollSources(getPayrollTaxData(country.code)),
  };
}

export function calculateMonthlyBudget(
  netMonthly: number,
  expenses: readonly number[],
): { readonly totalExpenses: number; readonly remainder: number } {
  const totalExpenses = expenses.reduce((sum, v) => sum + (Number.isFinite(v) && v > 0 ? v : 0), 0);
  return { totalExpenses, remainder: Math.round(netMonthly - totalExpenses) };
}

export const CALC_QUICK_AMOUNTS: readonly number[] = [100000, 150000, 250000, 300000];

export interface CalcQuery {
  readonly country: CalcCountry;
  readonly mode: CalcMode;
  readonly amount: number;
}

/** `countries` — те, что есть на странице: чужой код из адреса не открывается. */
export function parseCalcQuery(
  search: string,
  countries: readonly CalcCountryInfo[] = CALC_COUNTRIES,
): Partial<CalcQuery> {
  const params = new URLSearchParams(search);
  const country = countries.find((item) => item.code === params.get('country'))?.code;
  const mode = params.get('mode');
  const amount = Number.parseInt(params.get('amount') ?? '', 10);
  return {
    ...(country ? { country } : {}),
    ...(mode === 'net' || mode === 'gross' ? { mode } : {}),
    ...(amount > 0 && amount < 1e9 ? { amount } : {}),
  };
}

export function calcQueryString(query: CalcQuery): string {
  return `?country=${query.country}&amount=${query.amount}&mode=${query.mode}`;
}

/**
 * The catalog link for the result. The open catalog has no salary or country
 * filter yet (its entries carry only a salary label), so the link promises none.
 */
export function calcCatalogHref(): string {
  return '/vacancies';
}
