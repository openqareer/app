/**
 * B921: данные страниц зарплат на других языках. Все тексты — через t(), суммы, числа и даты —
 * по правилам языка. Вызывать внутри `withTranslator` языка страницы.
 */
import { interfaceLocale, t } from './i18n/t';
import {
  SALARY_CITY_LABELS,
  marketsOfLanguage,
  type CountryRole,
  type CountryRoleFigure,
  type ForeignSalaryMarket,
  type SalaryLanguage,
} from './foreignSalary';
import { MIN_COUNTRY_SALARY_SAMPLE } from './salaryMarketSnapshot';
import { localizedPath } from './siteLanguages';
import {
  MIN_COUNTRY_CITY_VACANCIES,
  MIN_COUNTRY_POOL_SAMPLE,
  type CountryCatalog,
} from './salaryCountryCities';
import type { PageLink, PoolPayView, SalaryFaq, SalaryPoolCountryView } from './salaryPublicPages';

export function money(amount: number, currency: string): string {
  return new Intl.NumberFormat(interfaceLocale(), {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function count(value: number): string {
  return new Intl.NumberFormat(interfaceLocale()).format(value);
}

export function longDate(iso: string): string {
  return new Intl.DateTimeFormat(interfaceLocale(), {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

const vacancyCount = (value: number): string =>
  t('{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}', {
    count: value,
  });

interface CountryNames {
  readonly name: () => string;
  readonly heading: (year: string) => string;
  readonly payHeading: () => string;
  readonly faqHeading: () => string;
  readonly average: () => string;
  readonly mostVacancies: () => string;
}

const COUNTRY_TEXTS: Readonly<Record<ForeignSalaryMarket['code'], CountryNames>> = {
  US: {
    name: () => t('США'),
    heading: (year) => t('Сколько зарабатывают в США по вакансиям в {year} году', { year }),
    payHeading: () => t('Зарплаты в США в вакансиях'),
    faqHeading: () => t('Частые вопросы о зарплате в США'),
    average: () => t('Какую зарплату предлагают вакансии в США?'),
    mostVacancies: () => t('Где больше всего вакансий в США?'),
  },
  GB: {
    name: () => t('Великобритания'),
    heading: (year) =>
      t('Сколько зарабатывают в Великобритании по вакансиям в {year} году', { year }),
    payHeading: () => t('Зарплаты в Великобритании в вакансиях'),
    faqHeading: () => t('Частые вопросы о зарплате в Великобритании'),
    average: () => t('Какую зарплату предлагают вакансии в Великобритании?'),
    mostVacancies: () => t('Где больше всего вакансий в Великобритании?'),
  },
  DE: {
    name: () => t('Германия'),
    heading: (year) => t('Сколько зарабатывают в Германии по вакансиям в {year} году', { year }),
    payHeading: () => t('Зарплаты в Германии в вакансиях'),
    faqHeading: () => t('Частые вопросы о зарплате в Германии'),
    average: () => t('Какую зарплату предлагают вакансии в Германии?'),
    mostVacancies: () => t('Где больше всего вакансий в Германии?'),
  },
  ES: {
    name: () => t('Испания'),
    heading: (year) => t('Сколько зарабатывают в Испании по вакансиям в {year} году', { year }),
    payHeading: () => t('Зарплаты в Испании в вакансиях'),
    faqHeading: () => t('Частые вопросы о зарплате в Испании'),
    average: () => t('Какую зарплату предлагают вакансии в Испании?'),
    mostVacancies: () => t('Где больше всего вакансий в Испании?'),
  },
  FR: {
    name: () => t('Франция'),
    heading: (year) => t('Сколько зарабатывают во Франции по вакансиям в {year} году', { year }),
    payHeading: () => t('Зарплаты во Франции в вакансиях'),
    faqHeading: () => t('Частые вопросы о зарплате во Франции'),
    average: () => t('Какую зарплату предлагают вакансии во Франции?'),
    mostVacancies: () => t('Где больше всего вакансий во Франции?'),
  },
};

export const countryName = (market: ForeignSalaryMarket): string =>
  COUNTRY_TEXTS[market.code].name();

/** Цифра страны ниже порога не показывается вовсе. */
function payOf(
  market: ForeignSalaryMarket,
  catalog: CountryCatalog | undefined,
  cityNames: string,
): PoolPayView | undefined {
  const pay = catalog?.localPay;
  if (!pay || pay.sampleSize < MIN_COUNTRY_POOL_SAMPLE) return undefined;
  const per = pay.period === 'year' ? t('в год') : t('в месяц');
  const median = money(pay.median, market.currency);
  const range = `${money(pay.low, market.currency)} – ${money(pay.high, market.currency)}`;
  const date = longDate(pay.readAt);
  const boards = pay.sources.join(', ');
  const source = boards
    ? t('открытый каталог вакансий OpenQareer, крупные города: {cities}; доски: {boards}', {
        cities: cityNames,
        boards,
      })
    : t('открытый каталог вакансий OpenQareer, крупные города: {cities}', { cities: cityNames });
  return {
    median,
    range,
    per,
    sampleSize: pay.sampleSize,
    date,
    source,
    answer: t(
      'Медиана вилок в вакансиях — {median} {per} до налогов, половина вакансий платит {range}. Выборка: {sample} с вилкой «от — до», {source}, {date}.',
      { median, per, range, sample: vacancyCount(pay.sampleSize), source, date },
    ),
  };
}

function shownCities(market: ForeignSalaryMarket, catalog: CountryCatalog | undefined) {
  return (catalog?.cities ?? [])
    .filter((city) => city.count >= MIN_COUNTRY_CITY_VACANCIES)
    .sort((a, b) => b.count - a.count)
    .map((city) => {
      const label = SALARY_CITY_LABELS[city.slug] ?? city.label;
      return {
        slug: city.slug,
        label,
        count: city.count,
        genitive: label,
        href: localizedPath(`/vacancies/${city.slug}`, market.language),
        countText: vacancyCount(city.count),
      };
    });
}

function nextLinks(market: ForeignSalaryMarket): readonly PageLink[] {
  const at = (path: string) => localizedPath(path, market.language);
  return [
    ...(market.language === 'en'
      ? [{ href: at('/salaries'), label: t('Все зарплаты по профессиям и странам') }]
      : []),
    {
      href: `${at('/tools/salary-calculator')}?country=${market.code}`,
      label: t('Посчитать зарплату на руки'),
    },
    { href: at('/tools/resume'), label: t('Составить резюме под вакансию') },
    { href: at('/tools/interview-questions'), label: t('Вопросы на собеседовании') },
  ];
}

function crumbsOf(market: ForeignSalaryMarket, current: string): readonly PageLink[] {
  return [
    { href: localizedPath('/', market.language), label: t('Главная') },
    ...(market.language === 'en'
      ? [{ href: localizedPath('/salaries', 'en'), label: t('Зарплаты') }]
      : []),
    { href: '', label: current },
  ];
}

export function foreignCountryView(
  market: ForeignSalaryMarket,
  catalog: CountryCatalog | undefined,
  now: Date = new Date(),
): SalaryPoolCountryView {
  const names = COUNTRY_TEXTS[market.code];
  const cities = shownCities(market, catalog);
  const cityNames = cities.map((city) => city.label).join(', ');
  const pay = payOf(market, catalog, cityNames);
  const answer =
    pay?.answer ??
    t('Вакансий с вилкой «от — до» пока меньше {minimum}, поэтому медиану не публикуем.', {
      minimum: MIN_COUNTRY_POOL_SAMPLE,
    });
  const top = cities
    .slice(0, 3)
    .map((city) => `${city.label}: ${city.countText}`)
    .join('; ');
  const faqs: SalaryFaq[] = pay
    ? [
        { question: names.average(), answer: pay.answer },
        ...(top ? [{ question: names.mostVacancies(), answer: `${top} (${pay.date}).` }] : []),
      ]
    : [];
  const year = String(now.getUTCFullYear());
  const name = names.name();
  return {
    slug: market.slug,
    name,
    inName: name,
    cities,
    ...(pay ? { pay } : {}),
    indexable: false,
    answer,
    faqs,
    texts: {
      eyebrow: t('Зарплаты по странам · по вакансиям'),
      heading: names.heading(year),
      short: t('Коротко:'),
      crumbs: crumbsOf(market, market.language === 'en' ? name : t('Зарплаты')),
      crumbsLabel: t('Хлебные крошки'),
      pay: pay
        ? {
            label: t('Вакансии'),
            heading: names.payHeading(),
            beforeMedian: `${t('Медиана вилок')}: `,
            afterMedian: ` ${pay.per} ${t('до налогов. Половина вакансий платит')} ${pay.range}.`,
            sample: t(
              'Источник: {source}. Выборка: {sample} с вилкой «от — до». Данные на {date}.',
              { source: pay.source, sample: vacancyCount(pay.sampleSize), date: pay.date },
            ),
          }
        : undefined,
      citiesHeading: t('Где искать: города с вакансиями'),
      catalogDate: catalog
        ? t('Открытый каталог OpenQareer, {date}.', { date: longDate(catalog.readAt) })
        : undefined,
      faqLabel: t('Вопросы'),
      faqHeading: names.faqHeading(),
      links: nextLinks(market),
    },
  };
}

export interface RoleFigureView {
  readonly grade: string;
  readonly lower: string;
  readonly upper: string;
  readonly range: string;
  readonly sample: string;
}

export interface ForeignRoleRow {
  readonly href: string;
  readonly label: string;
  readonly pay: string;
  readonly sample: string;
}

const gradeName = (grade: CountryRoleFigure['grade']): string =>
  ({
    all: t('Все уровни'),
    junior: 'Junior',
    middle: 'Mid-level',
    senior: 'Senior',
    lead: 'Lead',
    unknown: t('Уровень не указан'),
  })[grade];

const basisText = (basis: CountryRoleFigure['taxBasis']): string =>
  basis === 'gross'
    ? t('до налогов')
    : basis === 'net'
      ? t('на руки')
      : t('налоги в вакансиях не указаны');

const basisSentence = (basis: CountryRoleFigure['taxBasis']): string =>
  basis === 'gross'
    ? t('Это суммы до налогов.')
    : basis === 'net'
      ? t('Это суммы на руки.')
      : t('Налоги в вакансиях не указаны.');

function figureView(figure: CountryRoleFigure): RoleFigureView {
  return {
    grade: gradeName(figure.grade),
    lower: money(figure.lower.p50, 'USD'),
    upper: money(figure.upper.p50, 'USD'),
    range: `${money(figure.lower.p25, 'USD')} – ${money(figure.upper.p75, 'USD')}`,
    sample: count(figure.sampleSize),
  };
}

export interface ForeignRoleView {
  readonly role: string;
  readonly label: string;
  readonly heading: string;
  readonly eyebrow: string;
  readonly answer: string;
  readonly figures: readonly RoleFigureView[];
  readonly basis: string;
  readonly stamp: readonly string[];
  readonly faqs: readonly SalaryFaq[];
  readonly crumbs: readonly PageLink[];
  readonly links: readonly PageLink[];
}

export function foreignRoleView(role: CountryRole, hasInterviewPage: boolean): ForeignRoleView {
  const all = role.figures[0]!;
  const figures = role.figures.map(figureView);
  const lead = figures[0]!;
  const date = longDate(role.updatedAt);
  const year = role.updatedAt.slice(0, 4);
  const sample = vacancyCount(all.sampleSize);
  const basis = basisText(all.taxBasis);
  const answer = t(
    'Типичная вилка в вакансиях США по профессии {role}: от {lower} до {upper} в год. {taxes} Выборка: {sample} с вилкой, {date}.',
    {
      role: role.label,
      lower: lead.lower,
      upper: lead.upper,
      taxes: basisSentence(all.taxBasis),
      sample,
      date,
    },
  );
  return {
    role: role.role,
    label: role.label,
    heading: t('{role}: зарплата в США в {year} году', { role: role.label, year }),
    eyebrow: t('Зарплаты · обновлено {date}', { date }),
    answer,
    figures,
    basis,
    stamp: [
      t('Выборка: {sample} с вилкой за 90 дней', { sample }),
      t('Источник: вакансии открытого каталога OpenQareer, в которых названы США'),
      t('Суммы в долларах США за год'),
      t('Дата: {date}', { date }),
    ],
    faqs: [
      {
        question: t('Сколько платят по профессии {role} в США?', { role: role.label }),
        answer,
      },
      {
        question: t('Как считаются эти цифры?'),
        answer: t(
          'Берём вакансии с вилкой за год в долларах. Отдельно считаем медиану нижней и верхней границы. Уровень, где вакансий с вилкой меньше {minimum}, не показываем. Пересчёт каждый день.',
          { minimum: MIN_COUNTRY_SALARY_SAMPLE },
        ),
      },
    ],
    crumbs: [
      { href: localizedPath('/', 'en'), label: t('Главная') },
      { href: localizedPath('/salaries', 'en'), label: t('Зарплаты') },
      { href: '', label: role.label },
    ],
    links: [
      { href: localizedPath('/salaries/usa', 'en'), label: t('Зарплаты в США в вакансиях') },
      ...(hasInterviewPage
        ? [
            {
              href: localizedPath(`/tools/interview-questions/${role.role}`, 'en'),
              label: t('Вопросы на собеседовании по профессии'),
            },
          ]
        : []),
      { href: localizedPath('/tools/resume', 'en'), label: t('Составить резюме под вакансию') },
      {
        href: localizedPath('/tools/salary-calculator', 'en'),
        label: t('Посчитать зарплату на руки'),
      },
    ],
  };
}

export interface ForeignHubView {
  readonly heading: string;
  readonly intro: string;
  readonly countries: readonly ForeignRoleRow[];
  readonly roles: readonly ForeignRoleRow[];
  readonly crumbs: readonly PageLink[];
}

export function foreignHubView(
  language: SalaryLanguage,
  catalogOf: (code: string) => CountryCatalog | undefined,
  roles: readonly CountryRole[],
  shown: (market: ForeignSalaryMarket) => boolean = () => true,
): ForeignHubView {
  const countries = marketsOfLanguage(language)
    .filter(shown)
    .map((market) => {
      const view = foreignCountryView(market, catalogOf(market.code));
      return {
        href: localizedPath(`/salaries/${market.slug}`, language),
        label: view.name,
        pay: view.pay ? `${view.pay.median} ${view.pay.per}` : '',
        sample: view.pay ? vacancyCount(view.pay.sampleSize) : '',
      };
    });
  return {
    heading: t('Зарплаты по профессиям и странам'),
    intro: t('Вилки из открытых вакансий: у каждой цифры есть выборка, валюта и дата.'),
    countries,
    roles: roles.map((role) => {
      const all = figureView(role.figures[0]!);
      return {
        href: localizedPath(`/salaries/${role.role}`, language),
        label: role.label,
        pay: t('{lower} – {upper} в год', { lower: all.lower, upper: all.upper }),
        sample: vacancyCount(role.figures[0]!.sampleSize),
      };
    }),
    crumbs: [
      { href: localizedPath('/', language), label: t('Главная') },
      { href: '', label: t('Зарплаты') },
    ],
  };
}

/** Страница ожидания, пока цифры не посчитаны. */
export function foreignWaitingTexts(language: SalaryLanguage): {
  readonly title: string;
  readonly phrase: string;
  readonly crumbs: readonly PageLink[];
  readonly crumbsLabel: string;
} {
  return {
    title: t('Зарплаты'),
    crumbs: [
      { href: localizedPath('/', language), label: t('Главная') },
      { href: '', label: t('Зарплаты') },
    ],
    crumbsLabel: t('Хлебные крошки'),
    phrase: t('Цифры обновляются, загляните через пару минут.'),
  };
}
