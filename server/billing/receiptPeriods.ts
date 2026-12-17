import { BILLING_PLANS } from './billingPlans';
import { purchaseBase, type PaidTerm } from './planCredit';
import type { BillingInvoice } from './sqliteBillingRepository';

export interface ReceiptPeriod {
  readonly start: string;
  readonly end: string;
}

type PaidInvoice = Pick<
  BillingInvoice,
  'invoiceId' | 'paidAt' | 'planId' | 'renewalPeriodEnd' | 'recurringParentInvoiceId' | 'priceCurrency'
>;

export function addCalendarMonth(isoDate: string): string {
  const date = new Date(isoDate);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString();
}

/**
 * Месяц, купленный каждым счётом. Период не хранится, но срок подписки пишет только оплата,
 * поэтому он восстанавливается по цепочке оплаченных счетов тем же правилом, что при оплате.
 */
export function receiptPeriods(invoices: readonly PaidInvoice[]): ReadonlyMap<number, ReceiptPeriod> {
  const periods = new Map<number, ReceiptPeriod>();
  const chain = invoices
    .flatMap((invoice) => (invoice.paidAt ? [{ ...invoice, paidAt: invoice.paidAt }] : []))
    .sort((a, b) => Date.parse(a.paidAt) - Date.parse(b.paidAt) || a.invoiceId - b.invoiceId);
  let term: PaidTerm | null = null;
  for (const invoice of chain) {
    const period = periodOf(invoice, term);
    periods.set(invoice.invoiceId, period);
    // Вторая, более дешёвая оплата действующий тариф не меняет — и следующие сроки от неё не считаются.
    if (!isCheaperWhileActive(invoice, term)) term = { planId: invoice.planId, endsAt: period.end, currency: invoice.priceCurrency };
  }
  return periods;
}

type DatedInvoice = PaidInvoice & { readonly paidAt: string };

const isCheaperWhileActive = (invoice: DatedInvoice, term: PaidTerm | null): boolean =>
  term !== null &&
  Date.parse(term.endsAt) > Date.parse(invoice.paidAt) &&
  BILLING_PLANS[invoice.planId].amountKopecks < BILLING_PLANS[term.planId].amountKopecks;

function periodOf(invoice: DatedInvoice, term: PaidTerm | null): ReceiptPeriod {
  const later = (from: string | null) =>
    from && Date.parse(from) > Date.parse(invoice.paidAt) ? from : invoice.paidAt;
  if (invoice.recurringParentInvoiceId !== null) {
    // Если срок уже сдвинула ручная оплата, лишнее списание покупает месяц после него (B882).
    const moved = term && invoice.renewalPeriodEnd && term.endsAt > invoice.renewalPeriodEnd;
    const start = later(moved ? term.endsAt : invoice.renewalPeriodEnd);
    return { start, end: addCalendarMonth(start) };
  }
  const base = purchaseBase(invoice.planId, term, invoice.paidAt);
  // При повышении остаток пересчитан внутрь нового тарифа: его период идёт с дня оплаты.
  const upgraded = term !== null && base !== term.endsAt && base !== invoice.paidAt;
  return { start: upgraded ? invoice.paidAt : later(base), end: addCalendarMonth(base) };
}
