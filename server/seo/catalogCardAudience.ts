/**
 * B976: кому карточка полезна и какой она страны. Чистые функции для отбора набора поисковикам.
 */
import { northAmericanCountryOf } from '../../shared/postalPlace';
import { applicantCountries } from '../vacancies/applicantLocations';
import { chipMatches } from '../vacancies/catalogChips';
import { marketSalaryCountry } from '../vacancies/marketSalary/marketSalaryCountry';

export const CARD_TIER = {
  russian: 0,
  openRemote: 1,
  relocation: 2,
  remoteElsewhere: 3,
  remoteNorthAmerica: 4,
  other: 5,
} as const;

export const UNKNOWN_COUNTRY = 'unknown';

/** Буквы, которых в русском нет: украинские, белорусские, сербские, македонские, казахские. */
const NOT_RUSSIAN_LETTERS = /[іїєґўјљњђћџѓќѕәғқңөұүһ]/iu;
/** «ъ» перед согласной — болгарское; в русском за ним идут только е, ё, ю, я. */
const BULGARIAN_HARD_SIGN = /ъ(?![еёюя])/iu;
const CYRILLIC_WORD = /[а-яё]{2}/iu;

export function isRussianText(text: string): boolean {
  return (
    CYRILLIC_WORD.test(text) && !NOT_RUSSIAN_LETTERS.test(text) && !BULGARIAN_HARD_SIGN.test(text)
  );
}

const COUNTRY_CACHE_LIMIT = 20_000;
const countries = new Map<string, string>();

export function cardCountry(location: string | null | undefined): string {
  if (!location) return UNKNOWN_COUNTRY;
  const known = countries.get(location);
  if (known) return known;
  const found = marketSalaryCountry(location) ?? UNKNOWN_COUNTRY;
  if (countries.size >= COUNTRY_CACHE_LIMIT) countries.clear();
  countries.set(location, found);
  return found;
}

const WORLDWIDE = /worldwide|anywhere|\bglobal\b|europe|\bemea\b|\beimea\b|весь мир/iu;
const NEARBY = new Set('RU BY KZ UZ KG AM GE AZ TJ MD RS AE TR CY'.split(' '));
/** Длиннее — это перечень штатов или весь мир кодами, а не приглашение из соседней страны. */
const NAMED_COUNTRIES_MAX = 20;

function isOpenRemote(location: string | null, title: string): boolean {
  if (WORLDWIDE.test(location ?? '')) return true;
  // «Scottsdale, AZ»: код штата `applicantCountries` читает как страну.
  if ((location ?? '').split(/[;|,()/]+/u).some((part) => northAmericanCountryOf(part.trim())))
    return false;
  const named = applicantCountries(location ?? undefined, title);
  return named.length < NAMED_COUNTRIES_MAX && named.some((code) => NEARBY.has(code));
}

export interface CardTierFields {
  readonly title: string;
  readonly summary: string;
  readonly location: string | null;
  readonly isRemote: boolean;
}

export function cardTier({ title, summary, location, isRemote }: CardTierFields): number {
  if (isRussianText(`${title} ${summary}`)) return CARD_TIER.russian;
  const relocation = chipMatches('relocation', { title, summary, isRemote, publishedMs: 0 }, 0);
  if (!isRemote && !relocation) return CARD_TIER.other;
  const country = cardCountry(location);
  const northAmerica = country === 'US' || country === 'CA';
  if (isRemote && !northAmerica && isOpenRemote(location, title)) return CARD_TIER.openRemote;
  if (relocation && !northAmerica) return CARD_TIER.relocation;
  if (!isRemote) return CARD_TIER.other;
  return northAmerica ? CARD_TIER.remoteNorthAmerica : CARD_TIER.remoteElsewhere;
}
