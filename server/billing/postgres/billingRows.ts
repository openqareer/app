import type { BillingInvoice, BillingSubscription } from '../sqliteBillingRepository';
import type { PaidPlanId } from '../robokassaGateway';

export interface InvoiceRow {
  invoice_id: number;
  user_id: string | null;
  plan_id: PaidPlanId;
  amount_kopecks: number;
  idempotency_key: string;
  status: BillingInvoice['status'];
  auto_renew_opt_in: number;
  payment_url: string | null;
  payment_method: string | null;
  test_mode: number;
  recurring_parent_invoice_id: number | null;
  renewal_period_end: string | null;
  receipt_url: string | null;
  receipt_status: string | null;
  fiscal_document_number: string | null;
  fiscal_date: string | null;
  created_at: string;
  paid_at: string | null;
  updated_at: string;
  price_currency: BillingInvoice['priceCurrency'];
  price_minor: number | null;
  fx_rate: number | null;
  fx_rate_date: string | null;
  legal_version: string | null;
}

export interface SubscriptionRow {
  user_id: string;
  plan_id: PaidPlanId;
  status: BillingSubscription['status'];
  current_period_started_at: string;
  current_period_ends_at: string;
  next_charge_at: string | null;
  auto_renew: number;
  parent_invoice_id: number;
  last_invoice_id: number;
  last_failure_code: string | null;
  cancellation_event_id: string | null;
}

export const toInvoice = (row: InvoiceRow): BillingInvoice => ({
  invoiceId: row.invoice_id,
  userId: row.user_id,
  planId: row.plan_id,
  amountKopecks: row.amount_kopecks,
  priceCurrency: row.price_currency,
  priceMinor: row.price_minor ?? row.amount_kopecks,
  fxRate: row.fx_rate,
  fxRateDate: row.fx_rate_date,
  legalVersion: row.legal_version,
  idempotencyKey: row.idempotency_key,
  status: row.status,
  autoRenewOptIn: row.auto_renew_opt_in === 1,
  paymentUrl: row.payment_url,
  paymentMethod: row.payment_method,
  testMode: row.test_mode === 1,
  recurringParentInvoiceId: row.recurring_parent_invoice_id,
  renewalPeriodEnd: row.renewal_period_end,
  receiptUrl: row.receipt_url,
  receiptStatus: row.receipt_status,
  fiscalDocumentNumber: row.fiscal_document_number,
  fiscalDate: row.fiscal_date,
  createdAt: row.created_at,
  paidAt: row.paid_at,
  updatedAt: row.updated_at,
});

export const toSubscription = (row: SubscriptionRow): BillingSubscription => ({
  userId: row.user_id,
  planId: row.plan_id,
  status: row.status,
  currentPeriodStartedAt: row.current_period_started_at,
  currentPeriodEndsAt: row.current_period_ends_at,
  nextChargeAt: row.next_charge_at,
  autoRenew: row.auto_renew === 1,
  parentInvoiceId: row.parent_invoice_id,
  lastInvoiceId: row.last_invoice_id,
  lastFailureCode: row.last_failure_code,
  cancellationEventId: row.cancellation_event_id,
});
