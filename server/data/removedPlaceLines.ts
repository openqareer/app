import type { DatabaseSync } from 'node:sqlite';
import { heldFactIds } from '../domain/detachedProfileFacts';
import type { ResumeDraft } from '../domain/resumeDraft';
import type { SealedText } from './sealedText';

interface RemovedRow {
  readonly id: string;
  readonly previous_cipher: string;
  readonly applied_cipher: string;
}

interface RemovedPlace {
  readonly bulletMemoryIds?: readonly string[];
  readonly descriptionMemoryId?: string;
}

/**
 * Строки мест, которые «История» помнит удалёнными и за которые профиль не держится. До B930
 * удаление места оставляло их в памяти обычными фактами: консультант и письма их не берут, сами
 * записи остаются, и «Отменить» возвращает место вместе с ними.
 */
export function removedPlaceLineIds(
  database: DatabaseSync,
  sealedText: SealedText,
  candidateId: string,
  draft: ResumeDraft | undefined,
): ReadonlySet<string> {
  if (!draft) return new Set();
  const rows = database
    .prepare(
      `SELECT id, previous_cipher, applied_cipher FROM profile_change_log
       WHERE candidate_id = ? AND section = 'experience' AND kind = 'value' AND reverted_at IS NULL`,
    )
    .all(candidateId) as unknown as RemovedRow[];
  const open = ({ id }: RemovedRow, field: string, cipher: string) =>
    sealedText.open(cipher, `candidate:${candidateId}:profile-change:${id}:${field}`);
  const removed = rows.flatMap((row) => {
    if (open(row, 'applied', row.applied_cipher) !== '') return [];
    const place = JSON.parse(open(row, 'previous', row.previous_cipher)) as RemovedPlace;
    return [...(place.bulletMemoryIds ?? []), place.descriptionMemoryId];
  });
  const held = heldFactIds(draft);
  return new Set(removed.filter((id): id is string => id !== undefined && !held.has(id)));
}
