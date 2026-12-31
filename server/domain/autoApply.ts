import { createHash } from 'node:crypto';
import type { ApplicationStage } from '../../shared/applicationStage';
import { wasSent } from '../../shared/applicationSent';
import { AUTO_APPLY_FOR_CANDIDATE, AUTO_APPLY_NOT_SENT, FORM_ANSWERS_NEEDED, SITE_CHECK, SITE_NOT_OPENED } from '../../shared/autoApply';
import type { HhApplyOutcome } from '../../shared/hhCandidateSession';
import { DEFAULT_MINIMUM_MATCH_PERCENT, companyStopKey } from './candidateAutomation';

/** B922: правила автооткликов кандидата, общие для выдачи задания и наполнения очереди. */

/** «Подходит» в списке вакансий начинается с 60 %: ниже отклик сам не уходит. */
export const AUTO_APPLY_DEFAULT_MINIMUM_FIT = 60;
const COMPANY_COOLDOWN_MS = 14 * 86_400_000;
const AUTO_ATTEMPT_PREFIX = 'auto:';
/** Приложение молчит дольше — его закрыли посреди отклика: исход неизвестен, сам он не повторяется. */
export const AUTO_APPLY_STALE_MS = 15 * 60_000;

/** Роли правила одним ключом: первое письмо каждого правила кандидат одобряет сам. */
export function autoApplyRuleKey(roles: readonly string[]): string {
  const normalized = roles
    .map((role) => role.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('ru'))
    .sort();
  return createHash('sha256').update(JSON.stringify(normalized)).digest('hex').slice(0, 16);
}

/** В новом листе порога нет: записанное по умолчанию значение кандидат не выбирал. */
export function autoApplyMinimumFit(minimumMatchPercent: number): number {
  return minimumMatchPercent === DEFAULT_MINIMUM_MATCH_PERCENT
    ? AUTO_APPLY_DEFAULT_MINIMUM_FIT
    : minimumMatchPercent;
}

export interface SentCard {
  readonly stage: ApplicationStage;
  readonly appliedAt?: string | null;
  readonly vacancy?: { readonly company?: string } | null;
}

export interface AttemptEntry {
  readonly company: string;
  readonly attempted: boolean;
  readonly occurredAt: string;
}

/** Компании, куда за 14 дней уже откликались или пробовали: сам туда второй отклик не уходит. */
export function contactedCompanyKeys(
  applications: readonly SentCard[],
  journal: readonly AttemptEntry[],
  now: Date,
): ReadonlySet<string> {
  const since = now.getTime() - COMPANY_COOLDOWN_MS;
  const recent = (at: string | null | undefined) => Boolean(at) && Date.parse(at!) >= since;
  const companies = [
    ...applications
      .filter((card) => wasSent(card) && recent(card.appliedAt))
      .map((card) => card.vacancy?.company ?? ''),
    ...journal.filter((entry) => entry.attempted && recent(entry.occurredAt)).map((entry) => entry.company),
  ];
  return new Set(companies.flatMap((company) => companyStopKey(company) ?? []));
}

/** Сколько автооткликов подряд без ответа после последнего, на который ответили. */
export function unansweredAutoApplies(
  applications: readonly { readonly id: string; readonly stage: ApplicationStage; readonly appliedAt?: string | null }[],
  autoIds: ReadonlySet<string>,
): number {
  const sent = applications
    .filter((card) => autoIds.has(card.id) && card.appliedAt)
    .sort((left, right) => right.appliedAt!.localeCompare(left.appliedAt!));
  const answered = sent.findIndex((card) => card.stage !== 'applied');
  return answered === -1 ? sent.length : answered;
}

export type SettledOutcome =
  | { readonly kind: 'delivered' }
  | { readonly kind: 'released' }
  /** Сайт работодателя не открылся: отклик ждёт в очереди, его площадка отдыхает. */
  | { readonly kind: 'unopened'; readonly code: string }
  /** B1012: форме нужны ответы из «Настроить»: отклик ждёт их в очереди, площадка не стоит. */
  | { readonly kind: 'awaiting'; readonly code: string }
  /** Не отправлено, нужен шаг кандидата: отклик ждёт его в очереди. */
  | { readonly kind: 'blocked'; readonly code: string }
  | { readonly kind: 'dropped'; readonly code: string }
  /** Не отправлено: этот отклик отдаётся кандидату, очередь идёт дальше. */
  | { readonly kind: 'skipped'; readonly code: string }
  | { readonly kind: 'failed'; readonly code: string }
  | { readonly kind: 'attempted'; readonly code: string };

/** Отклик не нужен: очередь идёт дальше. */
const DROPPED: ReadonlySet<string> = new Set(['already_applied', 'vacancy_closed', 'external_apply']);
/** Окно занято или площадка не открылась: тот же отклик уйдёт позже. */
const RELEASED: ReadonlySet<string> = new Set(['apply_running', 'not_started']);
/** Шаг кандидата, после которого уйдёт этот же отклик. */
const BLOCKED: ReadonlySet<string> = new Set(['not_signed_in', 'captcha', 'not_english', 'hh_vpn_check']);

/**
 * B979: вместо формы сайт показал отказ, другую страницу или не загрузился, до отправки не дошло. Из очереди
 * выходит только этот отклик; площадка, которая отказала несколько раз подряд, ждёт до завтра.
 */
export const SITE_REFUSED: ReadonlySet<string> = new Set(['form_unknown', 'form_not_opened', 'form_not_filled']);

/** Площадка ждёт шага кандидата, даже если исход самого отклика неизвестен. */
export const needsCandidateStep = (code: string): boolean => BLOCKED.has(code);

/**
 * Всё, чего мы не знаем точно, считается «могло уйти»: само не повторяется никогда. `submitted: false`
 * — приложение само видело, что до отправки не дошло.
 */
export function settledOutcome(
  outcome: HhApplyOutcome,
  failureCode: string | null,
  submitted?: false,
): SettledOutcome {
  if (outcome === 'sent' || outcome === 'questionnaire') return { kind: 'delivered' };
  const code = failureCode ?? 'no_confirmation';
  if (RELEASED.has(code)) return { kind: 'released' };
  if (DROPPED.has(code)) return { kind: 'dropped', code };
  if (AUTO_APPLY_FOR_CANDIDATE.has(code)) return { kind: 'skipped', code };
  if (submitted === false && code === FORM_ANSWERS_NEEDED) return { kind: 'awaiting', code };
  if (submitted === false && code === SITE_NOT_OPENED) return { kind: 'unopened', code };
  if (submitted === false && (code === SITE_CHECK || SITE_REFUSED.has(code))) return { kind: 'skipped', code };
  if (submitted === false) return { kind: BLOCKED.has(code) ? 'blocked' : 'failed', code };
  return { kind: AUTO_APPLY_NOT_SENT.has(code) ? 'failed' : 'attempted', code };
}

/** Прежняя попытка с этой вакансией, после которой отклик мог уже уйти. */
export function mayHaveSent(attempt: {
  readonly outcome: HhApplyOutcome | null;
  readonly failureCode: string | null;
}): boolean {
  if (attempt.outcome === null) return true;
  const { kind } = settledOutcome(attempt.outcome, attempt.failureCode);
  return kind === 'delivered' || kind === 'attempted';
}

/** Попытка автоотклика в общем учёте hh.ru: её номер выводится из номера в очереди. */
export function autoAttemptId(queueItemId: string): string {
  return AUTO_ATTEMPT_PREFIX + queueItemId;
}

export function isAutoAttempt(attemptId: string): boolean {
  return attemptId.startsWith(AUTO_ATTEMPT_PREFIX);
}
