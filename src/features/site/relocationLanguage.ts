/**
 * B919: всё, что на странице переезда зависит от языка, — в одной таблице. Новый язык
 * добавляется строкой здесь; компоненты читают только `relocationLocale()`.
 * Пути переезда зависят не от языка, а от гражданства читателя: `relocationPaths.ts`.
 */
import type { RelocationAnswers } from '../../../shared/countryFit/relocationEstimate';
import { RELOCATION_EXAMPLE } from '../../../shared/countryFit/relocationEstimate';
import { interfaceLocale, t } from '../../../shared/i18n/t';
import { pageSiteCode } from '../../../shared/publicSiteChrome';
import type { SiteLanguageCode } from '../../../shared/siteLanguages';
import type { CountryCode } from '../../../shared/taxData/types';
import { COUNTRY_CODES } from './countryFitScenario';

type NextLink = readonly [href: string, text: string];

export interface RelocationLocale {
  /** Гражданство читателя, пока он не ответил сам. */
  readonly citizenship: string;
  /** Валюта по умолчанию и в примере. */
  readonly currency: string;
  readonly exampleNet: number;
  /** Три страны примера, без своей. */
  readonly exampleCountries: readonly string[];
  /** Гражданства вопросника; `undefined` — своё первым, затем страны других языков. */
  readonly citizenships?: readonly string[];
  readonly hiddenDestinations: readonly CountryCode[];
  readonly offersOwnCountry: boolean;
  /** Пересчитывать ли чужую валюту по курсу. */
  readonly converts: boolean;
  /** Строчная буква в сводке ответов; в немецком она ломает существительные. */
  readonly lowercaseInSummary: boolean;
  readonly opening: () => string;
  readonly nextLinks: () => readonly NextLink[];
}

const calculatorLink = (): NextLink => [
  '/tools/salary-calculator',
  t('Калькулятор зарплаты на руки по странам'),
];

const RUSSIAN: RelocationLocale = {
  citizenship: RELOCATION_EXAMPLE.citizenship,
  currency: RELOCATION_EXAMPLE.netCurrency,
  exampleNet: RELOCATION_EXAMPLE.netMonthly,
  exampleCountries: RELOCATION_EXAMPLE.countries,
  citizenships: ['RU', 'BY', 'KZ', 'UZ', 'AM', 'other'],
  hiddenDestinations: [],
  offersOwnCountry: true,
  converts: false,
  lowercaseInSummary: true,
  opening: () => t('Работа за границей для россиян и не только.'),
  // «Вакансии с релокацией» returns with a live /vacancies/relocation (410 for now).
  nextLinks: () => [
    ['/vacancies/relocation', t('Вакансии с релокацией в открытом каталоге')],
    calculatorLink(),
    ['/salaries/germany', t('Зарплаты в Германии на руки')],
    ['/tools/resume', t('Резюме для работодателя за рубежом')],
    ['/tools/interview-questions', t('Вопросы на собеседовании')],
    ['/faq#abroad', t('Все вопросы о переезде')],
  ],
};

function foreign(
  citizenship: string,
  currency: string,
  exampleNet: number,
  exampleCountries: readonly string[],
): RelocationLocale {
  return {
    citizenship,
    currency,
    exampleNet,
    exampleCountries,
    hiddenDestinations: ['RU', 'BY'],
    offersOwnCountry: false,
    converts: true,
    lowercaseInSummary: false,
    opening: () =>
      t({ id: 'relocation.lead.abroad', message: 'Работа за границей под ваш профиль.' }),
    nextLinks: () => [
      calculatorLink(),
      ['/faq', t('Вопросы и ответы')],
      ['/tariffs', t('Тарифы и что в них входит')],
    ],
  };
}

const LOCALES: Readonly<Record<SiteLanguageCode, RelocationLocale>> = {
  ru: RUSSIAN,
  en: foreign('GB', 'USD', 5_000, ['DE', 'AE', 'GE']),
  de: foreign('DE', 'EUR', 5_000, ['GB', 'AE', 'GE']),
  es: foreign('ES', 'EUR', 5_000, ['DE', 'AE', 'GE']),
  'pt-br': foreign('BR', 'BRL', 20_000, ['DE', 'AE', 'GE']),
  fr: foreign('FR', 'EUR', 5_000, ['DE', 'AE', 'GE']),
};

export const relocationLocale = (): RelocationLocale => LOCALES[pageSiteCode()];

/** Гражданства вопросника; на языковой странице своя страна первая. */
export function citizenshipOptions(): readonly string[] {
  const { citizenship, citizenships } = relocationLocale();
  if (citizenships) return citizenships;
  const others = Object.values(LOCALES)
    .filter((locale) => !locale.citizenships)
    .map((locale) => locale.citizenship);
  return [...new Set([citizenship, ...others, 'other'])];
}

/** Куда можно переехать: на языковых страницах без России, Беларуси и своей страны. */
export function destinationCountries(citizenship?: string): readonly CountryCode[] {
  const { hiddenDestinations, offersOwnCountry } = relocationLocale();
  return COUNTRY_CODES.filter(
    (code) => (offersOwnCountry || code !== citizenship) && !hiddenDestinations.includes(code),
  );
}

/** Пример до ответов: гражданство, валюта и страны языка. */
export function relocationExample(): RelocationAnswers {
  const { citizenship, currency, exampleNet, exampleCountries } = relocationLocale();
  return {
    ...RELOCATION_EXAMPLE,
    citizenship,
    netCurrency: currency,
    netMonthly: exampleNet,
    countries: exampleCountries,
  };
}

const CITIZENSHIP_LABELS: Readonly<Record<string, () => string>> = {
  RU: () => t('Россия'),
  BY: () => t('Беларусь'),
  KZ: () => t('Казахстан'),
  UZ: () => t('Узбекистан'),
  AM: () => t('Армения'),
  GB: () => t('Великобритания'),
  DE: () => t('Германия'),
  ES: () => t('Испания'),
  BR: () => t('Бразилия'),
  FR: () => t('Франция'),
  other: () => t('Другое'),
};

export function citizenshipLabel(code: string): string {
  return CITIZENSHIP_LABELS[code]?.() ?? code;
}

export function formatMoney(amount: number, currency: string): string {
  return new Intl.NumberFormat(interfaceLocale(), {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat(interfaceLocale(), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
