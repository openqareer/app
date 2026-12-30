import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

/**
 * B886: карточки, у которых описания нет на самой площадке. Раньше это помнила только память
 * процесса: после каждой выкатки доска снова спрашивала те же пустые карточки из головы очереди,
 * вставала на паузу и до вакансий с текстом за ними не доходила.
 */
export const TEXT_ABSENT_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_text_absent (
  id TEXT PRIMARY KEY,
  mark TEXT NOT NULL,
  checked_ms INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS vacancy_text_absent_checked ON vacancy_text_absent(checked_ms);
`;

/** Столько ответ «описания нет» считается верным; потом карточку вернёт в очередь опрос доски. */
export const TEXT_ABSENT_MS = 14 * 24 * 60 * 60_000;

/** Поднять, если пустые ответы дал дефект чтеца: прежние отметки перестанут действовать. */
const MARK_VERSION = 2;

/** Отживших строк за одну запись: таблица не растёт дольше срока отметки. */
const DROP_OLD_ROWS = 20;

/** Меняется вместе с записью источника; дат здесь нет, их сдвигает каждый опрос доски. */
function markOf(vacancy: UnifiedVacancy): string {
  const parts = [
    vacancy.title,
    vacancy.company,
    vacancy.location,
    vacancy.description,
    vacancy.url,
    // B911: у Coveto отметки ставил фильтр адреса, не спросив страницу; прежние не действуют.
    ...(vacancy.provenance.sourceId.startsWith('ats-coveto-') ? ['coveto-board-host'] : []),
  ];
  return createHash('sha1')
    .update(JSON.stringify([MARK_VERSION, ...parts]))
    .digest('hex')
    .slice(0, 16);
}

/** Спрошена недавно, и запись источника с тех пор та же. */
export function prepareTextAbsentCheck(
  database: DatabaseSync,
): (vacancy: UnifiedVacancy, nowMs?: number) => boolean {
  const find = database.prepare(
    'SELECT mark FROM vacancy_text_absent WHERE id = ? AND checked_ms > ?',
  );
  return (vacancy, nowMs = Date.now()) => {
    const row = find.get(vacancy.id, nowMs - TEXT_ABSENT_MS) as { mark: string } | undefined;
    return row !== undefined && row.mark === markOf(vacancy);
  };
}

/** Отметка и выход из обеих очередей; зовётся внутри одной короткой транзакции. */
export function markTextAbsent(
  database: DatabaseSync,
  vacancies: readonly UnifiedVacancy[],
  nowMs: number,
): void {
  const mark = database.prepare(
    `INSERT INTO vacancy_text_absent (id, mark, checked_ms) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET mark = excluded.mark, checked_ms = excluded.checked_ms`,
  );
  const leaveNeed = database.prepare('DELETE FROM vacancy_text_need WHERE id = ?');
  const leavePriority = database.prepare('DELETE FROM detail_text_priority WHERE vacancy_id = ?');
  for (const vacancy of vacancies) {
    mark.run(vacancy.id, markOf(vacancy), nowMs);
    leaveNeed.run(vacancy.id);
    leavePriority.run(vacancy.id);
  }
  database
    .prepare(
      `DELETE FROM vacancy_text_absent WHERE id IN (
         SELECT id FROM vacancy_text_absent WHERE checked_ms <= ? ORDER BY checked_ms LIMIT ?)`,
    )
    .run(nowMs - TEXT_ABSENT_MS, DROP_OLD_ROWS);
}
