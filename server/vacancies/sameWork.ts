/**
 * B988, B873: одна ли работа за двумя записями. Похожего названия мало: под ним сходились Foreman и
 * Civil Foreman. Нужны одна суть названия (`titleCore`), не разные смены и близкий текст. Нет текста
 * хотя бы у одной стороны — работы считаются разными: лишняя карточка дешевле чужой вакансии.
 */
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { hasOtherSchedule } from './titleSchedule';
import { textTriples, triplesOverlap, type TextTriples } from './textOverlap';

/**
 * Разметка 300 пар прода 30.12: от 0,6 чужих работ 8 из 300, все ниже 0,8; от 0,85 ни одной
 * из 257, на новых 109 парах одна. Ниже сходятся разные обязанности с общим хвостом компании
 * («Education… Skills…»).
 */
export const SAME_WORK_OVERLAP = 0.85;

export type WorkVerdict = 'same' | 'other_core' | 'other_schedule' | 'no_text' | 'other_text';

export interface Work {
  readonly title: string;
  readonly core: string | undefined;
  /** Читается, только когда суть совпала. */
  readonly triples: () => TextTriples;
}

export function compareWork(a: Work, b: Work): WorkVerdict {
  if (!a.core || a.core !== b.core) return 'other_core';
  if (hasOtherSchedule(a.title, b.title)) return 'other_schedule';
  const overlap = triplesOverlap(a.triples(), b.triples());
  if (overlap === undefined) return 'no_text';
  return overlap >= SAME_WORK_OVERLAP ? 'same' : 'other_text';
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
