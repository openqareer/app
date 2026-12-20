import type { PgSession } from '../../data/postgres/pgPool';
import { buildCandidateAccount, type CandidateAccount } from '../candidateAccount';
import { QUOTA_EXEMPT_USERNAMES } from '../tariffQuotas';
import { hasActiveTrial, readEffectivePlan, readSubscription } from './pgPlanReads';

interface UserRow {
  id: string;
  username: string;
  is_test: number;
  tier: string;
  status: string;
  expires: string | null;
}

/** Правило `canCandidateUseLlm` из SQLite: подписка биллинга решает сама, прежний тариф — только без неё. */
async function readLlmAccess(db: PgSession, user: UserRow, now: string): Promise<boolean> {
  if (QUOTA_EXEMPT_USERNAMES.has(user.username) || (await hasActiveTrial(db, user.id, now))) return true;
  const [billing] = await db.query<{ status: string; ends: string }>(
    'SELECT status, current_period_ends_at AS ends FROM billing_subscriptions WHERE user_id = $1',
    [user.id],
  );
  if (billing) {
    if (billing.ends > now && billing.status !== 'expired') return true;
    const rows = await db.query(
      `SELECT 1 FROM billing_invoices
       WHERE user_id = $1 AND recurring_parent_invoice_id IS NOT NULL AND status = 'processing' AND created_at >= $2
       LIMIT 1`,
      [user.id, new Date(Date.parse(now) - 48 * 60 * 60 * 1_000).toISOString()],
    );
    return rows.length > 0;
  }
  return (
    user.tier !== 'free' &&
    (user.status === 'active' || user.status === 'trialing') &&
    (user.expires === null || user.expires > now)
  );
}

export async function readCandidateAccount(
  db: PgSession,
  candidateId: string,
  now: string,
): Promise<CandidateAccount | null> {
  const [user] = await db.query<UserRow>(
    `SELECT id, username, is_test, subscription_tier AS tier, subscription_status AS status,
            subscription_expires_at AS expires
     FROM users WHERE candidate_id = $1`,
    [candidateId],
  );
  if (!user) return null;
  return buildCandidateAccount({
    userId: user.id,
    username: user.username,
    isTest: user.is_test === 1,
    plan: await readEffectivePlan(db, user.id, now),
    subscription: await readSubscription(db, user.id, now),
    llmAccess: await readLlmAccess(db, user, now),
    now,
  });
}
