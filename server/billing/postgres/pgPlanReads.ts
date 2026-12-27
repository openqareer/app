import type { PgSession } from '../../data/postgres/pgPool';
import type { ProTrialState } from '../proTrial';
import type { PaidPlanId } from '../robokassaGateway';
import type { BillingSubscription } from '../sqliteBillingRepository';
import { type SubscriptionRow, toSubscription } from './billingRows';
import type { PriceCurrency } from '../../../shared/tariffPrices';

/** Действующая подписка; списание в пути держит тариф ещё 48 часов. */
export async function readSubscription(db: PgSession, userId: string, now: string): Promise<BillingSubscription | null> {
  const [row] = await db.query<SubscriptionRow>(
    `SELECT * FROM billing_subscriptions
     WHERE user_id = $1 AND status <> 'expired'
       AND (current_period_ends_at > $2 OR EXISTS (
         SELECT 1 FROM billing_invoices AS i
         WHERE i.user_id = billing_subscriptions.user_id
           AND i.recurring_parent_invoice_id IS NOT NULL AND i.status = 'processing' AND i.created_at >= $3
       ))`,
    [userId, now, new Date(Date.parse(now) - 48 * 60 * 60 * 1_000).toISOString()],
  );
  return row ? toSubscription(row) : null;
}

/** Валюта счёта, которым оплачен действующий срок; `null` — оплаченного срока нет. */
export async function readPaidTermCurrency(db: PgSession, userId: string, now: string): Promise<PriceCurrency | null> {
  const [row] = await db.query<{ currency: PriceCurrency }>(
    `SELECT i.price_currency AS currency FROM billing_subscriptions AS s
     JOIN billing_invoices AS i ON i.invoice_id = s.last_invoice_id
     WHERE s.user_id = $1 AND s.status <> 'expired' AND s.current_period_ends_at > $2`,
    [userId, now],
  );
  return row?.currency ?? null;
}

/** Тариф, выданный администратором, пока у пользователя нет своей подписки. */
export async function readLegacyPaidPlan(db: PgSession, userId: string, now: string): Promise<'pro' | 'max' | null> {
  const [row] = await db.query<{ tier: string; status: string; expires: string | null }>(
    `SELECT subscription_tier AS tier, subscription_status AS status, subscription_expires_at AS expires
     FROM users WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM billing_subscriptions WHERE user_id = users.id)`,
    [userId],
  );
  if (!row || (row.status !== 'active' && row.status !== 'trialing')) return null;
  if (row.expires && row.expires <= now) return null;
  if (row.tier === 'pro') return 'pro';
  return row.tier === 'enterprise' || row.tier === 'executive' ? 'max' : null;
}

export async function hasActiveTrial(db: PgSession, userId: string, now: string): Promise<boolean> {
  const rows = await db.query(
    'SELECT 1 FROM billing_pro_trials WHERE user_id = $1 AND started_at <= $2 AND expires_at > $2',
    [userId, now],
  );
  return rows.length > 0;
}

export async function readEffectivePlan(db: PgSession, userId: string, now: string): Promise<'free' | PaidPlanId> {
  return (
    (await readSubscription(db, userId, now))?.planId ??
    (await readLegacyPaidPlan(db, userId, now)) ??
    ((await hasActiveTrial(db, userId, now)) ? 'pro' : 'free')
  );
}

export async function readTrialState(db: PgSession, userId: string, now: string): Promise<ProTrialState> {
  const paid =
    (await readSubscription(db, userId, now)) !== null || (await readLegacyPaidPlan(db, userId, now)) !== null;
  const [row] = await db.query<{ started_at: string; expires_at: string }>(
    'SELECT started_at, expires_at FROM billing_pro_trials WHERE user_id = $1',
    [userId],
  );
  const running = row !== undefined && row.started_at <= now && row.expires_at > now;
  return {
    status: paid ? 'unavailable' : row ? (running ? 'active' : 'expired') : 'eligible',
    startedAt: row?.started_at ?? null,
    expiresAt: row?.expires_at ?? null,
    serverNow: now,
  };
}
