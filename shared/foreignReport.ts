/**
 * B921: отчёты о рынке на других языках — снимок «открыто сейчас» по крупным городам. Города
 * читаются по адресам каталога; у en два рынка, они не складываются. У Бразилии нет ни зарплат
 * (вилок в реалах нет), ни топа ролей (профессия распознана у половины вакансий).
 */
import { FOREIGN_SALARY_CITIES } from './foreignSalary';
import { SALARY_COUNTRY_CITIES, type CountryPoolPay } from './salaryCountryCities';
import type { SiteLanguageCode } from './siteLanguages';

export const REPORT_ROOT_PATH = '/reports';

export type ReportLanguage = Extract<SiteLanguageCode, 'en' | 'de' | 'es' | 'fr' | 'pt-br'>;
export const REPORT_LANGUAGES: readonly ReportLanguage[] = ['en', 'de', 'es', 'fr', 'pt-br'];

export interface ReportMarket {
  readonly code: 'US' | 'GB' | 'DE' | 'ES' | 'FR' | 'BR';
  readonly language: ReportLanguage;
  /** Знак и валюта зарплат; без них раздела зарплат нет. */
  readonly pay?: { readonly sign: '$' | '£' | '€'; readonly currency: 'USD' | 'GBP' | 'EUR' };
  readonly roles: boolean;
}

export const REPORT_MARKETS: readonly ReportMarket[] = [
  { code: 'US', language: 'en', pay: { sign: '$', currency: 'USD' }, roles: true },
  { code: 'GB', language: 'en', pay: { sign: '£', currency: 'GBP' }, roles: true },
  { code: 'DE', language: 'de', pay: { sign: '€', currency: 'EUR' }, roles: true },
  { code: 'ES', language: 'es', pay: { sign: '€', currency: 'EUR' }, roles: true },
  { code: 'FR', language: 'fr', pay: { sign: '€', currency: 'EUR' }, roles: true },
  { code: 'BR', language: 'pt-br', roles: false },
];

const BRAZIL_CITIES = [
  'sao-paulo',
  'rio-de-janeiro',
  'belo-horizonte',
  'brasilia',
  'curitiba',
  'porto-alegre',
  'campinas',
  'fortaleza',
  'recife',
  'salvador',
  'florianopolis',
] as const;

export function reportCitySlugs(code: ReportMarket['code']): readonly string[] {
  if (code === 'BR') return BRAZIL_CITIES;
  return FOREIGN_SALARY_CITIES[code] ?? Object.keys(SALARY_COUNTRY_CITIES[code] ?? {});
}

export interface CountryReport {
  readonly readAt: string;
  /** Открытые вакансии городов без повторов Oracle. */
  readonly openings: number;
  readonly remote: number;
  readonly companies: number;
  readonly cities: readonly { readonly slug: string; readonly count: number }[];
  readonly roles: readonly { readonly label: string; readonly count: number }[];
  readonly pay?: CountryPoolPay;
}
