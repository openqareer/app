import type { HhApplyOutcome } from './hhCandidateSession';

/** B922: лимит правила в день по карточке B452 — 20 по умолчанию, потолок 50. */
export const AUTO_APPLY_DAY_LIMIT_MAX = 50;
/** LinkedIn строже: больше 10 быстрых откликов в день от имени кандидата не отправляем. */
export const AUTO_APPLY_PLATFORM_DAY_MAX = { hh: 50, linkedin: 10 } as const;
/** Столько отправленных подряд без ответа, чтобы предложить паузу. */
export const AUTO_APPLY_UNANSWERED_OFFER = 30;
/** На сколько дней встают автоотклики по этому предложению. */
export const AUTO_APPLY_PAUSE_DAYS = 7;

/** Один отклик, который приложение отправляет в окне площадки. Сервер на площадку не ходит. */
export interface AutoApplyTask {
  readonly taskId: string;
  readonly platform: 'hh';
  readonly vacancyId: string;
  readonly resumeId: string;
  readonly resumeTitle?: string;
  readonly letter: string;
}

export interface AutoApplyClaim {
  readonly task: AutoApplyTask | null;
  /** Когда спросить снова; `null` — сервер не знает, приложение спрашивает в своём темпе. */
  readonly nextCheckAt: string | null;
}

export interface AutoApplyResult {
  readonly outcome: HhApplyOutcome;
  readonly failureCode?: string;
}

/** Почему отправка стоит и что показать кандидату. */
export interface AutoApplyStop {
  readonly code: string;
  readonly company: string | null;
  readonly applicationId: string | null;
}

/** Письма, которые не уйдут без «Одобрить»; показывается самое раннее. */
export interface AutoApplyWaiting {
  readonly count: number;
  readonly company: string;
  readonly applicationId: string;
}

export interface AutoApplyState {
  readonly stop: AutoApplyStop | null;
  readonly waiting: AutoApplyWaiting | null;
  readonly unanswered: number;
}

/** Шаг остановился до нашего «Откликнуться»: на площадку ничего не ушло. */
export const AUTO_APPLY_NOT_SENT: ReadonlySet<string> = new Set([
  'questionnaire_required',
  'resume_not_found',
  'resume_unknown',
  'letter_field_missing',
  'letter_not_kept',
  'submit_unavailable',
  'no_response_button',
  'page_not_ready',
  'relocation_warning',
  'visibility_warning',
  'consent_required',
  'target_redirect_rejected',
  'hh_window_not_opened',
  'hh_window_not_loaded',
  // Команда приложения отклонила запрос до открытия страницы.
  'letter_invalid',
  'resume_title_invalid',
]);
