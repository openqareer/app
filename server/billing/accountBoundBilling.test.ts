import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { AuthService } from '../auth/authService';
import { closePgLite, closePgTestPools, freshPgPool } from '../auth/postgres/pgTestPool';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { billingFor } from '../routes/helpers';
import { sqliteBillingStore, type BillingStore } from './billingStore';
import { postgresBillingStore } from './postgres/postgresBillingStore';
import { SqliteBillingRepository } from './sqliteBillingRepository';

const NOW = '2026-11-10T10:00:00.000Z';
const cleanups: Array<() => void> = [];
afterEach(async () => {
  cleanups.splice(0).reverse().forEach((cleanup) => cleanup());
  await closePgTestPools();
});
afterAll(closePgLite);

/** Счётчики всегда в SQLite; аккаунт — из SQLite или из PostgreSQL (там SQLite о пользователе не знает). */
async function setup(source: 'SQLite' | 'PostgreSQL') {
  const directory = mkdtempSync(join(tmpdir(), 'oq-bound-billing-'));
  const databasePath = join(directory, 'billing.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath });
  const repository = new SqliteBillingRepository({ databasePath });
  const database = new DatabaseSync(databasePath);
  cleanups.push(() => rmSync(directory, { recursive: true, force: true }), () => candidates.close(),
    () => auth.close(), () => repository.close(), () => database.close());
  let store: BillingStore = sqliteBillingStore(repository);
  let candidateId: string;
  if (source === 'SQLite') {
    candidateId = candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' }).id;
    database.prepare(
      `INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, email, created_at, updated_at)
       VALUES ('u1', 'u1', 'candidate', 's', 'h', ?, 0, 'u1@example.com', '2026-01-01', '2026-01-01')`,
    ).run(candidateId);
  } else {
    const pool = await freshPgPool();
    candidateId = 'cand-u1';
    await pool.query(`INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
      VALUES ($1, $1, 'synthetic', 'ru-RU', 'now', 'now')`, [candidateId]);
    await pool.query(`INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, email, created_at, updated_at)
      VALUES ('u1', 'u1', 'candidate', 's', 'h', $1, 0, 'u1@example.com', 'now', 'now')`, [candidateId]);
    store = postgresBillingStore(pool);
  }
  const deps = { config: { billingEnforcement: true }, billingRepository: repository, billingStore: store } as never;
  return { repository, store, candidateId, deps };
}

async function pay(store: BillingStore) {
  const reserved = await store.reserveCheckout({
    userId: 'u1', planId: 'pro', amountKopecks: 199_000, idempotencyKey: 'k1', autoRenewOptIn: true, testMode: true, now: NOW,
  });
  if (reserved.kind !== 'created') throw new Error(reserved.kind);
  await store.applySuccessfulInvoice({ invoiceId: reserved.invoice.invoiceId, paymentMethod: 'card', paidAt: NOW });
}

describe.each(['SQLite', 'PostgreSQL'] as const)('B859: квоты на аккаунте значением (%s)', (source) => {
  it('Free: две единицы откликов, третья отказ, повтор единицы не списывается', async () => {
    const { deps, candidateId } = await setup(source);
    const billing = await billingFor(deps, candidateId, NOW);
    const take = (unit: string) => billing!.consumeQuota(candidateId, 'applications', unit, NOW).kind;
    expect([take('a'), take('b'), take('a'), take('c')]).toEqual(['allowed', 'allowed', 'allowed', 'exhausted']);
    expect(billing!.getQuotaSummary(candidateId, NOW)).toMatchObject({ plan: 'free', unlimited: false });
  });

  it('оплаченный Pro: лимит и период берутся из подписки, а не из календарного месяца', async () => {
    const { deps, candidateId, store } = await setup(source);
    await pay(store);
    const summary = (await billingFor(deps, candidateId, NOW))!.getQuotaSummary(candidateId, NOW);
    expect(summary.plan).toBe('pro');
    expect(summary.quotas.find(({ key }) => key === 'applications')?.limit).toBe(150);
    expect(summary.period.startedAt).toBe(NOW);
  });

  it('два одновременных запроса не списывают больше лимита: Free, пять единиц, прошли ровно две', async () => {
    const { deps, candidateId } = await setup(source);
    const results = await Promise.all(['a', 'b', 'c', 'd', 'e'].map(async (unit) => {
      const billing = await billingFor(deps, candidateId, NOW);
      return billing!.consumeQuota(candidateId, 'applications', unit, NOW).kind;
    }));
    expect(results.filter((kind) => kind === 'allowed')).toHaveLength(2);
    expect(results.filter((kind) => kind === 'exhausted')).toHaveLength(3);
  });

  it('кандидат без аккаунта читается как Free, а не как отказ', async () => {
    const { deps } = await setup(source);
    const billing = await billingFor(deps, 'нет-такого', NOW);
    expect(billing!.getQuotaSummary('нет-такого', NOW)).toMatchObject({ plan: 'free', unlimited: false });
  });
});

describe('B859: ответ SQLite напрямую и на аккаунте значением совпадает', () => {
  it('Free и Pro: сводка квот и период откликов те же', async () => {
    const { deps, candidateId, repository, store } = await setup('SQLite');
    const same = async () => {
      const billing = (await billingFor(deps, candidateId, NOW))!;
      expect(billing.getQuotaSummary(candidateId, NOW)).toEqual(repository.getQuotaSummary(candidateId, NOW));
      expect(billing.getApplicationPeriod(candidateId, NOW)).toEqual(repository.getApplicationPeriod(candidateId, NOW));
    };
    await same();
    await pay(store);
    await same();
  });
});
