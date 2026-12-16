import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { preferredVacancyId, useSearchLocations } from '../cityChoice';

const NO_APPLICATIONS = new Map<string, never>();

/**
 * B879: «Откликнуться» в строке ведёт в тот же город, что и карточка. Отклик в любом городе
 * строка показывает вместо кнопки, поэтому здесь остаются выбор человека и его география.
 */
export function useApplyTarget(cluster: MatchedVacancyItem['cluster']): string {
  const locations = useSearchLocations(cluster.places !== undefined);
  return preferredVacancyId(cluster, NO_APPLICATIONS, locations ?? []);
}
