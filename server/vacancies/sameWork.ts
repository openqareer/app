/**
 * B988, B873: одна ли работа за двумя записями. Похожего названия мало: под ним сходились Foreman и
 * Civil Foreman. Нужны одна суть названия (`titleCore`) и близкий текст. Нет текста хотя бы у одной
 * стороны — работы считаются разными: лишняя карточка дешевле чужой вакансии в карточке.
 */
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { textTriples, triplesOverlap, type TextTriples } from './textOverlap';

/** Замер 27.12 на 300 парах: при той же сути и тексте от 0,6 ни одной ошибки из 101. */
export const SAME_WORK_OVERLAP = 0.6;

export type WorkVerdict = 'same' | 'other_core' | 'no_text' | 'other_text';

export interface Work {
  readonly core: string | undefined;
  /** Читается, только когда суть совпала. */
  readonly triples: () => TextTriples;
}

export function compareWork(a: Work, b: Work, minOverlap = SAME_WORK_OVERLAP): WorkVerdict {
  if (!a.core || a.core !== b.core) return 'other_core';
  const overlap = triplesOverlap(a.triples(), b.triples());
  if (overlap === undefined) return 'no_text';
  return overlap >= minOverlap ? 'same' : 'other_text';
}

type Texts = Pick<UnifiedVacancy, 'fullDescription' | 'description'>;

export const workText = (vacancy: Texts | undefined): string =>
  vacancy?.fullDescription || vacancy?.description || '';

export const triplesOf = (vacancy: Texts | undefined): TextTriples =>
  textTriples(workText(vacancy));

export type SameWorkMode = 'off' | 'count' | 'on';

/** `OPENQAREER_SAME_WORK`: `count` пишет решения в журнал и ничего не меняет, `on` применяет. */
export function sameWorkMode(value: string | undefined): SameWorkMode {
  return value === 'count' || value === 'on' ? value : 'off';
}
