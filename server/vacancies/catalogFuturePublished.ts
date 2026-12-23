import type { DatabaseSync } from 'node:sqlite';

const BATCH_ROWS = 200;

interface FutureRow {
  cluster_id: string;
  last_seen_ms: number;
}

/**
 * B889: строки каталога, записанные с датой публикации из будущего (площадка отдала срок
 * снятия вместо даты), до очередного обхода источника стоят первыми в списке. Дата
 * опускается до последнего наблюдения, но не выше «сейчас». Чтение идёт по индексу
 * свежести, будущих строк единицы; возвращает, сколько строк исправлено.
 */
export function healFuturePublished(database: DatabaseSync, nowMs: number): number {
  const rows = database
    .prepare(
      `SELECT cluster_id, last_seen_ms FROM catalog_entries
        WHERE status = 'active' AND published_ms > ?
        LIMIT ?`,
    )
    .all(nowMs, BATCH_ROWS) as unknown as FutureRow[];
  const update = database.prepare(
    'UPDATE catalog_entries SET published_ms = ?, published_at = ? WHERE cluster_id = ?',
  );
  for (const row of rows) {
    const ms = Math.min(row.last_seen_ms, nowMs);
    update.run(ms, new Date(ms).toISOString(), row.cluster_id);
  }
  return rows.length;
}
