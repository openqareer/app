/**
 * B919: что на странице переезда зависит от языка: гражданства, страны назначения, пример
 * и запись сумм и дат. Русская страница остаётся такой, какой была.
 */
import type { RelocationAnswers } from '../../../shared/countryFit/relocationEstimate';
import { RELOCATION_EXAMPLE } from '../../../shared/countryFit/relocationEstimate';
import { interfaceLocale, t } from '../../../shared/i18n/t';
import { pageSiteCode } from '../../../shared/publicSiteChrome';
import type { SiteLanguageCode } from '../../../shared/siteLanguages';
import type { CountryCode } from '../../../shared/taxData/types';
import { COUNTRY_CODES } from './countryFitScenario';

export const isRussianPage = (): boolean => pageSiteCode() === 'ru';

const HOME: Readonly<Record<Exclude<SiteLanguageCode, 'ru'>, string>> = {
  en: 'GB',
  de: 'DE',
  es: 'ES',
  'pt-br': 'BR',
  fr: 'FR',
};

const RUSSIAN_CITIZENSHIPS: readonly string[] = ['RU', 'BY', 'KZ', 'UZ', 'AM', 'other'];
const HIDDEN_DESTINATIONS: readonly CountryCode[] = ['RU', 'BY'];

/** Гражданства вопросника; на языковой странице своя страна первая. */
export function citizenshipOptions(): readonly string[] {
  const code = pageSiteCode();
  if (code === 'ru') return RUSSIAN_CITIZENSHIPS;
  return [...new Set([HOME[code], ...Object.values(HOME), 'other'])];
}

/** Куда можно переехать: на языковых страницах без России, Беларуси и своей страны. */
export function destinationCountries(citizenship?: string): readonly CountryCode[] {
  if (isRussianPage()) return COUNTRY_CODES;
  return COUNTRY_CODES.filter(
    (code) => code !== citizenship && !HIDDEN_DESTINATIONS.includes(code),
  );
}

/** Пример до ответов: гражданство языка и три страны, кроме своей. */
export function relocationExample(): RelocationAnswers {
  const code = pageSiteCode();
  if (code === 'ru') return RELOCATION_EXAMPLE;
  const citizenship = HOME[code];
  const countries = citizenship === 'DE' ? ['GB', 'AE', 'GE'] : RELOCATION_EXAMPLE.countries;
  return { ...RELOCATION_EXAMPLE, citizenship, countries };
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
