/**
 * B901: неизменившаяся вакансия не сводится заново, а дату «видели» читают из кластера письма,
 * отклики, сводки и карточка каталога. Здесь меняется только она.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster, VacancyProvenance } from '../domain/unifiedVacancy';

/**
 * Насколько дата кластера может отставать от чтения: меньше суток, за которые письмо
 * берёт посчитанные требования. Заодно большой кластер пишется раз, а не на каждый источник.
 */
export const CLUSTER_SEEN_LAG_MS = 12 * 60 * 60_000;

const behind = (stored: string | undefined, seenMs: number): boolean =>
  !(Date.parse(stored ?? '') >= seenMs - CLUSTER_SEEN_LAG_MS);

/** `undefined` — дата кластера и этого источника ещё свежие, писать нечего. */
function seenCluster(cluster: VacancyCluster, seen: VacancyProvenance): VacancyCluster | undefined {
  const seenMs = Date.parse(seen.observedAt);
  const own = (source: VacancyProvenance) =>
    source.sourceId === seen.sourceId && source.externalId === seen.externalId;
  const late = cluster.sources.some((source) => own(source) && behind(source.observedAt, seenMs));
  if (!late && !behind(cluster.lastSeenAt, seenMs)) return undefined;
  return {
    ...cluster,
    lastSeenAt: cluster.lastSeenAt > seen.observedAt ? cluster.lastSeenAt : seen.observedAt,
    sources: cluster.sources.map((source) =>
      own(source) ? { ...source, observedAt: seen.observedAt } : source,
    ),
  };
}

export function clusterSeenWriter(database: DatabaseSync) {
  const read = database.prepare('SELECT cluster_json FROM vacancy_clusters WHERE id = ?');
  const write = database.prepare('UPDATE vacancy_clusters SET cluster_json = ? WHERE id = ?');
  return (clusterId: string, seen: VacancyProvenance): void => {
    const row = read.get(clusterId) as { cluster_json: string } | undefined;
    if (!row) return;
    const next = seenCluster(JSON.parse(row.cluster_json) as VacancyCluster, seen);
    if (next) write.run(JSON.stringify(next), clusterId);
  };
}
