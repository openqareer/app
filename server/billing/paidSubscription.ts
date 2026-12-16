import { BILLING_PLANS } from './billingPlans';
import { purchaseBase } from './planCredit';
import { addCalendarMonth } from './receiptPeriods';
import type { PriceCurrency } from '../../shared/tariffPrices';
import type { PaidPlanId } from './robokassaGateway';
import type { BillingInvoice, BillingSubscription } from './sqliteBillingRepository';

/** Из двух оплаченных тарифов действует старший по цене: вторая дешёвая оплата его не понижает. */
export const isCheaperPlan = (paid: PaidPlanId, current: PaidPlanId): boolean =>
  BILLING_PLANS[paid].amountKopecks < BILLING_PLANS[current].amountKopecks;

/** Поля подписки после подтверждённой оплаты. */
export interface PaidSubscriptionState {
  readonly planId: BillingSubscription['planId'];
  readonly periodStartedAt: string;
  readonly periodEndsAt: string;
  readonly nextChargeAt: string | null;
  readonly autoRenew: boolean;
  readonly parentInvoiceId: number;
  /** Подписка та же: отметки об отмене и неудачном списании остаются. */
  readonly keepsNotes?: boolean;
}

/**
 * Одно правило срока на обе базы (B859): продление считается от конца оплаченного периода,
 * новая покупка — по `purchaseBase` (при повышении остаток пересчитан по цене), начинается сегодня.
 */
export function paidSubscriptionState(
  invoice: BillingInvoice,
  current: Pick<CurrentSubscription, 'planId' | 'currentPeriodEndsAt' | 'autoRenew' | 'parentInvoiceId' | 'currency'> | null,
  paidAt: string,
): PaidSubscriptionState {
  const isRenewal = invoice.recurringParentInvoiceId !== null;
  const term = current
    ? { planId: current.planId, endsAt: current.currentPeriodEndsAt, currency: current.currency }
    : null;
  const rolloverBase =
    current && isRenewal
      ? Math.max(Date.parse(paidAt), Date.parse(invoice.renewalPeriodEnd ?? paidAt))
      : Date.parse(purchaseBase(invoice.planId, term, paidAt));
  const periodStartedAt = current && isRenewal ? new Date(rolloverBase).toISOString() : paidAt;
  const periodEndsAt = addCalendarMonth(new Date(rolloverBase).toISOString());
  const autoRenew = current && isRenewal ? current.autoRenew : invoice.autoRenewOptIn;
  return {
    planId: invoice.planId,
    periodStartedAt,
    periodEndsAt,
    nextChargeAt: autoRenew ? periodEndsAt : null,
    autoRenew,
    parentInvoiceId: current && isRenewal ? current.parentInvoiceId : invoice.invoiceId,
  };
}

export interface PaymentEffect {
  /** Оплата, которой подписка уже не ждала: её разбирают руками. */
  readonly overlap: boolean;
  /** Новое состояние подписки; `null` — не меняется. */
  readonly next: PaidSubscriptionState | null;
}

/** `currency` — валюта, в которой человек видел цену действующего срока (B881). */
type CurrentSubscription = Pick<
  BillingSubscription,
  'planId' | 'currentPeriodStartedAt' | 'currentPeriodEndsAt' | 'autoRenew' | 'parentInvoiceId'
> & { readonly currency: PriceCurrency };

/** Что делает с подпиской подтверждённая оплата. `boughtSince` — пока счёт ждал, тариф оплатили другим. */
export function paymentEffect(
  invoice: BillingInvoice,
  current: CurrentSubscription | null,
  paidAt: string,
  boughtSince: boolean,
): PaymentEffect {
  const isRenewal = invoice.recurringParentInvoiceId !== null;
  // B882: списание по подписке, которую уже заменила новая покупка.
  const stale = isRenewal && current !== null && current.parentInvoiceId !== invoice.recurringParentInvoiceId;
  const overlap = stale || (!isRenewal && boughtSince);
  const cheaper =
    overlap && current !== null && current.currentPeriodEndsAt > paidAt && isCheaperPlan(invoice.planId, current.planId);
  if (stale && current?.planId === invoice.planId) return { overlap, next: extraMonth(current, paidAt) };
  if (cheaper) return { overlap, next: null };
  const next = paidSubscriptionState(invoice, current, paidAt);
  // Согласие на списания давали на прежнюю подписку: на другой тариф его не переносим.
  return { overlap, next: stale ? { ...next, autoRenew: false, nextChargeAt: null } : next };
}

/** Лишняя оплата того же тарифа: ещё месяц к концу срока, подписка и её автопродление прежние. */
function extraMonth(current: CurrentSubscription, paidAt: string): PaidSubscriptionState {
  const from = current.currentPeriodEndsAt > paidAt ? current.currentPeriodEndsAt : paidAt;
  const periodEndsAt = addCalendarMonth(from);
  return {
    planId: current.planId,
    periodStartedAt: current.currentPeriodStartedAt,
    periodEndsAt,
    nextChargeAt: current.autoRenew ? periodEndsAt : null,
    autoRenew: current.autoRenew,
    parentInvoiceId: current.parentInvoiceId,
    keepsNotes: true,
  };
}
