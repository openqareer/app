/**
 * B921: данные страницы отчёта на языке. Все тексты — через t(), суммы, числа и даты — по
 * правилам языка. Вызывать внутри `withTranslator` языка страницы. Рынки не складываются.
 */
import {
  REPORT_ROOT_PATH,
  reportCitySlugs,
  type CountryReport,
  type ReportLanguage,
  type ReportMarket,
} from './foreignReport';
import { SALARY_CITY_LABELS, SALARY_LANGUAGES } from './foreignSalary';
import { count, longDate, money, vacancyCount } from './foreignSalaryViews';
import { interfaceLocale, t } from './i18n/t';
import { MIN_COUNTRY_POOL_SAMPLE } from './salaryCountryCities';
import type { PageLink } from './salaryPublicPages';
import { localizedPath } from './siteLanguages';

export interface ReportBar {
  readonly label: string;
  readonly count: number;
  readonly value: string;
}

export interface ReportMarketView {
  readonly code: ReportMarket['code'];
  readonly name: string;
  readonly openings: string;
  readonly openingsNote: string;
  readonly companies: string;
  readonly remote: { readonly value: string; readonly note: string };
  readonly pay?: {
    readonly median: string;
    readonly text: string;
    readonly note: string;
  };
  readonly cities: readonly ReportBar[];
  readonly roles: readonly ReportBar[];
  readonly note: string;
  readonly links: readonly PageLink[];
}

export interface ForeignReportView {
  readonly heading: string;
  readonly lead: string;
  readonly updated: string;
  readonly crumbs: readonly PageLink[];
  readonly markets: readonly ReportMarketView[];
}

const COUNTRY_NAMES: Readonly<Record<ReportMarket['code'], () => string>> = {
  US: () => t('США'),
  GB: () => t('Великобритания'),
  DE: () => t('Германия'),
  ES: () => t('Испания'),
  FR: () => t('Франция'),
  BR: () => t('Бразилия'),
};

const HEADINGS: Readonly<Record<ReportLanguage, (year: string) => string>> = {
  en: (year) => t('Рынок труда в США и Великобритании в {year} году', { year }),
  de: (year) => t('Рынок труда в Германии в {year} году', { year }),
  es: (year) => t('Рынок труда в Испании в {year} году', { year }),
  fr: (year) => t('Рынок труда во Франции в {year} году', { year }),
  'pt-br': (year) => t('Рынок труда в Бразилии в {year} году', { year }),
};

const cityLabel = (slug: string): string => SALARY_CITY_LABELS[slug] ?? slug;

function percent(part: number, whole: number): string {
  return new Intl.NumberFormat(interfaceLocale(), {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(whole > 0 ? part / whole : 0);
}

function payOf(market: ReportMarket, report: CountryReport): ReportMarketView['pay'] {
  const pay = report.pay;
  if (!market.pay || !pay || pay.sampleSize < MIN_COUNTRY_POOL_SAMPLE) return undefined;
  const per = pay.period === 'year' ? t('в год') : t('в месяц');
  const currency = market.pay.currency;
  return {
    median: money(pay.median, currency),
    text: t('Медиана вилок {per} до налогов. Половина вилок лежит между {low} и {high}.', {
      per,
      low: money(pay.low, currency),
      high: money(pay.high, currency),
    }),
    note: t(
      'Источник: открытый каталог OpenQareer. Выборка: {sample} с вилкой «от — до», {date}.',
      { sample: vacancyCount(pay.sampleSize), date: longDate(report.readAt) },
    ),
  };
}

function linksOf(market: ReportMarket): readonly PageLink[] {
  const at = (path: string) => localizedPath(path, market.language);
  const salaried = SALARY_LANGUAGES.find((language) => language === market.language);
  return [
    ...(salaried ? [{ href: at('/salaries'), label: t('Зарплаты в вакансиях') }] : []),
    ...(market.pay
      ? [
          {
            href: `${at('/tools/salary-calculator')}?country=${market.code}`,
            label: t('Посчитать зарплату на руки'),
          },
        ]
      : []),
    { href: at('/tools/resume'), label: t('Составить резюме под вакансию') },
    { href: at('/tools/interview-questions'), label: t('Вопросы на собеседовании') },
  ];
}

function marketView(market: ReportMarket, report: CountryReport): ReportMarketView {
  const date = longDate(report.readAt);
  const source = t('Источник: открытый каталог OpenQareer. Выборка: {sample}, {date}.', {
    sample: vacancyCount(report.openings),
    date,
  });
  const bar = (label: string, value: number): ReportBar => ({
    label,
    count: value,
    value: `${count(value)} (${percent(value, report.openings)})`,
  });
  return {
    code: market.code,
    name: COUNTRY_NAMES[market.code](),
    openings: count(report.openings),
    openingsNote: t('открыто в крупных городах на {date}', { date }),
    companies: t(
      '{count, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}',
      { count: report.companies },
    ),
    remote: { value: percent(report.remote, report.openings), note: source },
    pay: payOf(market, report),
    cities:
      market.cityBreakdown === false
        ? []
        : report.cities.map((city) => bar(cityLabel(city.slug), city.count)),
    // Доля одной роли от всех вакансий — доли процента: показываем только число.
    roles: report.roles.map((role) => ({
      label: role.label,
      count: role.count,
      value: count(role.count),
    })),
    note: t('{source} Города: {cities}.', {
      source,
      cities: reportCitySlugs(market.code).map(cityLabel).join(', '),
    }),
    links: linksOf(market),
  };
}

export function foreignReportView(
  language: ReportLanguage,
  markets: readonly { readonly market: ReportMarket; readonly report: CountryReport }[],
): ForeignReportView {
  const readAt = markets.map((row) => row.report.readAt).sort()[0]!;
  return {
    heading: HEADINGS[language](readAt.slice(0, 4)),
    lead: markets.some((row) => row.market.roles)
      ? t('Вакансии, открытые сейчас в крупных городах: сколько их, где они и на какие роли.')
      : t('Вакансии, открытые сейчас в крупных городах: сколько их и сколько из них удалённых.'),
    updated: t('Обновлено {date}', { date: longDate(readAt) }),
    crumbs: reportCrumbs(language),
    markets: markets.map((row) => marketView(row.market, row.report)),
  };
}

export function reportCrumbs(language: ReportLanguage): readonly PageLink[] {
  return [
    { href: localizedPath('/', language), label: t('Главная') },
    { href: '', label: t('Отчёты о рынке') },
  ];
}

/** Пока снимка нет: заголовок и одна фраза. */
export function reportWaitingTexts(language: ReportLanguage) {
  return {
    title: t('Отчёты о рынке'),
    phrase: t('Цифры обновляются, загляните через пару минут.'),
    crumbs: reportCrumbs(language),
    path: REPORT_ROOT_PATH,
  };
}
