import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import type { AdminPaymentsOverview, AdminPaymentRow } from '../../shared/adminPayments';
import type { PaidPlanId } from './robokassaGateway';

export type PaymentRejection = 'bad_signature' | 'unknown_invoice' | 'amount_mismatch' | 'not_payable';

export type PaymentEvent =
  | { readonly kind: 'created' | 'paid' | 'gateway_failed' | 'second_payment'; readonly invoiceId: number }
  | { readonly kind: 'result_rejected'; readonly reason: PaymentRejection; readonly invoiceId: number };

export interface PaymentAlert {
  readonly eventId: number;
  readonly kind: PaymentEvent['kind'] | 'abandoned';
  readonly reason: PaymentRejection | null;
  readonly invoiceId: number | null;
  readonly attempts: number;
  readonly planId: PaidPlanId | null;
  readonly amountKopecks: number | null;
  readonly priceCurrency: 'RUB' | 'USD' | null;
  readonly priceMinor: number | null;
  readonly username: string | null;
}

const WINDOW_MS = 10 * 60_000;
export const ABANDONED_AFTER_MS = 30 * 60_000;
const MONTH_MS = 30 * 24 * 60 * 60_000;
/** Пауза перед повторной отправкой растёт, но не больше часа: недоставленное досылается всегда. */
const retryDelayMs = (tries: number) => Math.min(60 * 60_000, 30_000 * 2 ** Math.min(tries, 10));

/**
 * Подделать может кто угодно снаружи: такие уведомления складываются в одну строку на 10 минут
 * и уходят одним сообщением, когда окно закрылось.
 */
const isForgeable = (event: PaymentEvent) =>
  event.kind === 'result_rejected' && (event.reason === 'bad_signature' || event.reason === 'unknown_invoice');

export class PaymentEventStore {
  private readonly database: DatabaseSync;

  constructor(options: { readonly databasePath: string }) {
    this.database = new DatabaseSync(options.databasePath, {
      timeout: 5_000, enableForeignKeyConstraints: true, defensive: true,
    });
    applySqliteBusyTimeout(this.database);
  }

  close(): void {
    this.database.close();
  }

  /** Повтор того же события строки не добавляет. «Счёт создан» владельцу не шлётся. */
  record(event: PaymentEvent, now: string): void {
    if (isForgeable(event)) {
      this.recordForged(now);
      return;
    }
    const reason = event.kind === 'result_rejected' ? event.reason : null;
    this.database
      .prepare(
        `INSERT OR IGNORE INTO payment_events
           (kind, reason, invoice_id, user_id, dedupe_key, occurred_at, notify_after)
         VALUES (?, ?, ?, (SELECT user_id FROM billing_invoices WHERE invoice_id = ?), ?, ?, ?)`,
      )
      .run(
        event.kind,
        reason,
        event.invoiceId,
        event.invoiceId,
        `${event.kind}:${reason ?? ''}:${event.invoiceId}`,
        now,
        event.kind === 'created' ? null : now,
      );
  }

  private recordForged(now: string): void {
    const bucket = Math.floor(Date.parse(now) / WINDOW_MS);
    this.database
      .prepare(
        `INSERT INTO payment_events (kind, reason, dedupe_key, occurred_at, notify_after)
         VALUES ('result_rejected', 'bad_signature', ?, ?, ?)
         ON CONFLICT (dedupe_key) DO UPDATE SET attempts = attempts + 1`,
      )
      .run(`forged:${bucket}`, now, new Date((bucket + 1) * WINDOW_MS).toISOString());
  }

  /** Разовые счета, не оплаченные за 30 минут: Result на отказ банка не приходит. */
  recordAbandoned(now: string): void {
    this.database
      .prepare(
        `INSERT OR IGNORE INTO payment_events
           (kind, invoice_id, user_id, dedupe_key, occurred_at, notify_after)
         SELECT 'abandoned', invoice_id, user_id, 'abandoned::' || invoice_id, ?, ?
         FROM billing_invoices
         WHERE status = 'pending' AND recurring_parent_invoice_id IS NULL
           AND payment_url IS NOT NULL AND created_at <= ?`,
      )
      .run(now, now, new Date(Date.parse(now) - ABANDONED_AFTER_MS).toISOString());
  }

  /** Захват перед отправкой: срок сдвигается в том же запросе, второй раз строку не возьмут. */
  claimDue(now: string, limit = 10): PaymentAlert[] {
    const due = this.database
      .prepare(
        `SELECT event_id AS eventId, notify_tries AS tries FROM payment_events
         WHERE notified_at IS NULL AND notify_after <= ? ORDER BY event_id LIMIT ?`,
      )
      .all(now, limit) as Array<{ eventId: number; tries: number }>;
    const claim = this.database.prepare(
      `UPDATE payment_events SET notify_after = ?, notify_tries = notify_tries + 1
       WHERE event_id = ? AND notify_after <= ? AND notified_at IS NULL`,
    );
    return due
      .filter((row) => {
        const next = new Date(Date.parse(now) + retryDelayMs(row.tries)).toISOString();
        return claim.run(next, row.eventId, now).changes === 1;
      })
      .map((row) => this.alert(row.eventId));
  }

  private alert(eventId: number): PaymentAlert {
    return this.database
      .prepare(
        `SELECT e.event_id AS eventId, e.kind, e.reason, e.invoice_id AS invoiceId, e.attempts,
           i.plan_id AS planId, i.amount_kopecks AS amountKopecks,
           i.price_currency AS priceCurrency, i.price_minor AS priceMinor, u.username
         FROM payment_events AS e
         LEFT JOIN billing_invoices AS i ON i.invoice_id = e.invoice_id
         LEFT JOIN users AS u ON u.id = i.user_id
         WHERE e.event_id = ?`,
      )
      .get(eventId) as unknown as PaymentAlert;
  }

  markSent(eventId: number, now: string): void {
    this.database.prepare('UPDATE payment_events SET notified_at = ? WHERE event_id = ?').run(now, eventId);
  }

  overview(now: string): AdminPaymentsOverview {
    const since = new Date(Date.parse(now) - MONTH_MS).toISOString();
    const counts = this.database
      .prepare(
        `SELECT COUNT(*) AS created,
           COUNT(*) FILTER (WHERE status = 'paid') AS paid,
           COUNT(*) FILTER (WHERE status <> 'paid') AS unpaid
         FROM billing_invoices WHERE created_at >= ?`,
      )
      .get(since) as { created: number; paid: number; unpaid: number };
    const errors = this.database
      .prepare(
        `SELECT COUNT(*) AS n FROM payment_events
         WHERE kind IN ('gateway_failed', 'result_rejected', 'second_payment') AND occurred_at >= ?`,
      )
      .get(since) as { n: number };
    return { counts: { ...counts, errors: errors.n }, items: this.recentInvoices() };
  }

  private recentInvoices(): AdminPaymentRow[] {
    const rows = this.database
      .prepare(
        `SELECT i.invoice_id AS invoiceId, i.created_at AS createdAt, u.username, u.id AS userId,
           EXISTS (SELECT 1 FROM billing_subscriptions AS s
             WHERE s.user_id = i.user_id AND s.auto_renew = 1 AND s.status <> 'expired') AS autoRenew,
           i.plan_id AS planId,
           i.amount_kopecks AS amountKopecks, i.status,
           i.price_currency AS priceCurrency, i.price_minor AS priceMinor,
           (SELECT CASE e.kind WHEN 'result_rejected' THEN e.reason ELSE e.kind END
            FROM payment_events AS e
            WHERE e.invoice_id = i.invoice_id AND e.kind NOT IN ('created', 'paid')
              AND (i.status <> 'paid' OR e.kind = 'second_payment')
            ORDER BY e.event_id DESC LIMIT 1) AS problem
         FROM billing_invoices AS i LEFT JOIN users AS u ON u.id = i.user_id
         ORDER BY i.invoice_id DESC LIMIT 100`,
      )
      .all() as unknown as Array<Omit<AdminPaymentRow, 'autoRenew'> & { autoRenew: number }>;
    return rows.map((row) => ({ ...row, autoRenew: row.autoRenew === 1 }));
  }
}
