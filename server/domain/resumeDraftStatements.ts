import type { ResumeDraft } from './resumeDraft';

export interface DraftStatement {
  readonly memoryId: string;
  readonly statement: string;
}

interface MemoryLike {
  readonly id: string;
  readonly kind: string;
  readonly status: string;
  readonly statement: string;
}

/**
 * Тексты фактов, на которые ссылаются места опыта черновика: пункты и описание.
 * Экран профиля и форма правки места показывают всё, что человек видит в своём черновике,
 * подтверждено оно или нет; отклонённое человеком (status deleted) сюда не попадает.
 * Это не список для документа: в резюме и PDF по-прежнему идёт только подтверждённое
 * (`evidenceSnapshot` проекции).
 */
export function draftStatements(
  draft: ResumeDraft | null,
  memory: readonly MemoryLike[],
): readonly DraftStatement[] {
  if (!draft) return [];
  const wanted = new Set(
    draft.experience.flatMap((place) => [
      ...place.bulletMemoryIds,
      ...(place.descriptionMemoryId ? [place.descriptionMemoryId] : []),
    ]),
  );
  return memory.flatMap((item) =>
    wanted.has(item.id) && item.kind === 'fact' && item.status !== 'deleted' && item.statement.trim()
      ? [{ memoryId: item.id, statement: item.statement }]
      : [],
  );
}
