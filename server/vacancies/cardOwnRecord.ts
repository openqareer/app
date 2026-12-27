import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';

const ROW_PREFIX = 'cluster-';

/** Запись, по которой пишется письмо карточки: основная, а снятую заменяет `textRecordId` (B891). */
export function cardOwnRecord(
  cluster: Pick<VacancyCluster, 'id' | 'textRecordId'>,
  read: (id: string) => UnifiedVacancy | undefined,
): UnifiedVacancy | undefined {
  const founderId = cluster.id.startsWith(ROW_PREFIX)
    ? cluster.id.slice(ROW_PREFIX.length)
    : cluster.id;
  return [founderId, cluster.textRecordId]
    .map((id) => (id ? read(id) : undefined))
    .find((record) => record?.status === 'active');
}
