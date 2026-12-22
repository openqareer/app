import { textRecordIdOf } from './catalogTextRecord';
import { sourceMemberKey } from './vacancyDeduplicator';
import type { MatchedVacancyItem } from './multiSourceVacancyEngine';

/** Записи, которые сверка застала снятыми с площадки (B797). */
export type ClosedReader = () => ReadonlySet<string>;

/**
 * B797: снимок подборки живёт дольше, чем вакансия на площадке. Строка уходит, только когда сняты
 * все её записи; несверенные показываются, поэтому отказ площадки список не сжимает.
 */
export function withoutClosedRows(
  rows: readonly MatchedVacancyItem[],
  closed: ReadonlySet<string>,
): readonly MatchedVacancyItem[] {
  if (closed.size === 0) return rows;
  return rows
    .filter(
      ({ cluster }) =>
        !(cluster.sources.length > 1
          ? cluster.sources.every((source) => closed.has(sourceMemberKey(source) ?? ''))
          : closed.has(textRecordIdOf(cluster))),
    )
    .map((row) => withoutClosedPlaces(row, closed));
}

/** B879: фильтр не ищет по городу, все записи которого сняты: строка его тоже не называет. */
function withoutClosedPlaces(
  row: MatchedVacancyItem,
  closed: ReadonlySet<string>,
): MatchedVacancyItem {
  const { places, ...cluster } = row.cluster;
  if (!places) return row;
  const open = places.filter((place) =>
    [place.vacancyId, ...(place.spare ?? [])].some(
      (id) => !closed.has(id.replace(/^cluster-/u, '')),
    ),
  );
  if (open.length === places.length) return row;
  return { ...row, cluster: open.length > 1 ? { ...cluster, places: open } : cluster };
}
