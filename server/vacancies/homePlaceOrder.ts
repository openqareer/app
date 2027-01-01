import type { CandidateRegion } from '../../src/features/workspace/candidateRegions';
import { parseVacancyLocation } from '../../shared/locationTree';
import { parseRemoteScope } from '../../shared/remoteScope';
import { listedGroup, type ListedMatch } from '../../shared/vacancyListOrder';
import type { CandidateDecisionProfile } from '../../shared/workPreferences';
import type { ClusterPlace } from '../domain/unifiedVacancy';
import { locationInputs } from './clusterLocationInputs';
import { regionOfVacancy, remoteCountryFit } from './vacancyGeography';
import '../../shared/geo/serverGeoDirectory';

/** Где живёт кандидат по профилю: страна дерева «Локаций» и рынок для удалёнки. */
export interface HomePlace {
  readonly country: string;
  readonly region?: CandidateRegion;
}

interface PlacedMatch extends ListedMatch {
  readonly cluster: ListedMatch['cluster'] & {
    readonly canonicalLocation?: string;
    readonly remoteScope?: string;
    readonly companyFeatures?: { readonly country?: string };
    readonly places?: readonly ClusterPlace[];
  };
}

type HomeWishes = Pick<CandidateDecisionProfile, 'searchLocations' | 'workFormats' | 'relocationHelpOnly'>;

/** Названные места и переезд — выбор кандидата: дом порядок тогда не меняет. */
function choseWhere(profile: Partial<HomeWishes> | null | undefined): boolean {
  return Boolean(
    profile?.searchLocations?.some((place) => place.trim()) ||
      profile?.relocationHelpOnly ||
      profile?.workFormats?.includes('relocation'),
  );
}

export function homePlaceOf(
  location: string | undefined,
  profile?: Partial<HomeWishes> | null,
): HomePlace | undefined {
  if (!location?.trim() || choseWhere(profile)) return undefined;
  const country = parseVacancyLocation({ location })?.country;
  if (!country) return undefined;
  const region = regionOfVacancy({ location, country });
  return { country, ...(region ? { region } : {}) };
}

/** Разбор мест зависит только от записи, а порядок строится на каждом чтении списка. */
const countriesByRecord = new WeakMap<object, ReadonlySet<string>>();

function countriesOf(cluster: PlacedMatch['cluster']): ReadonlySet<string> {
  const known = countriesByRecord.get(cluster);
  if (known) return known;
  const countries = new Set(
    locationInputs(cluster).flatMap((input) => parseVacancyLocation(input)?.country ?? []),
  );
  countriesByRecord.set(cluster, countries);
  return countries;
}

/** Удалёнка без названной страны остаётся доступной, как в подборе по условиям «Карьеры». */
function isRemoteWithinReach(cluster: PlacedMatch['cluster'], home: HomePlace): boolean {
  if (!cluster.isRemote) return false;
  if (home.region) return remoteCountryFit(cluster, [home.region]) !== 'other';
  return parseRemoteScope(cluster.remoteScope)?.kind !== 'restricted' && countriesOf(cluster).size === 0;
}

const isNearHome = ({ cluster }: PlacedMatch, home: HomePlace): boolean =>
  isRemoteWithinReach(cluster, home) || countriesOf(cluster).has(home.country);

/**
 * Кандидат не назвал, где ищет: вакансии его страны и доступная удалёнка выше остальных. Строки не
 * убираются, внутри каждой части порядок прежний, непроходящие и мёртвые остаются внизу.
 */
export function homeFirst<T extends PlacedMatch>(ordered: readonly T[], home: HomePlace): T[] {
  return ordered
    .map((item, index) => ({ item, index, group: listedGroup(item), away: Number(!isNearHome(item, home)) }))
    .sort((a, b) => a.group - b.group || a.away - b.away || a.index - b.index)
    .map(({ item }) => item);
}

/** Часть ключа списка: сменился дом — прежний порядок не показываем. */
export const homeOrderKey = (home: HomePlace | undefined): string =>
  home ? `|home-v1:${home.country}:${home.region ?? ''}` : '';
