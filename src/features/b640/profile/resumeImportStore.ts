import { t } from '../../../../shared/i18n/t';
import { useSyncExternalStore } from 'react';
import { dropSectionCache, SECTION_CACHE_KEYS } from '../../shell/sectionCache';
import { CoachApiError } from '../../coach/apiClient';
import { getResumeRefinement, importCandidateResume, setResumeReviewHidden } from '../../resume/resumeApi';
import { forgetSharedRead } from '../../resume/sharedRead';
import type { ResumeDraft, ResumeImportReview } from '../../resume/resumeTypes';
import { PdfResumeImportError } from '../../workspace/pdfResume';
import { readResumeFile } from '../../workspace/readResumeFile';
import { PROFILE_CHANGED } from './profileChanged';

/**
 * B811: разбор резюме живёт дольше экрана. Кандидат уходит в другой раздел — ход и итог
 * разбора остаются здесь, и оболочка показывает их там, где он сейчас.
 */
export type ResumeImportState =
  /** `review` — разбор был раньше, но места ещё ждут проверки: плашка по состоянию на сервере. */
  | { readonly step: 'idle'; readonly review?: true }
  /** `draft` — первый ответ разбора, пока сервер дочитывает резюме (макет o03). */
  | { readonly step: 'reading'; readonly draft?: ResumeDraft }
  /** `quiet` — итог есть, а плашки нет: проверять нечего или её закрыли (B877). */
  | { readonly step: 'done'; readonly quiet?: true }
  | { readonly step: 'error'; readonly message: string };

const POLL_MS = 4_000;
/** Чуть дольше потолка, до которого кандидат ждёт на экране (128 с). */
const POLLS = 32;
/** Ответ модели может прийти и после «Резюме прочитано»: фоновый потолок сервера 240 с (B811). */
const LATE_POLL_MS = 8_000;
const LATE_POLLS = 30;

const IDLE: ResumeImportState = { step: 'idle' };
let state: ResumeImportState = IDLE;
let run = 0;
/** Растёт только с новым импортом: итог, который кандидат уже закрыл, всё равно обновится. */
let lateRun = 0;
const listeners = new Set<() => void>();

function publish(next: ResumeImportState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const readResumeImport = (): ResumeImportState => state;

export function useResumeImport(): ResumeImportState {
  return useSyncExternalStore(subscribe, readResumeImport, readResumeImport);
}

/** Итог увиден (или кандидат вышел): плашки больше нет, идущий разбор не слушаем. */
export function resetResumeImport(): void {
  run += 1;
  publish(IDLE);
}

/** Итог разбора ждёт кандидата: загрузка в этой вкладке или места, которые сервер считает непроверенными. */
export const isResultWaiting = (current: ResumeImportState): boolean =>
  (current.step === 'done' && !current.quiet) ||
  (current.step === 'idle' && current.review === true);

/** «Скрыть»: плашка уходит сразу, решение записывается на сервер; не записалось — плашка остаётся. */
export function hideResumeImport(): void {
  resetResumeImport();
  void setResumeReviewHidden(true).catch(() => publish({ step: 'done' }));
}

/** «Показать» в тосте: скрытый итог возвращается в шапку и на сервере; не записалось — остаётся скрытым. */
export function restoreResumeImport(): void {
  publish({ step: 'done' });
  void setResumeReviewHidden(false).catch(() => publish(IDLE));
}

/**
 * Состояние плашки с сервера: непроверенные места и не закрыта — плашка есть (в том числе после
 * перезагрузки и на другом устройстве); всё решено, закрыта или резюме не из файла — плашки нет.
 * Итог загрузки в этой вкладке не стирается: без него «Сегодня» снова просит резюме (B877).
 */
export function applyImportReview(review: ResumeImportReview | null | undefined): void {
  const waiting = !!review && review.pending > 0 && !review.hidden;
  if (state.step === 'done' && waiting === !!state.quiet) {
    publish(waiting ? { step: 'done' } : { step: 'done', quiet: true });
  }
  if (state.step !== 'idle' || waiting === !!state.review) return;
  publish(waiting ? { step: 'idle', review: true } : IDLE);
}

function failureText(reason: unknown): string {
  // Эти тексты написаны для кандидата; остальные ошибки могут быть техническими.
  if (reason instanceof CoachApiError || reason instanceof PdfResumeImportError) {
    return reason.message;
  }
  // Ошибки чтения DOCX тоже написаны для кандидата.
  return reason instanceof Error && reason.message.includes('DOCX')
    ? reason.message
    : t('Не удалось прочитать резюме.');
}

/**
 * Дочитывание идёт на сервере: ждём его, чтобы «прочитано» значило окончательный профиль.
 * `true`, если сервер ещё дочитывает, когда терпение экрана вышло. */
async function awaitRefinement(own: number): Promise<boolean> {
  for (let attempt = 0; attempt < POLLS && own === run; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    if (own !== run) return false;
    const answer = await getResumeRefinement().catch(() => ({ status: 'pending' as const }));
    if (answer.status !== 'pending') return false;
  }
  return own === run;
}

/** Поздний ответ модели: экран проверки обновляется сам, ничего не добавляя на экран. */
async function refreshWhenRefined(lateOwn: number): Promise<void> {
  for (let attempt = 0; attempt < LATE_POLLS && lateOwn === lateRun; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, LATE_POLL_MS));
    if (lateOwn !== lateRun) return;
    const answer = await getResumeRefinement().catch(() => ({ status: 'pending' as const }));
    if (answer.status === 'refined') profileChanged();
    if (answer.status !== 'pending') return;
  }
}

function profileChanged(): void {
  forgetSharedRead('resume');
  dropSectionCache(...Object.values(SECTION_CACHE_KEYS));
  window.dispatchEvent(new Event(PROFILE_CHANGED));
}

export async function startResumeImport(file: File): Promise<void> {
  if (state.step === 'reading') return;
  run += 1;
  lateRun += 1;
  const own = run;
  publish({ step: 'reading' });
  try {
    const imported = await importCandidateResume(await readResumeFile(file));
    let stillReading = false;
    if (imported.refinement === 'pending' && own === run) {
      publish({ step: 'reading', draft: imported.resume?.draft ?? undefined });
      stillReading = await awaitRefinement(own);
    }
    if (stillReading) void refreshWhenRefined(lateRun);
    if (own !== run) return;
    profileChanged();
    publish({ step: 'done' });
  } catch (reason) {
    if (own === run) publish({ step: 'error', message: failureText(reason) });
  }
}
