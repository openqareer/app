import type { DatabaseSync } from 'node:sqlite';

/**
 * Когда мы узнали, что отклик ушёл (по часам сервера). Дату отправки кандидат может назвать задним
 * числом, а письмо и резюме, одобренные до отметки, ушли именно с ним.
 */
export function sentRecordedAt(database: DatabaseSync, candidateId: string, applicationId: string): string | null {
  const row = database
    .prepare(
      `SELECT MIN(recorded_at) AS at FROM application_events
        WHERE candidate_id = ? AND application_id = ? AND kind = 'stage'
          AND to_stage IN ('applied', 'responded', 'interview', 'offer', 'rejected')`,
    )
    .get(candidateId, applicationId) as { at: string | null } | undefined;
  return row?.at ?? null;
}
