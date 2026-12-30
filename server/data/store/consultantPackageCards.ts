import type { DatabaseSync } from 'node:sqlite';
import type { SealedText } from '../sealedText';
import { SqliteProfilePackageRepository } from '../sqliteProfilePackageRepository';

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

/**
 * Беседу удаляют: невнесённые правки уходят с ней. Внесённое уже стоит в профиле, и отменить его
 * можно, но тексты, от которых кандидат отказался, больше не хранятся.
 */
export function forgetPackages(
  database: DatabaseSync,
  sealedText: SealedText,
  candidateId: string,
  conversationId: string,
): void {
  const packages = new SqliteProfilePackageRepository(database, sealedText);
  const rows = database
    .prepare(
      `SELECT p.id, p.status FROM profile_packages p
       JOIN consultant_conversation_messages cm
         ON cm.candidate_id = p.candidate_id AND cm.message_id = p.message_id
       WHERE p.candidate_id = ? AND cm.conversation_id = ?`,
    )
    .all(candidateId, conversationId) as { id: string; status: string }[];
  for (const { id, status } of rows) {
    const stored = status === 'applied' ? packages.get(candidateId, id) : null;
    if (status !== 'applied') packages.remove(candidateId, id);
    if (!stored) continue;
    const { excludedLines: _off, pastLines: _past, noRoom: _left, undone: _asked, ...content } = stored.content;
    packages.update(candidateId, id, 'applied', { status: 'applied', content });
  }
}
