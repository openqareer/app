import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

interface StampRow {
  readonly id: string;
  readonly status: string;
  readonly updated_at: string;
}

/**
 * Отпечаток профиля: каждый факт (и отклонённые) со статусом и временем последней правки плюс
 * время записи черновика. Подтверждение, исправление, отклонение, правка города или места меняют
 * его; запись файла, которая переиспользует факт, тоже, поэтому его берут сразу после записи.
 */
export function computeProfileStamp(
  database: DatabaseSync,
  candidateId: string,
  draftUpdatedAt: string | undefined,
): string {
  const rows = database
    .prepare('SELECT id, status, updated_at FROM memory WHERE candidate_id = ? ORDER BY id')
    .all(candidateId) as unknown as StampRow[];
  const hash = createHash('sha256');
  hash.update(`draft:${draftUpdatedAt ?? ''}\n`);
  for (const row of rows) hash.update(`${row.id}|${row.status}|${row.updated_at}\n`);
  return hash.digest('hex');
}
