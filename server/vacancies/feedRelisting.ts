/**
 * B891: официальная лента (площадка подбора или сайт работодателя) показывает снятую вакансию,
 * значит снятие было ложным или её открыли снова. Запись возвращается с прежним id, когда
 * открывается её страница: мёртвую ссылку кандидату не показываем. Скрытые куратором не
 * возвращаются.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { confirmsLiveness } from './poolLiveness';

export const FEED_RELISTED_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_pool_relisted (
  id TEXT PRIMARY KEY,
  relisted_ms INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS vacancy_pool_relist_closed (
  id TEXT PRIMARY KEY,
  checked_ms INTEGER NOT NULL
) STRICT;
`;

/** Не открывшуюся страницу спрашиваем снова не раньше. */
const RELIST_RECHECK_MS = 86_400_000;
/** Столько страниц проверяется за одно чтение площадки. */
const RELIST_CHECKS_PER_READ = 20;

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

/** Снятые записи из улова, чью страницу пора спросить. */
export function relistCandidates(
  database: DatabaseSync,
  vacancies: readonly UnifiedVacancy[],
  nowMs: number,
): readonly UnifiedVacancy[] {
  const listed = vacancies.filter(fromOfficialFeed);
  if (listed.length === 0) return [];
  const rows = database
    .prepare(
      `SELECT j.value AS id FROM json_each(?) j
        WHERE ${RETIRED} ${notHidden(database)}
          AND NOT EXISTS (SELECT 1 FROM vacancy_pool_relist_closed c
                           WHERE c.id = j.value AND c.checked_ms > ?)
        LIMIT ?`,
    )
    .all(
      JSON.stringify(listed.map((vacancy) => vacancy.id)),
      nowMs - RELIST_RECHECK_MS,
      RELIST_CHECKS_PER_READ,
    ) as { id: string }[];
  const asked = new Set(rows.map((row) => row.id));
  return listed.filter((vacancy) => asked.has(vacancy.id));
}

/** Открывшиеся получают отметку о возврате, остальные — время проверки. */
export function noteRelistChecks(
  database: DatabaseSync,
  openIds: readonly string[],
  closedIds: readonly string[],
  nowMs: number,
): void {
  const open = JSON.stringify(openIds);
  database
    .prepare(
      `INSERT OR REPLACE INTO vacancy_pool_relisted (id, relisted_ms)
       SELECT value, ? FROM json_each(?)`,
    )
    .run(nowMs, open);
  database
    .prepare('DELETE FROM vacancy_pool_relist_closed WHERE id IN (SELECT value FROM json_each(?))')
    .run(open);
  database
    .prepare(
      `INSERT OR REPLACE INTO vacancy_pool_relist_closed (id, checked_ms)
       SELECT value, ? FROM json_each(?)`,
    )
    .run(nowMs, JSON.stringify(closedIds));
}
