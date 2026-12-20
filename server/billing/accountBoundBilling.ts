import type { DatabaseSync } from 'node:sqlite';
import { readApplicationPeriod, type ApplicationPeriod } from './applicationPeriod';
import type { CandidateAccount } from './candidateAccount';
import { countDialogsInMonth } from './consultationDialogs';
import { ConsultationRepository } from './consultationRepository';
import { LadderRepository } from './ladderRepository';
import {
  calendarMonthPeriod, consumeQuotaUnit, readQuotaSummary, releaseQuotaUnit,
  type QuotaConsumeResult, type QuotaKey, type QuotaPeriod, type QuotaSummary,
} from './tariffQuotas';

interface QuotaAccountView {
  readonly plan: CandidateAccount['plan'];
  readonly unlimited: boolean;
  readonly exempt: boolean;
  readonly period: QuotaPeriod;
  readonly calendarMonth: boolean;
}

/** Кандидат без аккаунта считается Free на календарный месяц; так же читает его SQLite. */
function quotaAccountOf(known: CandidateAccount | null, now: string): QuotaAccountView {
  if (!known) {
    return { plan: 'free', unlimited: false, exempt: false, period: calendarMonthPeriod(now), calendarMonth: true };
  }
  return {
    plan: known.plan, unlimited: known.unlimited, exempt: known.exempt,
    period: known.period, calendarMonth: known.calendarMonth,
  };
}

/**
 * Квоты, лестница и консультации на тарифе, который вызывающий уже прочитал: из SQLite или из
 * PostgreSQL. Тариф тут не читается ни разу; счётчики остаются на SQLite, и списание идёт в его
 * одной транзакции, поэтому два одновременных запроса не спишут одну единицу дважды.
 */
export class AccountBoundBilling {
  readonly ladder: LadderRepository;
  readonly consultation: ConsultationRepository;

  constructor(private readonly database: DatabaseSync, private readonly known: CandidateAccount | null) {
    const ladderAccount = (_candidateId: string, now: string) => {
      const account = quotaAccountOf(known, now);
      return { plan: account.plan, unlimited: account.exempt, period: account.period };
    };
    this.ladder = new LadderRepository(database, ladderAccount);
    this.consultation = new ConsultationRepository(database, ladderAccount);
  }

  getQuotaSummary(candidateId: string, now: string): QuotaSummary {
    return readQuotaSummary(this.database, candidateId, quotaAccountOf(this.known, now), {
      coach_turns: countDialogsInMonth(this.database, candidateId, now),
    });
  }

  getApplicationPeriod(candidateId: string, now: string): ApplicationPeriod {
    const { period, calendarMonth } = quotaAccountOf(this.known, now);
    return readApplicationPeriod(this.database, candidateId, period, calendarMonth);
  }

  consumeQuota(candidateId: string, key: QuotaKey, unitKey: string, now: string): QuotaConsumeResult {
    return consumeQuotaUnit(this.database, candidateId, quotaAccountOf(this.known, now), key, unitKey, now);
  }

  releaseQuota(candidateId: string, key: QuotaKey, unitKey: string): boolean {
    return releaseQuotaUnit(this.database, candidateId, key, unitKey);
  }
}
