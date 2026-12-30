/**
 * B973: вакансию держит запись одной доски Oracle, а показывает другая доска того же узла. Без этой
 * отметки запись старела: через 3 дня карточка уходила из карты сайта, через 30 дней — из подбора.
 *
 * `vacancy_pool.stored_at` не меняется: по нему очередь пропавших (`absentCards`) отличает вакансию,
 * вернувшуюся в список своей доски. Пропавшую из своего списка она по-прежнему спрашивает у площадки.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { VacancyProvenance } from '../domain/unifiedVacancy';
import { clusterSeenWriter } from './clusterSeen';
import { HOLDER_REMARK_MS } from './oracleTwins';

/** Возвращает, сколько записей отмечено; снятые и недавно отмеченные не трогает. */
export function markHoldersSeen(
  database: DatabaseSync,
  holderIds: readonly string[],
  seenMs: number,
): number {
  const seenAt = new Date(seenMs).toISOString();
  const index = database.prepare(
    `UPDATE vacancy_pool_index
        SET observed_ms = ?2, published_ms = max(coalesce(published_ms, 0), ?2)
      WHERE id = ?1 AND expired = 0 AND coalesce(observed_ms, 0) < ?3
      RETURNING source_id AS sourceId`,
  );
  const semantic = database.prepare(
    'UPDATE vacancy_semantic SET published_ms = max(coalesce(published_ms, 0), ?2) WHERE id = ?1',
  );
  const clusterOf = database.prepare(
    `SELECT cluster_id AS id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ? LIMIT 1`,
  );
  const card = database.prepare(
    `UPDATE catalog_entries SET last_seen_at = ?1, last_seen_ms = ?2
      WHERE cluster_id = ?3 AND last_seen_ms < ?2`,
  );
  const cluster = clusterSeenWriter(database);
  let marked = 0;
  for (const id of holderIds) {
    const row = index.get(id, seenMs, seenMs - HOLDER_REMARK_MS) as
      { sourceId: string } | undefined;
    if (!row) continue;
    marked += 1;
    semantic.run(id, seenMs);
    const found = clusterOf.get(id) as { id: string } | undefined;
    if (!found) continue;
    card.run(seenAt, seenMs, found.id);
    cluster(found.id, {
      sourceId: row.sourceId,
      externalId: id.slice(row.sourceId.length + 1),
      observedAt: seenAt,
    } as VacancyProvenance);
  }
  return marked;
}
