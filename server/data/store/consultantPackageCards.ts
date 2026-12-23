import type { DatabaseSync } from 'node:sqlite';

export interface PackageCards {
  /** Карточки правок, которые ждут решения кандидата. */
  readonly waiting: number;
  /** Когда карточка менялась в последний раз: итог с «Отменить» не исчезает сразу после решения. */
  readonly changedAt: string | null;
}

/** B930: карточки правок профиля под репликами разговора. */
export function packageCards(
  database: DatabaseSync,
  candidateId: string,
  conversationId: string,
): PackageCards {
  return database
    .prepare(
      `SELECT COALESCE(SUM(p.status IN ('preparing', 'proposed', 'failed')), 0) AS waiting,
              MAX(p.updated_at) AS changedAt
       FROM profile_packages p
       JOIN consultant_conversation_messages cm
         ON cm.candidate_id = p.candidate_id AND cm.message_id = p.message_id
       WHERE p.candidate_id = ? AND cm.conversation_id = ?`,
    )
    .get(candidateId, conversationId) as unknown as PackageCards;
}
