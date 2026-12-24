import type { DatabaseSync } from 'node:sqlite';

/**
 * Таблицы с `application_id` без каскада на `applications`. Журнал согласий и квитанции
 * действий не удаляются: это доказательства, а у ручной записи их нет.
 */
const BY_APPLICATION = [
  'interview_recordings',
  'candidate_interview_design_tasks',
  'application_referral_track',
  'application_star_prep',
  'application_rejection_reasons',
  'b640_offer_choices',
  'manual_apply_queue',
  'candidate_auto_apply_queue',
];

/** Ключ только по интервью: строки находятся через интервью отклика. */
const BY_INTERVIEW = ['interview_interviewers', 'interview_employer_feedback'];

/** Часть таблиц создаётся репозиторием при первом обращении: отсутствующие пропускаются. */
function existingTables(database: DatabaseSync): ReadonlySet<string> {
  const rows = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all() as Array<{ name: string }>;
  return new Set(rows.map((row) => row.name));
}

/** B943: удаляет отклик кандидата вместе с историей. Чужой id ничего не меняет. */
export function deleteApplicationRows(
  database: DatabaseSync,
  candidateId: string,
  applicationId: string,
): void {
  const owned = database
    .prepare('SELECT 1 FROM applications WHERE candidate_id = ? AND id = ?')
    .get(candidateId, applicationId);
  if (!owned) return;
  const tables = existingTables(database);
  for (const table of BY_INTERVIEW.filter((name) => tables.has(name))) {
    database
      .prepare(
        `DELETE FROM ${table} WHERE interview_id IN
           (SELECT id FROM application_interviews WHERE application_id = ?)`,
      )
      .run(applicationId);
  }
  for (const table of BY_APPLICATION.filter((name) => tables.has(name))) {
    database.prepare(`DELETE FROM ${table} WHERE application_id = ?`).run(applicationId);
  }
  database
    .prepare('DELETE FROM applications WHERE candidate_id = ? AND id = ?')
    .run(candidateId, applicationId);
}
