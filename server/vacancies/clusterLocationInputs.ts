import { clusterLocations } from '../../shared/clusterLocations';
import type { VacancyPlaceInput } from '../../shared/locationTree';
import type { ClusterPlace } from '../domain/unifiedVacancy';

/** Где искать кластер: его место и места всех его городов. */
export function locationInputs(cluster: {
  readonly canonicalLocation?: string;
  readonly companyFeatures?: { readonly country?: string };
  readonly places?: readonly ClusterPlace[];
}): VacancyPlaceInput[] {
  const [first = '', ...others] = clusterLocations(cluster);
  // Страна компании выведена из основного места: другим городам она не принадлежит.
  return [
    { location: first, country: cluster.companyFeatures?.country },
    ...others.map((location) => ({ location })),
  ];
}
