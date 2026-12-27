import type { PgPool } from '../../data/postgres/pgPool';
import type { BillingStore } from '../billingStore';
import { type InvoiceRow, toInvoice } from './billingRows';
import {
  applySuccessfulInvoice,
  markRenewalFailed,
  markRenewalProcessing,
  readInvoice,
  readOpenPayment,
  checkoutPriceByKey,
  reserveCheckout,
  reserveRenewal,
} from './pgPayments';
import { readCandidateAccount } from './pgCandidateAccount';
import { readEffectivePlan, readPaidTermCurrency, readSubscription, readTrialState } from './pgPlanReads';
import { cancelRenewal, claimDueRenewalReminders, finishRenewalReminder, listDueSubscriptions } from './pgRenewals';

/** Отметки на счёте: каждая — один условный UPDATE, повтор ничего не меняет. */
function statusWrites(
  pool: PgPool,
): Pick<BillingStore, 'setCheckoutUrl' | 'markCheckoutFailed' | 'markRenewalStatusChecked'> {
  return {
    setCheckoutUrl: async (invoiceId, url, now) => {
      await pool.query(
        `UPDATE billing_invoices SET payment_url = $1, updated_at = $2
         WHERE invoice_id = $3 AND status = 'pending' AND payment_url IS NULL`,
        [url, now, invoiceId],
      );
    },
    markCheckoutFailed: async (invoiceId, now) => {
      await pool.query(
        "UPDATE billing_invoices SET status = 'failed', updated_at = $1 WHERE invoice_id = $2 AND status = 'pending'",
        [now, invoiceId],
      );
    },
    markRenewalStatusChecked: async (invoiceId, now) => {
      await pool.query(
        "UPDATE billing_invoices SET updated_at = $1 WHERE invoice_id = $2 AND status = 'processing'",
        [now, invoiceId],
      );
    },
  };
}

const readInvoices = async (pool: PgPool, where: string, params: readonly (string | number | null)[]) =>
  (await pool.query<InvoiceRow>(`SELECT * FROM billing_invoices WHERE ${where}`, params)).map(toInvoice);

/** Поиск счёта одного пользователя. */
function invoiceLookups(pool: PgPool): Pick<BillingStore, 'getInvoiceForUser' | 'findOpenCheckout'> {
  return {
    getInvoiceForUser: async (userId, invoiceId) =>
      (await readInvoices(pool, 'user_id = $1 AND invoice_id = $2', [userId, invoiceId]))[0] ?? null,
    findOpenCheckout: async (userId, planId, price, testMode) =>
      (
        await readInvoices(
          pool,
          `user_id = $1 AND plan_id = $2 AND price_currency = $5 AND test_mode = $4
             AND COALESCE(price_minor, amount_kopecks) = $3
             AND status = 'pending' AND auto_renew_opt_in = 0 AND payment_url IS NOT NULL
             AND recurring_parent_invoice_id IS NULL
             AND created_at > COALESCE((SELECT MAX(paid_at) FROM billing_invoices WHERE user_id = $1), '')
           ORDER BY invoice_id DESC LIMIT 1`,
          [userId, planId, price.priceMinor, testMode ? 1 : 0, price.currency],
        )
      )[0] ?? null,
  };
}

/** B859: деньги в PostgreSQL. Сбой базы — ошибка; отката на SQLite нет. */
export function postgresBillingStore(pool: PgPool): BillingStore {
  const invoices = (where: string, params: readonly (string | number | null)[]) => readInvoices(pool, where, params);
  const exists = async (where: string, params: readonly string[]) =>
    (await pool.query(`SELECT 1 FROM billing_invoices WHERE ${where} LIMIT 1`, params)).length > 0;
  return {
    reserveCheckout: (input) => reserveCheckout(pool, input),
    reserveRenewal: (input) => reserveRenewal(pool, input),
    applySuccessfulInvoice: (input) => applySuccessfulInvoice(pool, input),
    markRenewalFailed: (invoiceId, code, now) => markRenewalFailed(pool, invoiceId, code, now),
    markRenewalProcessing: (invoiceId, code, now) => markRenewalProcessing(pool, invoiceId, code, now),
    cancelRenewal: (userId, now, operatorId) => cancelRenewal(pool, userId, now, operatorId),
    claimDueRenewalReminders: (input) => claimDueRenewalReminders(pool, input),
    finishRenewalReminder: (input) => finishRenewalReminder(pool, input),
    listDueSubscriptions: (now, limit, options) => listDueSubscriptions(pool, now, limit, options),
    checkoutPriceByKey: (userId, key) => checkoutPriceByKey(pool, userId, key),
    getSubscription: (userId, now) => readSubscription(pool, userId, now),
    paidTermCurrency: (userId, now) => readPaidTermCurrency(pool, userId, now),
    getEffectivePlan: (userId, now) => readEffectivePlan(pool, userId, now),
    getProTrial: (userId, now) => readTrialState(pool, userId, now),
    accountOfCandidate: (candidateId, now) => readCandidateAccount(pool, candidateId, now),
    getInvoice: (invoiceId) => readInvoice(pool, invoiceId),
    hasCheckoutForIdempotencyKey: (userId, key) => exists('user_id = $1 AND idempotency_key = $2', [userId, key]),
    openPayment: (userId, now) => readOpenPayment(pool, userId, now),
    listReceipts: (userId, { cursor, limit }) =>
      invoices(
        "user_id = $1 AND status = 'paid' AND ($2::int IS NULL OR invoice_id < $2) ORDER BY invoice_id DESC LIMIT $3",
        [userId, cursor ?? null, limit],
      ),
    listPaidInvoices: (userId) => invoices("user_id = $1 AND status = 'paid'", [userId]),
    listProcessingRenewals: (before, limit) =>
      invoices(
        `recurring_parent_invoice_id IS NOT NULL AND status = 'processing' AND updated_at <= $1
         ORDER BY updated_at, invoice_id LIMIT $2`,
        [before, limit],
      ),
    ...statusWrites(pool),
    ...invoiceLookups(pool),
  };
}
