import type { VacancyCluster } from '../domain/unifiedVacancy';
import { sourceMemberKey } from './vacancyDeduplicator';

/**
 * Кластер после ухода вакансий (01.11): ушедший источник убирается, поэтому повторная весть
 * о той же вакансии ничего не меняет. В архив — только когда источников не осталось (B761).
 */
export function expireClusterSources(
  cluster: VacancyCluster,
  goneSet: ReadonlySet<string>,
): VacancyCluster {
  if (cluster.status === 'archived') return cluster;
  const originId = cluster.id.replace(/^cluster-/, '');
  const originGone = goneSet.has(originId);
  // Исходная запись не всегда опознаётся по ключу члена: у DOU id записи — `площадка-номер`,
  // а без внешнего id остаётся только площадка единственного источника.
  const isUnmatchedOrigin = (s: VacancyCluster['sources'][number]) =>
    originGone &&
    (s.externalId
      ? originId === `${s.sourceId}-${s.externalId}`
      : cluster.sources.length === 1 && originId.startsWith(`${s.sourceId}:`));
  const isGone = (s: VacancyCluster['sources'][number]) =>
    Boolean(
      goneSet.has(sourceMemberKey(s) ?? '') ||
      (s.sourceUrl && goneSet.has(s.sourceUrl)) ||
      isUnmatchedOrigin(s),
    );
  const remaining = cluster.sources.filter((s) => !isGone(s));
  const gone = cluster.sources.length - remaining.length;
  // Без источников кластер не живёт, даже если счётчик был завышен (B752).
  if (remaining.length === 0) {
    return gone > 0 || originGone ? { ...cluster, status: 'archived' } : cluster;
  }
  if (gone === 0) return cluster;
  return withRemainingSources(cluster, remaining);
}

/**
 * Кластер без ушедших источников: счётчик не меньше оставшихся, а ссылка карточки,
 * ведшая на ушедшую запись, переходит на оставшуюся.
 */
export function withRemainingSources(
  cluster: VacancyCluster,
  remaining: VacancyCluster['sources'],
): VacancyCluster {
  const gone = cluster.sources.length - remaining.length;
  const lostLink =
    !remaining.some((s) => s.sourceUrl === cluster.primaryUrl) &&
    cluster.sources.some((s) => s.sourceUrl === cluster.primaryUrl);
  return {
    ...cluster,
    sources: remaining,
    vacanciesCount: Math.max(remaining.length, cluster.vacanciesCount - gone),
    primaryUrl: (lostLink && remaining.find((s) => s.sourceUrl)?.sourceUrl) || cluster.primaryUrl,
  };
}
