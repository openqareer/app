import type { RegionSignals } from '../../../shared/userRegionScale';
import { bundledCities } from '../../vacancies/vacancyCountry/bundledCities';
import { createCities, type Cities } from '../../vacancies/vacancyCountry/cityCountry';

/**
 * B861: признаки из запроса и профиля. Сырые значения живут только в памяти этого вызова;
 * в базу уходят ключи сработавших признаков (см. userRegionStore).
 *
 * Страна по IP: локальной базы стран на сервере нет, внешние сервисы запрещены, поэтому
 * по умолчанию резолвер отдаёт null и признак отсутствует. Источник — таблица диапазонов из
 * открытых файлов распределения адресов региональных регистраторов (delegated-*-extended);
 * резолвер подключается через `ipCountryOf` без изменения шкалы.
 */
export type IpCountryResolver = (ip: string) => string | null;

export const noIpCountry: IpCountryResolver = () => null;

export interface RequestEvidence {
  readonly acceptLanguage?: string | null;
  readonly ip?: string | null;
  readonly email?: string | null;
  readonly ipCountryOf?: IpCountryResolver;
}

export function emailDomainOf(email: string | null | undefined): string | null {
  const at = email?.lastIndexOf('@') ?? -1;
  if (!email || at < 1) return null;
  const domain = email.slice(at + 1).trim().toLowerCase();
  return /^[\p{L}\p{N}.-]+\.[\p{L}\p{N}-]{2,}$/u.test(domain) ? domain : null;
}

function firstLanguageTag(header: string | null | undefined): string | null {
  const first = header?.split(',')[0]?.split(';')[0]?.trim();
  return first && /^[A-Za-z]{2,3}([-_][A-Za-z0-9]{2,8})*$/u.test(first) ? first : null;
}

export function signalsFromRequest(evidence: RequestEvidence): RegionSignals {
  const tag = firstLanguageTag(evidence.acceptLanguage);
  const resolver = evidence.ipCountryOf ?? noIpCountry;
  let ipCountry: string | null = null;
  try {
    ipCountry = evidence.ip ? resolver(evidence.ip) : null;
  } catch {
    ipCountry = null;
  }
  return {
    language: tag ? tag.split(/[-_]/u)[0]!.toLowerCase() : null,
    locale: tag && /[-_]/u.test(tag) ? tag.replace('_', '-') : null,
    ipCountry,
    emailDomain: emailDomainOf(evidence.email),
  };
}

const COUNTRY_WORDS: ReadonlyMap<string, string> = new Map([
  ['russia', 'RU'], ['россия', 'RU'], ['рф', 'RU'], ['russian federation', 'RU'],
  ['germany', 'DE'], ['германия', 'DE'], ['france', 'FR'], ['франция', 'FR'],
  ['spain', 'ES'], ['испания', 'ES'], ['italy', 'IT'], ['италия', 'IT'], ['netherlands', 'NL'],
  ['нидерланды', 'NL'], ['poland', 'PL'], ['польша', 'PL'], ['united kingdom', 'GB'], ['uk', 'GB'],
  ['великобритания', 'GB'], ['portugal', 'PT'], ['португалия', 'PT'], ['cyprus', 'CY'], ['кипр', 'CY'],
  ['united states', 'US'], ['usa', 'US'], ['сша', 'US'], ['serbia', 'RS'], ['сербия', 'RS'],
  ['turkey', 'TR'], ['турция', 'TR'], ['georgia', 'GE'], ['грузия', 'GE'], ['armenia', 'AM'],
  ['армения', 'AM'], ['kazakhstan', 'KZ'], ['казахстан', 'KZ'], ['belarus', 'BY'], ['беларусь', 'BY'],
  ['uae', 'AE'], ['оаэ', 'AE'], ['israel', 'IL'], ['израиль', 'IL'],
]);

let cities: Cities | null = null;

/** Страна по строке местоположения из резюме («Берлин, Германия»); не нашли — null. */
export function profileCountryOf(location: string | null | undefined): string | null {
  const text = location?.trim();
  if (!text) return null;
  const parts = text.split(/[,;/|]/u).map((part) => part.trim()).filter(Boolean);
  for (const part of [...parts].reverse()) {
    const word = COUNTRY_WORDS.get(part.toLowerCase());
    if (word) return word;
  }
  cities ??= createCities(bundledCities());
  for (const part of parts) {
    const code = cities.country(part);
    if (code) return code.toUpperCase();
  }
  return cities.inText(text)?.toUpperCase() ?? null;
}
