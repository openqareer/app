/**
 * B921: рынки страниц зарплат на других языках. Рынок открыт там, где для него есть цифры
 * (замер 25.12 кодом страницы: GB 348, DE 137, ES 55, FR 195 вилок при пороге 30).
 */
import type { SalaryMarketGrade, SalaryMarketGroup } from './salaryMarketSnapshot';
import type { SiteLanguageCode } from './siteLanguages';

export type SalaryMarketSlug = 'usa' | 'united-kingdom' | 'germany' | 'spain' | 'france';
export type SalaryLanguage = Extract<SiteLanguageCode, 'en' | 'de' | 'es' | 'fr'>;

export interface ForeignSalaryMarket {
  readonly slug: SalaryMarketSlug;
  readonly code: 'US' | 'GB' | 'DE' | 'ES' | 'FR';
  readonly language: SalaryLanguage;
  readonly currency: 'USD' | 'GBP' | 'EUR';
  /** Знак в подписях вакансий: суммы берутся только в местной валюте. */
  readonly sign: '$' | '£' | '€';
}

export const FOREIGN_SALARY_MARKETS: readonly ForeignSalaryMarket[] = [
  { slug: 'usa', code: 'US', language: 'en', currency: 'USD', sign: '$' },
  { slug: 'united-kingdom', code: 'GB', language: 'en', currency: 'GBP', sign: '£' },
  { slug: 'germany', code: 'DE', language: 'de', currency: 'EUR', sign: '€' },
  { slug: 'spain', code: 'ES', language: 'es', currency: 'EUR', sign: '€' },
  { slug: 'france', code: 'FR', language: 'fr', currency: 'EUR', sign: '€' },
];

/** Языки с разделом зарплат; у pt-BR вилок в реалах нет, раздела нет. */
export const SALARY_LANGUAGES: readonly SalaryLanguage[] = ['en', 'de', 'es', 'fr'];

/**
 * Города стран, которых нет в `SALARY_COUNTRY_CITIES`. Отдельный список, чтобы русские страницы,
 * переезд и кабинет, читающие тот, не изменились.
 */
export const FOREIGN_SALARY_CITIES: Readonly<Record<string, readonly string[]>> = {
  GB: [
    'london',
    'manchester',
    'birmingham',
    'bristol',
    'leeds',
    'edinburgh',
    'glasgow',
    'cambridge',
  ],
  ES: ['madrid', 'barcelona', 'valencia', 'seville', 'malaga', 'bilbao'],
  FR: ['paris', 'lyon', 'toulouse', 'nantes', 'lille', 'marseille', 'bordeaux'],
};

/** Названия городов на языке их страны, по адресу каталога. */
export const SALARY_CITY_LABELS: Readonly<Record<string, string>> = {
  'new-york': 'New York',
  'san-francisco': 'San Francisco',
  seattle: 'Seattle',
  austin: 'Austin',
  boston: 'Boston',
  chicago: 'Chicago',
  'los-angeles': 'Los Angeles',
  london: 'London',
  manchester: 'Manchester',
  birmingham: 'Birmingham',
  bristol: 'Bristol',
  leeds: 'Leeds',
  edinburgh: 'Edinburgh',
  glasgow: 'Glasgow',
  cambridge: 'Cambridge',
  berlin: 'Berlin',
  munich: 'München',
  hamburg: 'Hamburg',
  frankfurt: 'Frankfurt',
  cologne: 'Köln',
  stuttgart: 'Stuttgart',
  dusseldorf: 'Düsseldorf',
  madrid: 'Madrid',
  barcelona: 'Barcelona',
  valencia: 'Valencia',
  seville: 'Sevilla',
  malaga: 'Málaga',
  bilbao: 'Bilbao',
  paris: 'Paris',
  lyon: 'Lyon',
  toulouse: 'Toulouse',
  nantes: 'Nantes',
  lille: 'Lille',
  marseille: 'Marseille',
  bordeaux: 'Bordeaux',
  'sao-paulo': 'São Paulo',
  'rio-de-janeiro': 'Rio de Janeiro',
  'belo-horizonte': 'Belo Horizonte',
  brasilia: 'Brasília',
  curitiba: 'Curitiba',
  'porto-alegre': 'Porto Alegre',
  campinas: 'Campinas',
  fortaleza: 'Fortaleza',
  recife: 'Recife',
  salvador: 'Salvador',
  florianopolis: 'Florianópolis',
};

export function foreignMarket(slug: string): ForeignSalaryMarket | undefined {
  return FOREIGN_SALARY_MARKETS.find((market) => market.slug === slug);
}

export function marketsOfLanguage(code: SalaryLanguage): readonly ForeignSalaryMarket[] {
  return FOREIGN_SALARY_MARKETS.filter((market) => market.language === code);
}

export interface CountryRoleFigure {
  readonly grade: SalaryMarketGrade | 'all';
  readonly sampleSize: number;
  readonly taxBasis: SalaryMarketGroup['taxBasis'];
  readonly lower: SalaryMarketGroup['lower'];
  readonly upper: SalaryMarketGroup['upper'];
}

export interface CountryRole {
  readonly role: string;
  /** Английское название из словаря ролей. */
  readonly label: string;
  readonly updatedAt: string;
  /** Первая строка — все уровни, дальше подтверждённые уровни. */
  readonly figures: readonly CountryRoleFigure[];
}
