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
