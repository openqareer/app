import type { VacancyCluster } from '../domain/unifiedVacancy';
import { catalogEntryRowOfCluster, type CatalogEntryRow } from './vacancyCatalogProjection';
import { clusterKeys, serializeRepresentative, type ClusterKey } from './vacancyDeduplicator';

/**
 * B702 (прод 16.12): кластер на 62 тысячи записей держал блокировку записи по 1,4 с, из них сама
 * запись ~0,2 с. Всё, что не запись, считается здесь — до `BEGIN IMMEDIATE`.
 */
export interface PreparedCluster {
  readonly cluster: VacancyCluster;
  readonly json: string;
  readonly representative: string;
  readonly entry: CatalogEntryRow | null;
  readonly keys: ClusterKeyDiff;
  /** `PRAGMA data_version` перед чтением ключей: сменилась — разность пересчитывают. */
  readonly version: number;
}

export interface ClusterKeyDiff {
  readonly remove: readonly ClusterKey[];
  readonly insert: readonly ClusterKey[];
}

/** Что убрать и что добавить, чтобы записанные ключи стали ключами кластера. */
export function clusterKeyDiff(
  cluster: VacancyCluster,
  stored: readonly ClusterKey[],
): ClusterKeyDiff {
  const idOf = ({ kind, key }: ClusterKey) => `${kind}\u0000${key}`;
  const wanted = new Map(clusterKeys(cluster).map((key) => [idOf(key), key]));
  const kept = new Set<string>();
  const remove: ClusterKey[] = [];
  for (const key of stored) {
    if (wanted.has(idOf(key))) kept.add(idOf(key));
    else remove.push(key);
  }
  const insert = [...wanted].filter(([id]) => !kept.has(id)).map(([, key]) => key);
  return { remove, insert };
}

export function prepareClusterWrite(
  cluster: VacancyCluster,
  stored: readonly ClusterKey[],
  version: number,
): PreparedCluster {
  return {
    cluster,
    json: JSON.stringify(cluster),
    representative: serializeRepresentative(cluster),
    entry: catalogEntryRowOfCluster(cluster),
    keys: clusterKeyDiff(cluster, stored),
    version,
  };
}
