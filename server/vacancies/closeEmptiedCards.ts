import type { DatabaseSync } from 'node:sqlite';

import { archiveCatalogCard } from '../seo/catalogArchive';
import { deadClusterReader } from './catalogTextRecord';

/**
 * B911: вакансию признали снятой по ней самой. Карточка, у которой не осталось живых записей,
 * уходит из списков и счётчиков сразу, а не ждёт чтения доски. Копия остаётся для страницы
 * «в архиве». Карточку с живой копией переносит очередь `catalog_text_record_dirty`.
 */
export interface ConfirmedRetire {
  markExpired(ids: readonly string[], atIso: string): number;
  retireConfirmed?(ids: readonly string[], atIso: string): number;
}

export function retireConfirmed(
  pool: ConfirmedRetire,
  ids: readonly string[],
  atIso: string,
): number {
  return pool.retireConfirmed ? pool.retireConfirmed(ids, atIso) : pool.markExpired(ids, atIso);
}

export function createEmptiedCardCloser(
  database: DatabaseSync,
  deleteCluster: (clusterId: string) => void,
) {
  const dead = deadClusterReader(database);
  const cardsOf = database.prepare(
    `SELECT cluster_id AS id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?1
     UNION SELECT id FROM vacancy_clusters WHERE id = 'cluster-' || ?1`,
  );
  // По ключам, без JSON: у большой карточки с живой записью разбирать нечего.
  const live = database.prepare(
    `SELECT 1 FROM vacancy_cluster_keys k JOIN vacancy_pool_index i ON i.id = k.key
      WHERE k.cluster_id = ? AND k.kind = 'member' AND i.expired = 0 AND i.is_active = 1 LIMIT 1`,
  );
  return (ids: readonly string[], atIso: string): number => {
    const cards = new Set(
      ids.flatMap((id) => (cardsOf.all(id) as { id: string }[]).map((r) => r.id)),
    );
    let closed = 0;
    for (const clusterId of cards) {
      if (live.get(clusterId) || !dead(clusterId)) continue;
      archiveCatalogCard(database, clusterId, atIso);
      deleteCluster(clusterId);
      closed += 1;
    }
    return closed;
  };
}
