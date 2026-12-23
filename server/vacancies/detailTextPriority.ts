import { poolPayload, registerPoolText } from './poolText';
import type { DatabaseSync } from 'node:sqlite';
import { isDetailTextSource } from './detailTextSources';
import { HH_TEXT_PRIORITY_MAX_IDS } from './hhTextPriorityTable';
import { TEXT_ABSENT_MS } from './textAbsent';

/**
 * B791 25.11: записи подборок и открытые карточки — первыми в очереди дочитки площадок без
 * текста в списке. На проде у LinkedIn текст есть у 10,4 из 30,6 тыс. записей, новых за сутки
 * прочитано 45 из 397: обход шёл от новых к старым и до показанных кандидату не доходил.
 * Темп площадки и пауза после 429 не меняются — меняется только порядок.
 */
export const DETAIL_TEXT_PRIORITY_TABLE = `
CREATE TABLE IF NOT EXISTS detail_text_priority (
  vacancy_id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  rank INTEGER NOT NULL,
  requested_ms INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS detail_text_priority_order
  ON detail_text_priority (source_id, rank, requested_ms DESC);
`;

/**
 * B886: место карточки, на которую площадка ответила окончательно. Строка остаётся, чтобы помнить
 * время ответа: без него закрытая карточка возвращалась вперёд с каждым открытием и каждой
 * подборкой, и её доска забирала места общего хоста у остальных.
 */
const SETTLED_RANK = 1_000_000_000;
/** Человек открыл карточку снова: спросить ещё раз можно не чаще. */
const REOPEN_MS = 60 * 60_000;
/** Подборка просит одни и те же карточки весь день, ответ для неё действует дольше. */
const RESELECT_MS = 24 * 60 * 60_000;

const LINKEDIN_SOURCES: ReadonlySet<string> = new Set([
  'src-linkedin-guest',
  'src-linkedin-crawler',
]);

export function sourceIdOf(vacancyId: string): string {
  return vacancyId.split(':', 1)[0] ?? '';
}

export function hasDetailText(vacancyId: string): boolean {
  return vacancyId.includes(':') && isDetailTextSource(sourceIdOf(vacancyId));
}

/** В списке LinkedIn вместо описания склейка «название — компания — город». */
export function hasStandInDescription(vacancyId: string): boolean {
  return LINKEDIN_SOURCES.has(sourceIdOf(vacancyId));
}

export function requestDetailTextPriority(
  database: DatabaseSync,
  vacancyIds: readonly string[],
  baseRank: number,
  nowMs: number,
): void {
  const insert = database.prepare(
    `INSERT INTO detail_text_priority (vacancy_id, source_id, rank, requested_ms)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(vacancy_id) DO UPDATE SET
       rank = CASE WHEN rank = ${SETTLED_RANK} THEN excluded.rank ELSE min(rank, excluded.rank) END,
       requested_ms = excluded.requested_ms
     WHERE rank < ${SETTLED_RANK} OR excluded.requested_ms - requested_ms >=
       CASE WHEN excluded.rank < 0 THEN ${REOPEN_MS} ELSE ${RESELECT_MS} END`,
  );
  vacancyIds
    .filter(hasDetailText)
    .slice(0, HH_TEXT_PRIORITY_MAX_IDS)
    .forEach((id, index) => insert.run(id, sourceIdOf(id), baseRank + index, nowMs));
}

/** Площадки с карточкой, которая ждёт ответа; `sinceMs` — запрошенной не раньше этого времени. */
export function sourcesWithDetailTextPriority(database: DatabaseSync, sinceMs: number): string[] {
  const rows = database
    .prepare(
      'SELECT DISTINCT source_id FROM detail_text_priority WHERE requested_ms >= ? AND rank < ?',
    )
    .all(sinceMs, SETTLED_RANK) as Array<{ source_id: string }>;
  return rows.map((row) => row.source_id);
}

/** Площадка ответила окончательно: карточки уходят с первого места. Чужие номера не пишутся. */
export function settleDetailTextPriority(
  database: DatabaseSync,
  vacancyIds: readonly string[],
  nowMs: number,
): void {
  const ids = JSON.stringify(vacancyIds);
  const waiting = database
    .prepare(
      `SELECT 1 FROM detail_text_priority
        WHERE vacancy_id IN (SELECT value FROM json_each(?)) AND rank < ? LIMIT 1`,
    )
    .get(ids, SETTLED_RANK);
  if (!waiting) return;
  database
    .prepare(
      `UPDATE detail_text_priority SET rank = ?, requested_ms = ?
        WHERE vacancy_id IN (SELECT value FROM json_each(?))`,
    )
    .run(SETTLED_RANK, nowMs, ids);
  database
    .prepare('DELETE FROM detail_text_priority WHERE rank = ? AND requested_ms <= ?')
    .run(SETTLED_RANK, nowMs - RESELECT_MS);
}

/**
 * Голова очереди площадки; дочитанные, снятые, удалённые из пула и недавно оказавшиеся без описания
 * на самой площадке уходят из неё тут же.
 */
export function peekDetailTextPriority(
  database: DatabaseSync,
  sourceId: string,
  limit: number,
  excludeIds: readonly string[],
): string[] {
  registerPoolText(database);
  const rows = database
    .prepare(
      `SELECT q.vacancy_id AS id,
              CASE WHEN p.id IS NOT NULL AND p.expired_at IS NULL
                AND length(trim(coalesce(json_extract(${poolPayload('p')}, '$.fullDescription'), ''))) = 0
                AND NOT EXISTS (SELECT 1 FROM vacancy_text_absent a
                                 WHERE a.id = q.vacancy_id AND a.checked_ms > ?)
              THEN 1 ELSE 0 END AS need
         FROM detail_text_priority q
         LEFT JOIN vacancy_pool p ON p.id = q.vacancy_id AND p.source_id = q.source_id
        WHERE q.source_id = ? AND q.rank < ${SETTLED_RANK}
        ORDER BY q.rank ASC, q.requested_ms DESC
        LIMIT ?`,
    )
    .all(Date.now() - TEXT_ABSENT_MS, sourceId, limit * 4 + excludeIds.length) as Array<{
    id: string;
    need: number;
  }>;
  const remove = database.prepare('DELETE FROM detail_text_priority WHERE vacancy_id = ?');
  rows.filter((row) => row.need !== 1).forEach((row) => remove.run(row.id));
  const excluded = new Set(excludeIds);
  return rows
    .filter((row) => row.need === 1 && !excluded.has(row.id))
    .slice(0, limit)
    .map((row) => row.id);
}
