import type { InterfaceLanguage } from '../../../shared/i18n/language';
import type { PgPool } from '../../data/postgres/pgPool';
import type { PriceCurrency } from '../../../shared/tariffPrices';
import type { ReminderClaim, ReminderOutcome } from '../billingStore';
import { renewalPriceMinor } from '../renewalPrice';
import type { PaidPlanId } from '../robokassaGateway';
import type { BillingRenewalReminder, BillingSubscription } from '../sqliteBillingRepository';
import { type SubscriptionRow, toSubscription } from './billingRows';
import { insertEvent, lockUser } from './pgPayments';

/** `dollarsFrom` — то же, что в SQLite: `null`, пока курса нет, иначе самый ранний конец срока. */
export async function listDueSubscriptions(
  pool: PgPool,
  now: string,
  limit: number,
  options: { readonly dollarsFrom?: string | null } = {},
): Promise<BillingSubscription[]> {
  const dollarsFrom = options.dollarsFrom === undefined ? '' : options.dollarsFrom;
  const rows = await pool.query<SubscriptionRow>(
    `SELECT s.* FROM billing_subscriptions AS s
     WHERE s.status = 'active' AND s.auto_renew = 1
       AND s.next_charge_at IS NOT NULL AND s.next_charge_at <= $1
       AND NOT EXISTS (
         SELECT 1 FROM billing_invoices AS i
         WHERE i.user_id = s.user_id AND i.renewal_period_end = s.current_period_ends_at
           AND i.status IN ('pending', 'processing')
       )
       AND (s.current_period_ends_at >= $3 OR NOT EXISTS (
         SELECT 1 FROM billing_invoices AS agreed
         WHERE agreed.invoice_id = s.parent_invoice_id AND agreed.price_currency <> 'RUB'
       ))
     ORDER BY s.next_charge_at, s.user_id LIMIT $2`,
    [now, limit, dollarsFrom ?? '9999'],
  );
  return rows.map(toSubscription);
}

/** Отказ принимается, пока списание возможно, в том числе после конца оплаченного месяца. */
export function cancelRenewal(
  pool: PgPool,
  userId: string,
  now: string,
  operatorId?: string,
): Promise<BillingSubscription | null> {
  return pool.transaction(async (tx) => {
    // Тот же порядок замков, что у оплаты: пользователь, потом подписка; иначе взаимная блокировка.
    await lockUser(tx, userId);
    const [row] = await tx.query<SubscriptionRow>(
      `SELECT * FROM billing_subscriptions
       WHERE user_id = $1 AND status <> 'expired' AND (current_period_ends_at > $2 OR auto_renew = 1) FOR UPDATE`,
      [userId, now],
    );
    if (!row) return null;
    if (row.auto_renew !== 1) return toSubscription(row);
    const eventId = await insertEvent(tx, {
      userId, actorUserId: operatorId ?? userId, type: 'subscription.auto_renew_disabled', invoiceId: null, at: now,
      detail: operatorId ? 'operator_request' : 'candidate_request',
    });
    const [updated] = await tx.query<SubscriptionRow>(
      `UPDATE billing_subscriptions
       SET auto_renew = 0, next_charge_at = NULL, cancellation_event_id = $1, updated_at = $2
       WHERE user_id = $3 RETURNING *`,
      [eventId, now, userId],
    );
    return updated ? toSubscription(updated) : null;
  });
}

interface ClaimedRow {
  user_id: string;
  email: string;
  timezone: string | null;
  username: string;
  interface_language: InterfaceLanguage | null;
  plan_id: PaidPlanId;
  period_end: string;
  price_currency: PriceCurrency;
  agreed_minor: number;
}

/**
 * Захват одним запросом: строку напоминания получает только один узел (ON CONFLICT с условием),
 * остальные её не видят, пока не истечёт аренда.
 */
export async function claimDueRenewalReminders(pool: PgPool, input: ReminderClaim): Promise<BillingRenewalReminder[]> {
  const verification = input.emailVerificationRequired
    ? 'JOIN email_verifications AS v ON v.candidate_id = users.candidate_id AND v.verified_at IS NOT NULL'
    : '';
  const leaseUntil = new Date(Date.parse(input.now) + 5 * 60_000).toISOString();
  const rows = await pool.query<ClaimedRow>(
    `WITH due AS (
       SELECT s.user_id, users.email, users.timezone, users.username, users.interface_language, s.plan_id, s.current_period_ends_at AS period_end,
         agreed.price_currency, COALESCE(agreed.price_minor, agreed.amount_kopecks) AS agreed_minor
       FROM billing_subscriptions AS s
       JOIN users ON users.id = s.user_id
       JOIN billing_invoices AS agreed ON agreed.invoice_id = s.parent_invoice_id
       ${verification}
       WHERE s.status = 'active' AND s.auto_renew = 1
         AND s.next_charge_at > $1 AND s.next_charge_at <= $2
         AND users.email IS NOT NULL AND length(trim(users.email)) > 0
         AND NOT EXISTS (
           SELECT 1 FROM billing_reminders AS r
           WHERE r.user_id = s.user_id AND r.period_end = s.current_period_ends_at
             AND (r.status = 'sent' OR r.attempts >= 3 OR (r.status = 'sending' AND r.lease_until > $1))
         )
       ORDER BY s.next_charge_at, s.user_id LIMIT $3
     ), claimed AS (
       INSERT INTO billing_reminders (user_id, period_end, status, attempts, lease_until, created_at, updated_at)
       SELECT user_id, period_end, 'sending', 1, $4, $1, $1 FROM due
       ON CONFLICT (user_id, period_end) DO UPDATE SET
         status = 'sending', attempts = billing_reminders.attempts + 1,
         lease_until = excluded.lease_until, last_error_code = NULL, updated_at = excluded.updated_at
       WHERE billing_reminders.status <> 'sent' AND billing_reminders.attempts < 3
         AND (billing_reminders.status <> 'sending' OR billing_reminders.lease_until <= $1)
       RETURNING user_id, period_end
     )
     SELECT due.* FROM due JOIN claimed USING (user_id, period_end)`,
    [input.now, input.dueBefore, input.limit, leaseUntil],
  );
  return rows.map((row) => ({
    userId: row.user_id,
    email: row.email,
    timezone: row.timezone,
    username: row.username,
    interfaceLanguage: row.interface_language,
    planId: row.plan_id,
    periodEnd: row.period_end,
    currency: row.price_currency,
    priceMinor: renewalPriceMinor(row.plan_id, row.price_currency, row.agreed_minor),
  }));
}

export async function finishRenewalReminder(pool: PgPool, input: ReminderOutcome): Promise<void> {
  await pool.query(
    `UPDATE billing_reminders SET status = $1, lease_until = NULL, last_error_code = $2, updated_at = $3
     WHERE user_id = $4 AND period_end = $5 AND status = 'sending'`,
    [
      input.success ? 'sent' : 'failed',
      input.success ? null : (input.errorCode ?? 'delivery_failed'),
      input.now,
      input.userId,
      input.periodEnd,
    ],
  );
}
