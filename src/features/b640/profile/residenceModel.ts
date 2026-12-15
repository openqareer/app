import type { ResumeDraft } from '../../resume/resumeTypes';

export const RESIDENCE_MAX = 120;

/** Город проживания из профиля; пометок источника в интерфейсе нет (B641), он только в данных. */
export function residenceCity(draft: ResumeDraft): string | null {
  return draft.candidate.contact?.location?.trim() || null;
}

/**
 * Город, введённый кандидатом: новый черновик, импорт его больше не перезаписывает. Пустой город
 * стирает и город, и его источник: импорт без города после этого ничего не возвращает (B811).
 */
export function withResidence(draft: ResumeDraft, city: string, now: Date): ResumeDraft {
  const location = city.trim().slice(0, RESIDENCE_MAX);
  const { locationOrigin: _origin, ...candidate } = draft.candidate;
  const { location: _location, ...contact } = candidate.contact ?? {};
  if (location === '') {
    return { ...draft, candidate: { ...candidate, contact } };
  }
  return {
    ...draft,
    candidate: {
      ...candidate,
      contact: { ...contact, location },
      locationOrigin: { kind: 'candidate_entered', at: now.toISOString() },
    },
  };
}
