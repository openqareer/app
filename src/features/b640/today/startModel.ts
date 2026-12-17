import { t } from '../../../../shared/i18n/t';
import type { CandidateStatusId } from '../../../../shared/candidateStatus';

/** Макет o01: пять целей первого входа и статус, который каждая задаёт. */
export const START_GOALS: readonly { readonly id: CandidateStatusId; readonly label: string }[] = [
  { id: 'job_search', label: t('Работу, и знаю, кем хочу работать') },
  { id: 'choosing_role', label: t('Работу, но пока не знаю, кем') },
  { id: 'changing_profession', label: t('Хочу сменить профессию') },
  { id: 'working', label: t('Уже работаю, хочу расти') },
  { id: 'looking', label: t('Работаю, присматриваюсь к предложениям') },
];

/** Короткие подписи целей для списка внизу шага «Ваш опыт» (макет o02). */
export const START_GOAL_SHORT: Readonly<Record<CandidateStatusId, string>> = {
  job_search: t('Работа, знаю кем'),
  choosing_role: t('Работа, пока не знаю кем'),
  changing_profession: t('Смена профессии'),
  looking: t('Присматриваюсь'),
  working: t('Расту на текущей работе'),
};

export const DEFAULT_GOAL: CandidateStatusId = 'choosing_role';

const SKIP_KEY = 'oq.today.startSkipped';

export function readStartSkipped(): boolean {
  try {
    return window.localStorage.getItem(SKIP_KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberStartSkipped(): void {
  try {
    window.localStorage.setItem(SKIP_KEY, '1');
  } catch {
    // Без хранилища экран вернётся при следующем входе.
  }
}

/**
 * Первый день: статус поиска ещё не выбирали и стартовый экран не пропускали.
 * Выбор статуса сам по себе экран не закрывает: за целью идёт шаг «Ваш опыт».
 */
export function startFlowAtEntry(chosen: boolean, skipped: boolean): boolean {
  return !chosen && !skipped;
}
