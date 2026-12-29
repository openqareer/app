import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import {
  LIVENESS_RESERVE_MAX,
  LONG_UNSEEN_MS,
  SELECTION_LIVENESS_TOP,
  type SelectionPlace,
  type SelectionPlaces,
} from '../vacancies/selectionLiveness';
import { sourceMemberKey } from '../vacancies/vacancyDeduplicator';

/** Места выше этого входят в верх при любом числе давно не виденных. */
const GUARANTEED_TOP = SELECTION_LIVENESS_TOP - LIVENESS_RESERVE_MAX;

function placeOf({ cluster }: MatchedVacancyItem): SelectionPlace {
  const row = cluster.id.replace(/^cluster-/u, '');
  const glued =
    cluster.sources.length > 1
      ? cluster.sources.flatMap((source) => sourceMemberKey(source) ?? [])
      : [];
  return [...new Set([row, ...glued])];
}

/**
 * B797: верх подборки для сверки живости. B941: и давно не виденные из всего списка ниже
 * гарантированного верха — сколько из них взять, решает очередь.
 */
export function selectionPlaces(
  items: readonly MatchedVacancyItem[],
  nowMs: number,
): SelectionPlaces {
  const seen = ({ cluster }: MatchedVacancyItem): number => Date.parse(cluster.lastSeenAt);
  const older = items
    .slice(GUARANTEED_TOP)
    .filter((item) => seen(item) < nowMs - LONG_UNSEEN_MS)
    .sort((a, b) => seen(a) - seen(b));
  return { top: items.slice(0, SELECTION_LIVENESS_TOP).map(placeOf), older: older.map(placeOf) };
}
