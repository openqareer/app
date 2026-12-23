import { parseVacancyLocation } from './locationTree';

/** B879: что нужно, чтобы назвать все места вакансии. */
export interface ClusterLocated {
  readonly canonicalLocation?: string;
  readonly places?: readonly { readonly city: string; readonly location: string }[];
}

/** Основное место кластера и места остальных его городов, по строке на город. */
export function clusterLocations(cluster: ClusterLocated): string[] {
  const own = cluster.canonicalLocation?.trim();
  if (!cluster.places) return own ? [own] : [];
  const ownCity = own ? parseVacancyLocation({ location: own })?.city : undefined;
  const others = cluster.places
    .filter((place) => !ownCity || place.city !== ownCity)
    .map((place) => place.location);
  return [...new Set([...(own ? [own] : []), ...others])];
}
