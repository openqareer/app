import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { isHhSource } from '../../shared/hhVacancySource';
import {
  isSameVacancy,
  isShownPlace,
  sameCompany,
  sameTitle,
} from '../domain/applyTarget/sameVacancy';
import type { UnifiedVacancy, VacancyCluster, VacancyProvenance } from '../domain/unifiedVacancy';
import { cardOwnRecord } from './cardOwnRecord';
import { sourceMemberKey } from './vacancyDeduplicator';

type ReadRecord = (id: string) => UnifiedVacancy | undefined;

const ROW_PREFIX = 'cluster-';

function isHhSourceOfCard(
  cluster: VacancyCluster,
  source: VacancyProvenance,
  read: ReadRecord,
): boolean {
  const key = sourceMemberKey(source);
  const record = key ? read(key) : undefined;
  // Своя запись карточки, которой в пуле уже нет: другой вакансии за ней не стоит.
  if (!record) return key !== undefined && `${ROW_PREFIX}${key}` === cluster.id;
  return (
    record.status === 'active' &&
    sameCompany(cluster.canonicalCompany, record.company) &&
    sameTitle(cluster.canonicalTitle, record.title) &&
    isShownPlace(
      { location: cluster.canonicalLocation, isRemote: cluster.isRemote },
      { location: record.location, isRemote: record.isRemote },
    )
  );
}

/** Чья запись стоит за источником карточки: своя или та же вакансия с тем же текстом. */
function isOwnSource(own: UnifiedVacancy, source: VacancyProvenance, read: ReadRecord): boolean {
  const key = sourceMemberKey(source);
  if (key === own.id) return true;
  const record = key ? read(key) : undefined;
  if (!record || !isShownPlace(own, record)) return false;
  // Место уже сошлось: две удалённые вакансии подписывают его по-разному («Весь мир», «Москва»).
  return isSameVacancy({ ...own, location: record.location }, record);
}

/** Основная ссылка склейки бывает от другой вакансии: тогда остаётся ссылка своей записи. */
function ownPrimaryUrl(cluster: VacancyCluster, own: UnifiedVacancy, read: ReadRecord): string {
  const primary = cluster.sources.find((source) => source.sourceUrl === cluster.primaryUrl);
  const verified = primary && !isHhSource(primary) && isOwnSource(own, primary, read);
  return verified ? cluster.primaryUrl : own.url || cluster.primaryUrl;
}

/**
 * Письмо и адрес отклика — из одной записи: hh.ru остаётся, только когда это своя запись карточки
 * или та же вакансия с тем же текстом, основная ссылка — тоже. Своя запись стоит первой.
 */
function withOwnRecord(
  cluster: VacancyCluster,
  own: UnifiedVacancy,
  read: ReadRecord,
): VacancyCluster {
  const isOwn = (source: VacancyProvenance) => sourceMemberKey(source) === own.id;
  const others = cluster.sources.filter(
    (source) => !isOwn(source) && (!isHhSource(source) || isOwnSource(own, source, read)),
  );
  const sources = [cluster.sources.find(isOwn) ?? own.provenance, ...others];
  const primaryUrl = ownPrimaryUrl(cluster, own, read);
  return { ...cluster, sources, primaryUrl, vacanciesCount: sources.length };
}

/**
 * B787: hh.ru остаётся площадкой отклика, только когда его запись — вакансия карточки. Своей живой
 * записи нет — сверять текст не с чем: остаются те же компания, должность и место.
 */
/** B909: копия, снятая с площадки, не даёт ни ссылку, ни отклик, пока есть открытая. */
export function withoutGoneSources(
  cluster: VacancyCluster,
  isGone: (recordId: string) => boolean,
): VacancyCluster {
  const gone = cluster.sources.filter((source) => {
    const key = sourceMemberKey(source);
    return key !== undefined && isGone(key);
  });
  const sources = cluster.sources.filter((source) => !gone.includes(source));
  if (gone.length === 0 || sources.length === 0) return cluster;
  const primaryGone = gone.some((source) => source.sourceUrl === cluster.primaryUrl);
  const primaryUrl = primaryGone ? (sources[0]?.sourceUrl ?? '') : cluster.primaryUrl;
  return { ...cluster, sources, primaryUrl, vacanciesCount: sources.length };
}

export function withOwnSources(cluster: VacancyCluster, read: ReadRecord): VacancyCluster {
  if (cluster.sources.length <= 1) return cluster;
  const own = cardOwnRecord(cluster, read);
  if (own) return withOwnRecord(cluster, own, read);
  if (!cluster.sources.some(isHhSource)) return cluster;
  const sources = cluster.sources.filter(
    (source) => !isHhSource(source) || isHhSourceOfCard(cluster, source, read),
  );
  if (sources.length === cluster.sources.length || sources.length === 0) return cluster;
  const primaryHh = hhVacancyIdFromUrl(cluster.primaryUrl);
  const kept = sources.some((source) => hhVacancyIdFromUrl(source.sourceUrl) === primaryHh);
  const primaryUrl = primaryHh && !kept ? (sources[0]?.sourceUrl ?? '') : cluster.primaryUrl;
  return { ...cluster, sources, primaryUrl, vacanciesCount: sources.length };
}
