/**
 * B891: официальная лента (площадка подбора или сайт работодателя) показывает снятую вакансию,
 * значит снятие было ложным или её открыли снова. Запись возвращается с прежним id, а проверка
 * страницы её не снимает, пока лента её показывает. Скрытые куратором не возвращаются.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { confirmsLiveness } from './poolLiveness';

export const FEED_RELISTED_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_pool_relisted (
  id TEXT PRIMARY KEY,
  relisted_ms INTEGER NOT NULL
) STRICT;
`;

/** Снята в пуле или вычищена (B878). */
const RETIRED = `(
  EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = j.value AND p.expired_at IS NOT NULL)
  OR (NOT EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = j.value)
      AND EXISTS (SELECT 1 FROM vacancy_pool_gone g WHERE g.id = j.value)))`;

const fromOfficialFeed = (vacancy: UnifiedVacancy): boolean =>
  vacancy.status === 'active' && confirmsLiveness(vacancy.provenance?.sourceId ?? '');

/** Таблицу скрытых заводит кураторство: в базе, где его не было, её нет. */
function notHidden(database: DatabaseSync): string {
  const exists = database
    .prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'vacancy_hidden'`)
    .get();
  return exists
    ? 'AND NOT EXISTS (SELECT 1 FROM vacancy_hidden h WHERE h.vacancy_id = j.value)'
    : '';
}

/** Снятые записи из улова, которые лента возвращает; каждая получает отметку. */
export function markRelisted(
  database: DatabaseSync,
  vacancies: readonly UnifiedVacancy[],
  nowMs: number,
): readonly string[] {
  const listed = vacancies.filter(fromOfficialFeed).map((vacancy) => vacancy.id);
  if (listed.length === 0) return [];
  const rows = database
    .prepare(`SELECT j.value AS id FROM json_each(?) j WHERE ${RETIRED} ${notHidden(database)}`)
    .all(JSON.stringify(listed)) as { id: string }[];
  if (rows.length === 0) return [];
  const back = rows.map((row) => row.id);
  database
    .prepare(
      `INSERT OR REPLACE INTO vacancy_pool_relisted (id, relisted_ms)
       SELECT value, ? FROM json_each(?)`,
    )
    .run(nowMs, JSON.stringify(back));
  return back;
}

/** Возвращённая лентой и показанная ею не раньше `sinceMs`. */
export function relistedStillShown(
  database: DatabaseSync,
  vacancyId: string,
  sinceMs: number,
): boolean {
  return (
    database
      .prepare(
        `SELECT 1 FROM vacancy_pool_relisted r JOIN vacancy_pool_index i ON i.id = r.id
          WHERE r.id = ? AND i.observed_ms >= ?`,
      )
      .get(vacancyId, sinceMs) !== undefined
  );
}
