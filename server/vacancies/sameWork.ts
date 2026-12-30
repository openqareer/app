/**
 * B988, B873: одна ли работа за двумя записями. Похожего названия мало: под ним сходились Foreman и
 * Civil Foreman. Нужны одна суть названия (`titleCore`), не разные смены и зарплаты и близкий текст.
 * Нет текста хотя бы у одной стороны — работы считаются разными: лишняя карточка дешевле чужой.
 */
import type { UnifiedVacancy, VacancySalary } from '../domain/unifiedVacancy';
import { hasOtherSalary, statedSalaryOf } from './statedSalary';
import { hasOtherSchedule } from './titleSchedule';
import { textTriples, triplesOverlap, type TextTriples } from './textOverlap';

/**
 * Разметка 300 пар прода 30.12: от 0,6 чужих работ 8 из 300, все ниже 0,8; от 0,85 ни одной
 * из 257, на новых 109 парах одна. Ниже сходятся разные обязанности с общим хвостом компании
 * («Education… Skills…»).
 */
export const SAME_WORK_OVERLAP = 0.85;

export type WorkVerdict =
  'same' | 'other_core' | 'other_schedule' | 'other_salary' | 'no_text' | 'other_text';

/** Что прочитано из записи с текстом. */
export interface WorkBody {
  readonly url: string;
  readonly triples: TextTriples;
  /** Только названная работодателем. */
  readonly salary: VacancySalary | undefined;
}

export interface Work {
  readonly title: string;
  readonly core: string | undefined;
  /** Читается, только когда суть совпала. */
  readonly body: () => WorkBody | undefined;
}

export function compareWork(a: Work, b: Work): { verdict: WorkVerdict; overlap?: number } {
  if (!a.core || a.core !== b.core) return { verdict: 'other_core' };
  if (hasOtherSchedule(a.title, b.title)) return { verdict: 'other_schedule' };
  const [one, other] = [a.body(), b.body()];
  const overlap = triplesOverlap(one?.triples, other?.triples);
  if (overlap === undefined) return { verdict: 'no_text' };
  if (overlap < SAME_WORK_OVERLAP) return { verdict: 'other_text', overlap };
  return { verdict: hasOtherSalary(one?.salary, other?.salary) ? 'other_salary' : 'same', overlap };
}

export const isSameWork = (a: Work, b: Work): boolean => compareWork(a, b).verdict === 'same';

export function workBodyOf(vacancy: UnifiedVacancy): WorkBody {
  return {
    url: vacancy.url,
    triples: textTriples(vacancy.fullDescription || vacancy.description || ''),
    salary: statedSalaryOf(vacancy),
  };
}

export type SameWorkMode = 'off' | 'count' | 'on';

/** `OPENQAREER_SAME_WORK`: `count` пишет решения в журнал и ничего не меняет, `on` применяет. */
export function sameWorkMode(value: string | undefined): SameWorkMode {
  return value === 'count' || value === 'on' ? value : 'off';
}
