import type { StoredMemory, StoredResumeDraft } from '../data/candidateStore';

/** Что нужно плашке «Резюме прочитано → Проверить факты»: считает сервер, чтобы она жила между устройствами. */
export interface ImportReviewState {
  /** Места, у которых есть факт, ещё не принятый и не удалённый кандидатом. */
  readonly pending: number;
  /** Кандидат закрыл плашку; новая загрузка файла открывает её снова. */
  readonly hidden: boolean;
}

/**
 * Плашка относится только к резюме, прочитанному из файла (у него есть сведения о читателе):
 * ручной ввод и снимок площадки её не создают. Принятый или исправленный факт — решён,
 * удалённый — тоже; ждёт проверки только `proposed`.
 */
export function importReviewState(
  stored: Pick<StoredResumeDraft, 'draft' | 'reader'> | null,
  memory: readonly StoredMemory[],
  reviewHiddenAt: string | null,
): ImportReviewState | null {
  if (!stored?.reader) return null;
  const proposed = new Set(
    memory.filter((fact) => fact.kind === 'fact' && fact.status === 'proposed').map((fact) => fact.id),
  );
  const pending = stored.draft.experience.filter((place) =>
    [place.chronologyMemoryId, place.descriptionMemoryId, ...place.bulletMemoryIds].some(
      (id) => id !== undefined && id !== null && proposed.has(id),
    ),
  ).length;
  return { pending, hidden: reviewHiddenAt !== null };
}
