/** B878: запись проекции подбора — одна короткая строка вместо прежней. */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { matchFactsWriter } from './matchFactsTable';
import { packMatchRow } from './matchRowCodec';

/**
 * Записывает проекцию; зовётся внутри транзакции записи.
 *
 * Порядок важен: сначала уходит прежняя строка, потом пишутся короткая и факты. Триггеры, которые
 * прошлый выпуск вешает на её удаление, снимают короткую строку и место — после них запись
 * восстанавливает и то и другое.
 */
export function matchRowWriter(
  database: DatabaseSync,
): (id: string, projection: UnifiedVacancy) => void {
  const dropPlain = database.prepare('DELETE FROM vacancy_cluster_input WHERE id = ?');
  const put = database.prepare(
    `INSERT INTO vacancy_match_row (id, pack) VALUES (?, ?)
     ON CONFLICT(id) DO UPDATE SET pack = excluded.pack WHERE pack IS NOT excluded.pack`,
  );
  const writeFacts = matchFactsWriter(database);
  return (id, projection) => {
    dropPlain.run(id);
    put.run(id, packMatchRow(id, projection));
    writeFacts(id, projection);
  };
}
