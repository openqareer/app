import type { FormAnswerKey } from './formAnswers';
import type { HhApplyOutcome, HhResumeSummary } from './hhCandidateSession';

/** B922: лимит правила в день по карточке B452 — 20 по умолчанию, потолок 50. */
export const AUTO_APPLY_DAY_LIMIT_MAX = 50;
/** LinkedIn и формы работодателей строже: больше 10 откликов в день от имени кандидата не отправляем. */
export const AUTO_APPLY_PLATFORM_DAY_MAX = { hh: 50, linkedin: 10, site: 10 } as const;
/** Столько отправленных подряд без ответа, чтобы предложить паузу. */
export const AUTO_APPLY_UNANSWERED_OFFER = 30;
/** На сколько дней встают автоотклики по этому предложению. */
export const AUTO_APPLY_PAUSE_DAYS = 7;

/**
 * Версия обмена с приложением. Приложение ниже неё нажимает отправку без второй сверки и не
 * показывает кандидату вопросы LinkedIn; ниже 3 (B982) в нём негде подтвердить резюме hh.ru и нечем его
 * перечитать. Заданий такому не выдаём: оно просит обновиться.
 */
export const AUTO_APPLY_PROTOCOL = 3;
export const AUTO_APPLY_OUTDATED = 'app_update_required';

export interface HhAutoApplyTask {
  readonly taskId: string;
  readonly platform: 'hh';
  readonly vacancyId: string;
  readonly resumeId: string;
  readonly resumeTitle?: string;
  readonly letter: string;
}

/** Резюме кандидата: одобренное вместе с письмом или собранное под вакансию. */
export interface AutoApplyResume {
  readonly kind: 'targeted' | 'master' | 'general';
  readonly versionId: string | null;
  readonly documentId: string;
  readonly snapshotAt: string;
}

export interface LinkedinAutoApplyTask {
  readonly taskId: string;
  readonly platform: 'linkedin';
  /** Вакансия в кабинете: по ней приложение берёт ответы анкеты и файл резюме. */
  readonly vacancyId: string;
  readonly jobId: string;
  readonly resume: AutoApplyResume;
}

/** Отклик через форму работодателя: её приложение заполняет в своём окне. */
export interface SiteAutoApplyTask {
  readonly taskId: string;
  readonly platform: 'site';
  readonly vacancyId: string;
  readonly applicationId: string;
  /** Адрес формы узнанной площадки: Greenhouse, Ashby, Lever и другие. */
  readonly url: string;
  readonly company: string;
  readonly letter: string;
  /** Письмо одобрил кандидат: под ним верность сведений подтверждает поручение. */
  readonly isLetterFactual?: true;
  readonly resume: AutoApplyResume;
}

/** Один отклик, который приложение отправляет в окне площадки. Сервер на площадку не ходит. */
export type AutoApplyTask = HhAutoApplyTask | LinkedinAutoApplyTask | SiteAutoApplyTask;

export type AutoApplyPlatform = AutoApplyTask['platform'];

export interface AutoApplyClaim {
  readonly task: AutoApplyTask | null;
  /** Номер выдачи: тот же отклик могут выдать снова, и исход прежней выдачи к новой не относится. */
  readonly claimId?: string;
  /** Когда спросить снова; `null` — сервер не знает, приложение спрашивает в своём темпе. */
  readonly nextCheckAt: string | null;
  /** B982: резюме hh.ru прочитано давно: приложение читает его заново, и отклик идёт следующей выдачей. */
  readonly staleHhResume?: HhResumeSummary;
}

export interface AutoApplyResult {
  readonly outcome: HhApplyOutcome;
  readonly failureCode?: string;
  /** Приложение точно не нажимало отправку: такой отклик не считается ушедшим. */
  readonly submitted?: false;
}

/** Исход вместе с номером выдачи, к которой он относится. */
export type AutoApplyReport = AutoApplyResult & { readonly claimId?: string };

/** Прочитать на площадке, есть ли отклик. Ничего не отправляет: здесь нет ни письма, ни резюме. */
export interface AutoApplyCheckTask {
  readonly taskId: string;
  readonly platform: 'hh' | 'linkedin';
  /** Номер вакансии hh.ru или LinkedIn. */
  readonly postingId: string;
  readonly checkId: string;
}

/**
 * `not_sent` — страница загружена, кандидат вошёл, отклика нет; `busy` — площадку не открывали;
 * всё остальное — `unclear`.
 */
export const AUTO_CHECK_SEEN = ['sent', 'not_sent', 'unclear', 'busy'] as const;

export interface AutoApplyCheckResult {
  readonly seen: (typeof AUTO_CHECK_SEEN)[number];
  readonly failureCode?: string;
}

export type AutoApplyCheckReport = AutoApplyCheckResult & { readonly checkId: string };

/** Отклик, который не подтвердился или не ушёл; остальные отклики идут дальше. */
export interface AutoApplyUnconfirmed {
  readonly taskId: string;
  readonly code: string;
  readonly platform: AutoApplyPlatform;
  readonly company: string;
  readonly applicationId: string | null;
}

/** Почему отправка стоит и что показать кандидату. */
export interface AutoApplyStop {
  readonly code: string;
  /** Площадка отклика, на котором встали. */
  readonly platform?: AutoApplyPlatform;
  readonly company: string | null;
  readonly applicationId: string | null;
}

/** Письма, которые не уйдут без «Одобрить»; показывается самое раннее. */
export interface AutoApplyWaiting {
  readonly count: number;
  readonly company: string;
  readonly applicationId: string;
  /** B1012: фраза письма, которой нет в профиле: из-за неё письмо само не ушло. */
  readonly missingFact?: string;
}

/** B1012: отклики, которым не хватает ответов из «Настроить». */
export interface AutoApplyAwaiting {
  readonly count: number;
  readonly keys: readonly FormAnswerKey[];
}

export interface AutoApplyState {
  readonly stop: AutoApplyStop | null;
  readonly unconfirmed: AutoApplyUnconfirmed | null;
  readonly waiting: AutoApplyWaiting | null;
  readonly unanswered: number;
  /** Столько одобренных откликов ждёт приложение, которое давно не открывали; `0` — ждать нечего. */
  readonly waitingForApp: number;
  /** Вакансии пропускаются: кандидат не назвал страны, где вправе работать. */
  readonly needsWorkCountries?: boolean;
  readonly awaiting?: AutoApplyAwaiting;
  /** Ответ про SMS, который кандидат уже дал в анкете: им начинается вопрос в «Настроить». */
  readonly recalledSms?: boolean;
}

/**
 * Не отправлено из-за самой вакансии: вопросы без ответа, согласие или переезд решает кандидат.
 * Уходит из очереди только этот отклик, следующие идут дальше.
 */
export const AUTO_APPLY_FOR_CANDIDATE: ReadonlySet<string> = new Set([
  'questionnaire_required',
  'consent_required',
  'relocation_warning',
  // Сайт работодателя ответил, что форму не принял.
  'form_rejected',
]);

/**
 * B922: перед отправкой сайт просит проверку или сам ждёт нажатия человека. Проверку проходит кандидат:
 * из автооткликов выходит только этот отклик и встаёт в его очередь.
 */
export const SITE_CHECK = 'form_captcha';

/** B1012: форме нужны ответы, которых кандидат ещё не дал в «Настроить»: отклик ждёт их в очереди. */
export const FORM_ANSWERS_NEEDED = 'form_answers_needed';

/** B979: сайт работодателя не открылся: отказ, обрыв или таймаут. О вакансии это ничего не говорит. */
export const SITE_NOT_OPENED = 'site_not_opened';

/** Проверка показала: отклика на площадке нет. */
export const AUTO_APPLY_CHECKED_NOT_SENT = 'check_not_sent';

/** hh.ru принял отклик сразу, без формы: он ушёл без письма и без выбора резюме. */
export const AUTO_APPLY_WITHOUT_LETTER = 'sent_without_letter';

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
  // hh.ru видит VPN и вместо страницы вакансии показывает проверку.
  'hh_vpn_check',
  // Команда приложения отклонила запрос до открытия страницы.
  'letter_invalid',
  'resume_title_invalid',
  AUTO_APPLY_CHECKED_NOT_SENT,
]);
