import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { detachVacanciesByKeys, type KeyedClusterStore } from './keyedClusterer';

/**
 * B878: запись отпускают из групп по её ключам, а не по адресу. С тем же неверным
 * адресом в группе бывают живые двойники, и по адресу они вылетели бы вместе с ней.
 */
export function detachRecordByOwnKeys(store: KeyedClusterStore, vacancy: UnifiedVacancy): void {
  const provenance = { ...vacancy.provenance, sourceUrl: '' };
  detachVacanciesByKeys(store, [{ id: vacancy.id, url: '', provenance }]);
}

/** Группа записи не должна вести по прежнему адресу, даже если в ней остался двойник с ним. */
export function replacePrimaryUrl(
  store: KeyedClusterStore,
  id: string,
  from: string,
  to: string,
): void {
  const clusters: VacancyCluster[] = store.loadClustersByKeys([
    { direct: [{ kind: 'member', key: id }], companyTokens: [], titleTokens: [] },
  ]);
  const stale = clusters.filter((cluster) => cluster.primaryUrl === from);
  if (stale.length > 0) {
    store.saveClusters(stale.map((cluster) => ({ ...cluster, primaryUrl: to })));
  }
}
