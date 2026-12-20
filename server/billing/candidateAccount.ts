import { calendarMonthPeriod, QUOTA_ENFORCED_TEST_USERNAMES, QUOTA_EXEMPT_USERNAMES, type QuotaPeriod } from './tariffQuotas';
import type { BillingSubscription } from './sqliteBillingRepository';

/**
 * Аккаунт, которому принадлежит кандидат: всё, что квотам, лестнице и воротам модели нужно знать
 * о пользователе и деньгах. Читается там же, где пользователи (SQLite или PostgreSQL), а счётчики
 * расхода остаются на SQLite и получают этот ответ значением.
 */
export interface CandidateAccount {
  readonly userId: string;
  readonly username: string;
  readonly plan: 'free' | 'basic' | 'pro' | 'max';
  /** Max и служебные аккаунты: счётчик квот не ведётся. */
  readonly unlimited: boolean;
  /** Служебный или тестовый аккаунт: лестница его не трогает (у Max защита от автоматизации остаётся). */
  readonly exempt: boolean;
  /** Модель кандидату доступна: оплата, пробный Pro или служебный аккаунт. */
  readonly llmAccess: boolean;
  readonly period: QuotaPeriod;
  readonly calendarMonth: boolean;
}

export interface CandidateAccountFacts {
  readonly userId: string;
  readonly username: string;
  readonly isTest: boolean;
  readonly plan: CandidateAccount['plan'];
  readonly subscription: BillingSubscription | null;
  readonly llmAccess: boolean;
  readonly now: string;
}

export function buildCandidateAccount(facts: CandidateAccountFacts): CandidateAccount {
  const exempt =
    (facts.isTest && !QUOTA_ENFORCED_TEST_USERNAMES.has(facts.username)) || QUOTA_EXEMPT_USERNAMES.has(facts.username);
  return {
    userId: facts.userId,
    username: facts.username,
    plan: facts.plan,
    unlimited: facts.plan === 'max' || exempt,
    exempt,
    llmAccess: facts.llmAccess || QUOTA_EXEMPT_USERNAMES.has(facts.username),
    period: facts.subscription
      ? { startedAt: facts.subscription.currentPeriodStartedAt, endsAt: facts.subscription.currentPeriodEndsAt }
      : calendarMonthPeriod(facts.now),
    calendarMonth: !facts.subscription,
  };
}
