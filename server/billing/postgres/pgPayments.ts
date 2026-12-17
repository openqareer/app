import { randomUUID } from 'node:crypto';
import { LEGAL_PACK_VERSION_ID } from '../../../shared/legalRegistry';
import type { PriceCurrency } from '../../../shared/tariffPrices';
import type { PgParam, PgPool, PgSession } from '../../data/postgres/pgPool';
import type { CheckoutInput, CheckoutReservation, PaymentInput, RenewalInput } from '../billingStore';
import { type PaidSubscriptionState, paymentEffect } from '../paidSubscription';
import type { PriceQuote } from '../regionalPricing';
import {
  type ApplyPaymentResult,
  type BillingInvoice,
  OPEN_CHECKOUT_MS,
  type ReserveRenewalResult,
  rublePrice,
} from '../sqliteBillingRepository';
import { type InvoiceRow, type SubscriptionRow, toInvoice, toSubscription } from './billingRows';
import { readSubscription } from './pgPlanReads';

/**
 * Все изменения денег одного пользователя идут по очереди: сначала замок его строки, потом счета.
 * Двум узлам не создать два счёта и не продлить подписку дважды.
 */
export async function lockUser(tx: PgSession, userId: string): Promise<void> {
  await tx.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
}

export async function readInvoice(db: PgSession, invoiceId: number, lock = false): Promise<BillingInvoice | null> {
  const [row] = await db.query<InvoiceRow>(
    `SELECT * FROM billing_invoices WHERE invoice_id = $1${lock ? ' FOR UPDATE' : ''}`,
    [invoiceId],
  );
  return row ? toInvoice(row) : null;
}

/** То же правило, что `openPayment` в SQLite. */
export async function readOpenPayment(db: PgSession, userId: string, now: string): Promise<BillingInvoice | null> {
  const [row] = await db.query<InvoiceRow>(
    `SELECT * FROM billing_invoices
     WHERE user_id = $1 AND (status = 'processing'
       OR (status = 'pending' AND (recurring_parent_invoice_id IS NOT NULL OR created_at > $2)))
     ORDER BY invoice_id DESC LIMIT 1`,
    [userId, new Date(Date.parse(now) - OPEN_CHECKOUT_MS).toISOString()],
  );
  return row ? toInvoice(row) : null;
}

/** Пока этот счёт лежал неоплаченным, действующую подписку уже оплатили другим. */
async function paidSince(
  tx: PgSession,
  invoice: BillingInvoice,
  subscription: SubscriptionRow | undefined,
  paidAt: string,
): Promise<boolean> {
  if (!subscription || subscription.current_period_ends_at <= paidAt) return false;
  const last = await readInvoice(tx, subscription.last_invoice_id);
  return Boolean(last?.paidAt && last.paidAt > invoice.createdAt);
}

export async function insertEvent(
  tx: PgSession,
  event: { userId: string; actorUserId: string | null; type: string; invoiceId: number | null; at: string; detail: string },
): Promise<string> {
  const eventId = randomUUID();
  await tx.query(
    `INSERT INTO billing_events (event_id, user_id, actor_user_id, event_type, invoice_id, occurred_at, detail_code)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [eventId, event.userId, event.actorUserId, event.type, event.invoiceId, event.at, event.detail],
  );
  return eventId;
}

async function insertInvoice(tx: PgSession, columns: Readonly<Record<string, PgParam>>): Promise<BillingInvoice> {
  const names = Object.keys(columns);
  const [row] = await tx.query<InvoiceRow>(
    `INSERT INTO billing_invoices (${names.join(', ')})
     VALUES (${names.map((_, index) => `$${index + 1}`).join(', ')}) RETURNING *`,
    Object.values(columns),
  );
  if (!row) throw new Error('billing_invoice_insert_failed');
  return toInvoice(row);
}

async function invoiceByKey(tx: PgSession, userId: string, key: string): Promise<BillingInvoice | null> {
  const [row] = await tx.query<InvoiceRow>(
    'SELECT * FROM billing_invoices WHERE user_id = $1 AND idempotency_key = $2',
    [userId, key],
  );
  return row ? toInvoice(row) : null;
}

/** Сумма уже выставленного по этому ключу счёта: повтор запроса работает и без курса. */
export async function checkoutPriceByKey(db: PgSession, userId: string, key: string): Promise<PriceQuote | null> {
  const invoice = await invoiceByKey(db, userId, key);
  if (!invoice) return null;
  const { priceCurrency: currency, priceMinor, amountKopecks, fxRate, fxRateDate } = invoice;
  return { currency, priceMinor, amountKopecks, fxRate, fxRateDate };
}

function priceColumns(input: CheckoutInput | RenewalInput): Record<string, PgParam> {
  const price = input.price ?? rublePrice(input.amountKopecks);
  return {
    price_currency: price.currency,
    price_minor: price.priceMinor,
    fx_rate: price.fxRate,
    fx_rate_date: price.fxRateDate,
  };
}

function replayOf(invoice: BillingInvoice, input: CheckoutInput): CheckoutReservation {
  const price = input.price ?? rublePrice(input.amountKopecks);
  if (
    invoice.planId !== input.planId ||
    invoice.priceCurrency !== price.currency ||
    invoice.priceMinor !== price.priceMinor ||
    invoice.autoRenewOptIn !== input.autoRenewOptIn
  ) {
    return { kind: 'conflict' };
  }
  return invoice.paymentUrl || invoice.status !== 'pending'
    ? { kind: 'existing', invoice }
    : { kind: 'in_progress', invoice };
}

export function reserveCheckout(pool: PgPool, input: CheckoutInput): Promise<CheckoutReservation> {
  return pool.transaction(async (tx) => {
    await lockUser(tx, input.userId);
    const existing = await invoiceByKey(tx, input.userId, input.idempotencyKey);
    if (existing) return replayOf(existing, input);
    if (input.refuses?.(await readSubscription(tx, input.userId, input.now))) return { kind: 'refused' as const };
    if (await readOpenPayment(tx, input.userId, input.now)) return { kind: 'unresolved' as const };
    const invoice = await insertInvoice(tx, {
      user_id: input.userId,
      plan_id: input.planId,
      amount_kopecks: input.amountKopecks,
      idempotency_key: input.idempotencyKey,
      status: 'pending',
      auto_renew_opt_in: input.autoRenewOptIn ? 1 : 0,
      test_mode: input.testMode ? 1 : 0,
      created_at: input.now,
      updated_at: input.now,
      ...priceColumns(input),
      legal_version: LEGAL_PACK_VERSION_ID,
    });
    return { kind: 'created' as const, invoice };
  });
}

export function reserveRenewal(pool: PgPool, input: RenewalInput): Promise<ReserveRenewalResult> {
  return pool.transaction(async (tx) => {
    await lockUser(tx, input.userId);
    const due = await tx.query(
      `SELECT 1 FROM billing_subscriptions
       WHERE user_id = $1 AND plan_id = $2 AND parent_invoice_id = $3 AND current_period_ends_at = $4
         AND next_charge_at <= $5 AND auto_renew = 1 AND status = 'active'`,
      [input.userId, input.planId, input.parentInvoiceId, input.periodEnd, input.now],
    );
    if (due.length === 0) return { kind: 'not_due' as const };
    // Человек прямо сейчас на странице оплаты: списание подождёт.
    const checkout = await readOpenPayment(tx, input.userId, input.now);
    if (checkout && checkout.recurringParentInvoiceId === null) return { kind: 'not_due' as const };
    const idempotencyKey = `renewal:${input.periodEnd}`;
    if (await invoiceByKey(tx, input.userId, idempotencyKey)) return { kind: 'already_reserved' as const };
    // Списание идёт под той редакцией документов, на которую соглашались.
    const parent = await readInvoice(tx, input.parentInvoiceId);
    const invoice = await insertInvoice(tx, {
      user_id: input.userId,
      plan_id: input.planId,
      amount_kopecks: input.amountKopecks,
      idempotency_key: idempotencyKey,
      status: 'pending',
      auto_renew_opt_in: 1,
      test_mode: input.testMode ? 1 : 0,
      recurring_parent_invoice_id: input.parentInvoiceId,
      renewal_period_end: input.periodEnd,
      created_at: input.now,
      updated_at: input.now,
      ...priceColumns(input),
      legal_version: parent?.legalVersion ?? null,
    });
    return { kind: 'created' as const, invoice };
  });
}

/** Замок пользователя берётся до замка счёта, тем же порядком, что и при создании счёта. */
async function lockedInvoice(tx: PgSession, invoiceId: number): Promise<BillingInvoice | null> {
  const seen = await readInvoice(tx, invoiceId);
  if (seen?.userId) await lockUser(tx, seen.userId);
  return seen ? readInvoice(tx, invoiceId, true) : null;
}

const renewalInFlight = (invoice: BillingInvoice | null): invoice is BillingInvoice & { userId: string } =>
  Boolean(
    invoice?.recurringParentInvoiceId &&
      invoice.userId &&
      (invoice.status === 'pending' || invoice.status === 'processing'),
  );

export function markRenewalFailed(pool: PgPool, invoiceId: number, failureCode: string, now: string): Promise<void> {
  return pool.transaction(async (tx) => {
    const invoice = await lockedInvoice(tx, invoiceId);
    if (!renewalInFlight(invoice)) return;
    const code = failureCode.slice(0, 80);
    await tx.query("UPDATE billing_invoices SET status = 'failed', updated_at = $1 WHERE invoice_id = $2", [
      now,
      invoiceId,
    ]);
    await tx.query(
      `UPDATE billing_subscriptions SET status = 'past_due', last_failure_code = $1, updated_at = $2
       WHERE user_id = $3 AND last_invoice_id <> $4 AND parent_invoice_id = $5`,
      [code, now, invoice.userId, invoiceId, invoice.recurringParentInvoiceId],
    );
    await insertEvent(tx, {
      userId: invoice.userId, actorUserId: null, type: 'renewal.rejected', invoiceId, at: now, detail: code,
    });
  });
}

export function markRenewalProcessing(pool: PgPool, invoiceId: number, detailCode: string, now: string): Promise<void> {
  return pool.transaction(async (tx) => {
    const invoice = await lockedInvoice(tx, invoiceId);
    if (!renewalInFlight(invoice)) return;
    await tx.query("UPDATE billing_invoices SET status = 'processing', updated_at = $1 WHERE invoice_id = $2", [
      now,
      invoiceId,
    ]);
    const type = detailCode === 'provider_outcome_unknown' ? 'renewal.outcome_unknown' : 'renewal.initiated';
    await insertEvent(tx, {
      userId: invoice.userId, actorUserId: null, type, invoiceId, at: now, detail: detailCode,
    });
  });
}

async function termCurrency(tx: PgSession, invoiceId: number): Promise<PriceCurrency> {
  return (await readInvoice(tx, invoiceId))?.priceCurrency ?? 'RUB';
}

async function savePaidSubscription(
  tx: PgSession,
  invoice: BillingInvoice & { userId: string },
  paidAt: string,
  next: PaidSubscriptionState,
): Promise<void> {
  await tx.query(
    `INSERT INTO billing_subscriptions (
       user_id, plan_id, status, current_period_started_at, current_period_ends_at,
       next_charge_at, auto_renew, parent_invoice_id, last_invoice_id, created_at, updated_at
     ) VALUES ($1, $2, 'active', $3, $4, $5, $6, $7, $8, $9, $9)
     ON CONFLICT (user_id) DO UPDATE SET
       plan_id = excluded.plan_id, status = 'active',
       current_period_started_at = excluded.current_period_started_at,
       current_period_ends_at = excluded.current_period_ends_at, next_charge_at = excluded.next_charge_at,
       auto_renew = excluded.auto_renew, parent_invoice_id = excluded.parent_invoice_id,
       last_invoice_id = excluded.last_invoice_id,
       last_failure_code = CASE WHEN $10::int = 1 THEN billing_subscriptions.last_failure_code END,
       cancellation_event_id = CASE WHEN $10::int = 1 THEN billing_subscriptions.cancellation_event_id END,
       updated_at = excluded.updated_at`,
    [
      invoice.userId, next.planId, next.periodStartedAt, next.periodEndsAt, next.nextChargeAt,
      next.autoRenew ? 1 : 0, next.parentInvoiceId, invoice.invoiceId, paidAt, next.keepsNotes ? 1 : 0,
    ],
  );
}

export function applySuccessfulInvoice(pool: PgPool, input: PaymentInput): Promise<ApplyPaymentResult> {
  return pool.transaction(async (tx) => {
    const invoice = await lockedInvoice(tx, input.invoiceId);
    if (!invoice) return 'not_found' as const;
    if (invoice.status === 'paid') return 'duplicate' as const;
    const payable = invoice.status === 'pending' || invoice.status === 'processing';
    if (!payable || invoice.userId === null) return 'not_pending' as const;
    await tx.query(
      `UPDATE billing_invoices SET status = 'paid', payment_method = $1, paid_at = $2, updated_at = $2
       WHERE invoice_id = $3`,
      [input.paymentMethod, input.paidAt, invoice.invoiceId],
    );
    await insertEvent(tx, {
      userId: invoice.userId,
      actorUserId: null,
      type: 'payment.confirmed',
      invoiceId: invoice.invoiceId,
      at: input.paidAt,
      detail: invoice.recurringParentInvoiceId === null ? 'initial_payment' : 'renewal_payment',
    });
    const [current] = await tx.query<SubscriptionRow>('SELECT * FROM billing_subscriptions WHERE user_id = $1', [
      invoice.userId,
    ]);
    const boughtSince = await paidSince(tx, invoice, current, input.paidAt);
    const term = current
      ? { ...toSubscription(current), currency: await termCurrency(tx, current.last_invoice_id) }
      : null;
    const effect = paymentEffect(invoice, term, input.paidAt, boughtSince);
    if (effect.next) {
      await savePaidSubscription(tx, { ...invoice, userId: invoice.userId }, input.paidAt, effect.next);
    }
    return effect.overlap ? ('applied_overlap' as const) : ('applied' as const);
  });
}
