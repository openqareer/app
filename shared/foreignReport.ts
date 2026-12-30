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
  /** `false` — разбивки по городам нет: главный город рынка честно не собирается. */
  readonly cityBreakdown?: false;
}

export const REPORT_MARKETS: readonly ReportMarket[] = [
  { code: 'US', language: 'en', pay: { sign: '$', currency: 'USD' }, roles: true },
  { code: 'GB', language: 'en', pay: { sign: '£', currency: 'GBP' }, roles: true },
  { code: 'DE', language: 'de', pay: { sign: '€', currency: 'EUR' }, roles: true },
  { code: 'ES', language: 'es', pay: { sign: '€', currency: 'EUR' }, roles: true },
  { code: 'FR', language: 'fr', pay: { sign: '€', currency: 'EUR' }, roles: true },
  { code: 'BR', language: 'pt-br', roles: false, cityBreakdown: false },
];

/**
 * Как ещё город записан в адресах каталога (замер прода 30.12). Только однозначные написания:
 * тёзки вроде «new-london» или «berlin-ct» сюда не входят.
 */
const CITY_ALIASES: Readonly<Record<string, readonly string[]>> = {
  'new-york': [
    'new-york-ny',
    'new-york-new-york',
    'ny-new-york',
    'nyc-metro',
    'new-york-city-metropolitan-area',
  ],
  'san-francisco': ['san-francisco-ca', 'san-francisco-hq'],
  seattle: ['seattle-wa', 'greater-seattle-area'],
  austin: ['austin-tx', 'us-tx-austin', 'texas-austin', 'tx-austin'],
  boston: ['boston-ma', 'ma-boston', 'greater-boston'],
  chicago: ['chicago-il', 'il-chicago', 'greater-chicago-area'],
  'los-angeles': ['los-angeles-ca', 'los-angeles-metropolitan-area', 'downtown-los-angeles'],
  london: [
    'greater-london',
    'london-area',
    'city-of-london',
    'central-london',
    'west-london',
    'east-london',
    'south-west-london',
    'south-east-london',
    'north-west-london',
  ],
  manchester: ['greater-manchester'],
  birmingham: ['west-midlands-birmingham'],
  berlin: [
    'berlin-metropolitan-area',
    'de-berlin',
    'berlin-mitte',
    'berlin-kreuzberg',
    'berlin-lichtenberg',
    'berlin-friedrichshain',
    'berlin-spandau',
  ],
  munich: ['munchen', 'greater-munich-metropolitan-area'],
  hamburg: ['hamburg-nord', 'hamburg-area', 'hamburg-bramfeld'],
  frankfurt: ['frankfurt-am-main'],
  cologne: ['koln', 'cologne-germany'],
  stuttgart: ['stuttgart-area'],
  madrid: ['greater-madrid-metropolitan-area'],
  barcelona: ['greater-barcelona-metropolitan-area'],
  paris: ['paris-area'],
  toulouse: ['toulouse-area'],
  marseille: ['marseille-area'],
  'sao-paulo': [
    'bra-spo-sao-paulo',
    'br-sp-sao-paulo',
    'brazil-sao-paulo',
    'latam-brazil-sao-paulo',
  ],
  'rio-de-janeiro': ['greater-rio-de-janeiro', 'br-rj-rio-de-janeiro', 'bra-rdj-rio-de-janeiro'],
  'belo-horizonte': ['br-mg-belo-horizonte', 'bra-mg-belo-horizonte'],
};

/** Дюссельдорф, Бразилиа и Флорианополис в каталоге собраны не полностью: в отчёт не входят. */
const BRAZIL_CITIES = [
  'sao-paulo',
  'rio-de-janeiro',
  'belo-horizonte',
  'curitiba',
  'porto-alegre',
  'campinas',
  'fortaleza',
  'recife',
  'salvador',
] as const;
const INCOMPLETE_CITIES: readonly string[] = ['dusseldorf'];

export function reportCitySlugs(code: ReportMarket['code']): readonly string[] {
  if (code === 'BR') return BRAZIL_CITIES;
  const slugs = FOREIGN_SALARY_CITIES[code] ?? Object.keys(SALARY_COUNTRY_CITIES[code] ?? {});
  return slugs.filter((slug) => !INCOMPLETE_CITIES.includes(slug));
}

/** Все адреса каталога одного города; у вакансии адрес один, дважды она не посчитается. */
export function reportCityAddresses(slug: string): readonly string[] {
  return [slug, ...(CITY_ALIASES[slug] ?? [])];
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
