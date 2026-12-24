import type { PriceCurrency } from '../../../shared/tariffPrices';
import { apiFetch, readData } from '../coach/apiClient';
import { setDisplayCurrency } from '../tariffs/priceCurrency';

export type CandidateBillingPlanId = 'basic' | 'pro' | 'max';
export type CandidateCurrentPlanId = 'free' | CandidateBillingPlanId;

export interface CandidateBillingPlan {
  readonly id: CandidateBillingPlanId;
  readonly name: string;
  readonly amountKopecks: number;
  readonly currency: 'RUB';
  /** Что видит человек: валюта аккаунта; старый сервер поля не отдаёт. */
  readonly priceCurrency?: PriceCurrency;
  readonly priceMinor?: number;
  readonly interval: 'month';
}

export interface CandidateBillingSubscription {
  readonly status: 'active' | 'past_due' | 'canceled' | 'expired';
  readonly currentPeriodEndsAt: string;
  readonly nextChargeAt: string | null;
  readonly autoRenew: boolean;
  /** Старый сервер полей не отдаёт. */
  readonly planId?: CandidateBillingPlanId;
  readonly renewalPrice?: { readonly priceCurrency: PriceCurrency; readonly priceMinor: number } | null;
}

export interface CandidateBillingSummary {
  /** Робокасса одобрила повторные списания; без этого автопродление не предлагается. */
  readonly recurringApproved?: boolean;
  readonly currentPlan: CandidateCurrentPlanId;
  readonly priceCurrency?: PriceCurrency;
  readonly subscription: CandidateBillingSubscription | null;
  readonly plans: readonly CandidateBillingPlan[];
}

export interface CandidateBillingReceipt {
  readonly invoiceId: number;
  readonly planId: CandidateBillingPlanId;
  readonly amountKopecks: number;
  readonly currency: 'RUB';
  readonly priceCurrency?: PriceCurrency;
  readonly priceMinor?: number;
  readonly paidAt: string | null;
  readonly paymentMethod: string | null;
  readonly receiptUrl: string | null;
  readonly receiptStatus: string | null;
  readonly fiscalDocumentNumber: string | null;
  readonly fiscalDate: string | null;
  /** Оплаченный месяц; старый сервер поле не отдаёт. */
  readonly periodStart?: string | null;
  readonly periodEnd?: string | null;
}

export interface CandidateBillingReceiptPage {
  readonly receipts: readonly CandidateBillingReceipt[];
  readonly nextCursor: string | null;
}

export interface CandidateBillingCancellation {
  readonly planId: CandidateBillingPlanId;
  readonly status: CandidateBillingSubscription['status'];
  readonly currentPeriodEndsAt: string;
  readonly nextChargeAt: null;
  readonly autoRenew: false;
  readonly cancellationEventId: string | null;
}

export async function getCandidateBillingSummary(): Promise<CandidateBillingSummary> {
  const summary = await readData<CandidateBillingSummary>(
    await apiFetch('/api/v1/candidate/billing'),
  );
  if (summary.priceCurrency) setDisplayCurrency(summary.priceCurrency);
  return summary;
}

export async function getCandidateBillingReceipts(
  input: {
    readonly cursor?: string;
    readonly limit?: number;
    readonly signal?: AbortSignal;
  } = {},
): Promise<CandidateBillingReceiptPage> {
  const query = new URLSearchParams();
  if (input.cursor) query.set('cursor', input.cursor);
  query.set('limit', String(input.limit ?? 20));
  const url = `/api/v1/candidate/billing/receipts?${query.toString()}`;
  const response = input.signal
    ? await apiFetch(url, { signal: input.signal })
    : await apiFetch(url);
  const receipts = await readData<CandidateBillingReceipt[]>(response.clone());
  const envelope: unknown = await response.json();
  const nextCursor = readNextCursor(envelope);
  return { receipts, nextCursor };
}

export async function cancelCandidateBillingRenewal(): Promise<CandidateBillingCancellation> {
  return readData<CandidateBillingCancellation>(
    await apiFetch('/api/v1/candidate/billing/subscription/cancel-renewal', { method: 'POST' }),
  );
}

function readNextCursor(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('meta' in value)) return null;
  const meta = value.meta;
  if (typeof meta !== 'object' || meta === null || !('nextCursor' in meta)) return null;
  return typeof meta.nextCursor === 'string' ? meta.nextCursor : null;
}
