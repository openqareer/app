import { BILLING_PLANS } from './billingPlans';
import type { PaidPlanId } from './robokassaGateway';

const DAY_MS = 24 * 60 * 60_000;

/** Действующая оплаченная подписка на момент новой покупки. */
export interface PaidTerm {
  readonly planId: PaidPlanId;
  readonly endsAt: string;
}

/**
 * С какого момента отсчитывать месяц новой покупки (не автопродления). Тот же тариф — с конца
 * оплаченного срока. Более дорогой — остаток старого пересчитывается по цене и округляется
 * в пользу человека до целых суток.
 */
export function purchaseBase(planId: PaidPlanId, current: PaidTerm | null, paidAt: string): string {
  const paid = Date.parse(paidAt);
  const left = current ? Date.parse(current.endsAt) - paid : 0;
  if (!current || left <= 0) return paidAt;
  const price = BILLING_PLANS[planId].amountKopecks;
  const oldPrice = BILLING_PLANS[current.planId].amountKopecks;
  if (price <= oldPrice) return current.endsAt;
  const days = Math.ceil((left * oldPrice) / price / DAY_MS);
  return new Date(paid + days * DAY_MS).toISOString();
}
