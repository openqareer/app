import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { buildNodePath } from '../../routes';
import { preferredVacancyId, rememberPlaces, useSearchLocations } from '../cityChoice';

const NO_APPLICATIONS = new Map<string, never>();

/**
 * B879: «Откликнуться» в строке ведёт в тот же город, что и карточка. Отклик в любом городе
 * строка показывает вместо кнопки, поэтому здесь остаются выбор человека и его география.
 */
export function useApplyTarget(cluster: MatchedVacancyItem['cluster']): string | undefined {
  rememberPlaces(cluster.places);
  const several = cluster.places !== undefined;
  const locations = useSearchLocations(several);
  if (several && locations === undefined) return undefined;
  return preferredVacancyId(cluster, NO_APPLICATIONS, locations ?? []);
}

/** Пока город не известен, кнопка ведёт в карточку: она сама откроет нужный город. */
export function applyPath(
  cluster: MatchedVacancyItem['cluster'],
  target: string | undefined,
): string {
  return target
    ? buildNodePath('o02', { responseId: target })
    : buildNodePath('v04', { vacancyId: cluster.id });
}
