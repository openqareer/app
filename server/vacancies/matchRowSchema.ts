/**
 * B878: проекция подбора короче (`matchRowTable`). Создаётся вместе с `vacancy_cluster_input`:
 * триггеры снимают короткую строку, когда прежнюю записал прошлый выпуск. Удаление прежней строки
 * короткую не трогает: так её убирает перенос.
 */
export const VACANCY_MATCH_ROW_TABLE = `CREATE TABLE IF NOT EXISTS vacancy_match_row (
  id TEXT PRIMARY KEY,
  pack TEXT NOT NULL
) STRICT;
CREATE TRIGGER IF NOT EXISTS vacancy_match_row_stale_insert
AFTER INSERT ON vacancy_cluster_input
BEGIN DELETE FROM vacancy_match_row WHERE id = NEW.id; END;
CREATE TRIGGER IF NOT EXISTS vacancy_match_row_stale_update
AFTER UPDATE OF cluster_json ON vacancy_cluster_input
WHEN OLD.cluster_json IS NOT NEW.cluster_json
BEGIN DELETE FROM vacancy_match_row WHERE id = NEW.id; END;
DROP TRIGGER IF EXISTS vacancy_match_row_stale_delete;
`;
