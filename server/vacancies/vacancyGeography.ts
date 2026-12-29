import type { ClusterPlace } from '../domain/unifiedVacancy';
import { locationInputs } from './clusterLocationInputs';
import type { CandidateRegion } from '../../src/features/workspace/candidateRegions';
import type { OrderableMatch } from '../../shared/vacancyMatchOrder';
import { compareMatchedVacancies } from '../../shared/vacancyMatchOrder';
import { northAmericanCountryOf } from '../../shared/postalPlace';
import { parseRemoteScope, remoteScopeAllows } from '../../shared/remoteScope';
import { placeCountry } from '../domain/placeCountry';
import { placeCountryEnabled } from '../domain/placeCountrySwitch';
import {
  ISO_REGION,
  normalisePlace,
  regionOfCountryName,
  regionOfPlaceText,
} from '../domain/placeRegionText';

/**
 * География вакансии по её локации и стране (PRB-040).
 *
 * Подбор для кампании «MENA» открывался записями из США и Никарагуа: регион
 * кампании нигде не читался. Вакансия не несёт кода региона — только строку
 * места и иногда страну, поэтому регион выводится из словаря стран и городов
 * тех же семи рынков, по которым платформа собирает вакансии
 * (`jobspyFan.ts`, `candidateRegions.ts`). Неизвестное место — `undefined`,
 * а не «вне географии»: молчание словаря не должно прятать вакансию.
 */

type PlaceRegion = CandidateRegion;

/** «Город, XX» или «Город, XX 12345» в конце строки. */
const STATE_TAIL = /,\s*([A-Z]{2})(?:\s+[\dA-Z][\dA-Z -]*)?\s*$/u;

/**
 * Страны вне семи рынков платформы: регион у них не выводится, но удалёнка
 * оттуда — «другая страна», а не «страна не указана» (27.10, Нигерия).
 */
const COUNTRIES_OUTSIDE_MARKETS: ReadonlySet<string> = new Set([
  'nigeria', 'kenya', 'south africa', 'ghana', 'ethiopia', 'uganda', 'tanzania', 'rwanda',
  'senegal', 'cameroon', "cote d'ivoire", "côte d'ivoire", 'ivory coast', 'zambia', 'zimbabwe',
  'botswana', 'namibia', 'mauritius', 'angola', 'mozambique', 'madagascar', 'malawi', 'benin',
  'togo', 'mali', 'sudan',
]);

function namesCountryOutsideMarkets(location: string | undefined): boolean {
  return (location ?? '')
    .split(/[,·|/;]/u)
    .some((part) => COUNTRIES_OUTSIDE_MARKETS.has(normalisePlace(part)));
}

export interface VacancyPlace {
  readonly location?: string;
  readonly country?: string;
}

export function regionOfVacancy(place: VacancyPlace): PlaceRegion | undefined {
  if (place.country && !northAmericanCountryOf(place.country)) {
    const byCountry = regionOfCountryName(place.country);
    if (byCountry) return byCountry;
  }
  const location = place.location?.trim();
  if (!location) return undefined;
  // B991: «Berlin, DE» — не Делавэр. Код штата читается вместе с городом.
  const stateCode = STATE_TAIL.exec(location)?.[1];
  if (placeCountryEnabled() && stateCode && northAmericanCountryOf(stateCode)) {
    const code = placeCountry(location);
    if (code) return ISO_REGION[code];
    // Неясное место не отменяет страну, которую источник прислал отдельным полем. Код, равный
    // коду штата, скорее списан со строки (B546), кроме «DE»: это Германия.
    const stated = regionOfCountryName(place.country ?? '');
    if (stated && (stateCode === 'DE' || place.country !== stateCode)) return stated;
    // Незнакомый город с «DE» чаще немецкий, чем из Делавэра: регион не называем.
    if (stateCode === 'DE') return undefined;
  }
  return regionOfPlaceText(location);
}

export interface GeographyMatch extends OrderableMatch {
  readonly cluster: OrderableMatch['cluster'] & {
    readonly canonicalLocation?: string;
    readonly isRemote?: boolean;
    readonly remoteScope?: string;
    readonly companyFeatures?: { readonly country?: string };
  };
  readonly explanation: OrderableMatch['explanation'] & {
    readonly outsideGeography?: boolean;
    readonly remoteCountry?: RemoteCountryFit;
  };
}

/** Удалёнка, которая не подтверждает рынок кандидата: страна не названа или другая. */
export type RemoteCountryFit = 'unknown' | 'other';

/**
 * CPO 26.10: «Remote» без страны или «Remote, United States» для кандидата
 * «Удалённо из РФ» — не совпадение. Запись не скрывается, а подписывается.
 */
export function remoteCountryFit(
  cluster: {
    readonly canonicalLocation?: string;
    readonly isRemote?: boolean;
    readonly remoteScope?: string;
    readonly companyFeatures?: { readonly country?: string };
  },
  regions: readonly CandidateRegion[],
): RemoteCountryFit | undefined {
  if (regions.length === 0 || !cluster.isRemote) return undefined;
  // 03.11: область из места и текста; «из любой страны» — совпадение, не «страна не указана».
  const scope = parseRemoteScope(cluster.remoteScope);
  if (scope) return remoteScopeAllows(scope, regions) ? undefined : 'other';
  const region = regionOfVacancy({
    location: cluster.canonicalLocation,
    country: cluster.companyFeatures?.country,
  });
  if (!region) return namesCountryOutsideMarkets(cluster.canonicalLocation) ? 'other' : 'unknown';
  return new Set<PlaceRegion>(regions).has(region as PlaceRegion) ? undefined : 'other';
}

/**
 * Одна вакансия вне выбранных рынков: удалёнка и неизвестное место — не «вне».
 * Общее правило подборки и вкладки «Сохранённые» (B550).
 */
export function isOutsideGeography(
  cluster: {
    readonly canonicalLocation?: string;
    readonly isRemote?: boolean;
    readonly companyFeatures?: { readonly country?: string };
    readonly places?: readonly ClusterPlace[];
  },
  regions: readonly CandidateRegion[],
): boolean {
  if (regions.length === 0 || cluster.isRemote) return false;
  const wanted = new Set<PlaceRegion>(regions);
  // B879: вне рынков — только когда вне все города вакансии.
  return locationInputs(cluster).every((input) => {
    const region = regionOfVacancy(input);
    return Boolean(region) && !wanted.has(region as PlaceRegion);
  });
}

/**
 * Помечает записи вне выбранных или профильных рынков. При одинаковом
 * соответствии роли и требованиям такие офисы стоят после удалённых, местных
 * и неизвестных мест. Удалёнка
 * и место, которого словарь не знает, «вне географии» не считаются.
 */
export function markGeography<T extends GeographyMatch>(
  matched: readonly T[],
  regions: readonly CandidateRegion[],
): T[] {
  if (regions.length === 0) return [...matched];
  const marked = matched.map((item) => {
    if (isOutsideGeography(item.cluster, regions))
      return { ...item, explanation: { ...item.explanation, outsideGeography: true } };
    const remoteCountry = remoteCountryFit(item.cluster, regions);
    return remoteCountry ? { ...item, explanation: { ...item.explanation, remoteCountry } } : item;
  });
  return marked.sort(compareMatchedVacancies);
}

/**
 * Удалёнка с найма из другой страны вне условий кандидата и в подборку не
 * попадает (27.10); «Remote» без страны остаётся с честной пометкой.
 */
export function dropForeignRemote<
  T extends { readonly explanation: { readonly remoteCountry?: RemoteCountryFit } },
>(items: readonly T[]): T[] {
  return items.filter((item) => item.explanation.remoteCountry !== 'other');
}
