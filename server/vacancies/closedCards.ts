import type { DatabaseSync } from 'node:sqlite';

/** B996: условие «карточка не закрыта для приёма» для запросов по `vacancy_clusters`. */
export const notClosed = (idColumn: string): string =>
  `NOT EXISTS (SELECT 1 FROM closed_cards closed WHERE closed.cluster_id = ${idColumn})`;

export function closedCardIds(database: DatabaseSync): ReadonlySet<string> {
  const rows = database.prepare('SELECT cluster_id AS id FROM closed_cards').all() as {
    id: string;
  }[];
  return new Set(rows.map((row) => row.id));
}

/** Карточка не заведена из-за закрытия другой: такие поисковикам не предлагаются. */
export const notMovedCard = (idColumn: string): string =>
  `NOT EXISTS (SELECT 1 FROM closed_card_new moved WHERE moved.cluster_id = ${idColumn})`;

/** Какие из карточек заведены из-за закрытия: кандидату они не «новые». */
export function movedCardIds(
  database: DatabaseSync,
  clusterIds: readonly string[],
): ReadonlySet<string> {
  const rows = database
    .prepare(
      'SELECT cluster_id AS id FROM closed_card_new WHERE cluster_id IN (SELECT value FROM json_each(?))',
    )
    .all(JSON.stringify(clusterIds)) as { id: string }[];
  return new Set(rows.map((row) => row.id));
}

/** Без карточек, заведённых из-за закрытия: вакансия людям уже показывалась и «новой» не считается. */
export function withoutMovedCards<T>(
  engine: { movedCards?(clusterIds: readonly string[]): ReadonlySet<string> },
  items: readonly T[],
  idOf: (item: T) => string,
): T[] {
  if (items.length === 0) return [];
  const moved = engine.movedCards?.(items.map(idOf));
  return items.filter((item) => !moved?.has(idOf(item)));
}
