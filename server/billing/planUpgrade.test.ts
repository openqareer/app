import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthService } from '../auth/authService';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { TARIFF_PRICES, type PriceCurrency } from '../../shared/tariffPrices';
import { BILLING_PLANS } from './billingPlans';
import { receiptPeriods } from './receiptPeriods';
import type { PaidPlanId } from './robokassaGateway';
import { SqliteBillingRepository } from './sqliteBillingRepository';

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).reverse().forEach((cleanup) => cleanup()));

const START = '2026-11-10T10:00:00.000Z';

function billingWithUser() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-plan-upgrade-'));
  const databasePath = join(directory, 'billing.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath });
  const repository = new SqliteBillingRepository({ databasePath });
  const database = new DatabaseSync(databasePath);
  cleanups.push(() => rmSync(directory, { recursive: true, force: true }), () => candidates.close(), () => auth.close(), () => repository.close(), () => database.close());
  const candidate = candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  database
    .prepare(
      `INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, created_at, updated_at)
       VALUES ('u1', 'u1', 'candidate', 's', 'h', ?, 0, 'now', 'now')`,
    )
    .run(candidate.id);
  const pay = (planId: PaidPlanId, at: string, currency: PriceCurrency = 'RUB') => {
    const reserved = repository.reserveCheckout({
      userId: 'u1', planId, amountKopecks: BILLING_PLANS[planId].amountKopecks, idempotencyKey: `${planId}-${at}`,
      price: { currency, priceMinor: TARIFF_PRICES[planId][currency], fxRate: null, fxRateDate: null },
      autoRenewOptIn: false, testMode: true, now: at,
    });
    if (reserved.kind !== 'created') throw new Error(reserved.kind);
    const { invoiceId } = reserved.invoice;
    const apply = () => repository.applySuccessfulInvoice({ invoiceId, paymentMethod: null, paidAt: at });
    return { result: apply(), repeat: apply };
  };
  const end = (now: string) => repository.getSubscription('u1', now)?.currentPeriodEndsAt;
  const receiptEnd = () => [...receiptPeriods(repository.listPaidInvoices('u1')).values()].at(-1)?.end;
  return { pay, end, receiptEnd };
}

describe('B875: остаток срока при смене тарифа', () => {
  it.each([
    // 30 дней Standard = 990 ₽: в Pro это 12,4 дня, в Max 5,03 — округляется вверх до суток.
    ['pro', '2026-12-23T10:00:00.000Z'],
    ['max', '2026-12-16T10:00:00.000Z'],
  ] as const)('Standard → %s: остаток пересчитан по цене', (planId, expected) => {
    const { pay, end, receiptEnd } = billingWithUser();
    pay('basic', START);
    expect(pay(planId, START).result).toBe('applied');
    expect(end(START)).toBe(expected);
    expect(receiptEnd()).toBe(expected);
  });

  it.each([
    // 30 дней Standard в Pro: по рублям 990/2400 — 13 суток, по долларам 19/39 — 15.
    ['RUB', '2026-12-23T10:00:00.000Z'],
    ['USD', '2026-12-25T10:00:00.000Z'],
  ] as const)('остаток пересчитан по ценам валюты действующего срока: %s', (currency, expected) => {
    const { pay, end, receiptEnd } = billingWithUser();
    pay('basic', START, currency);
    pay('pro', START, currency);
    expect(end(START)).toBe(expected);
    expect(receiptEnd()).toBe(expected);
  });

  it('повышение в последний день добавляет одни сутки', () => {
    const { pay, end, receiptEnd } = billingWithUser();
    pay('basic', START);
    const at = '2026-12-09T12:00:00.000Z';
    pay('max', at);
    expect(end(at)).toBe('2027-01-10T12:00:00.000Z');
    expect(receiptEnd()).toBe('2027-01-10T12:00:00.000Z');
  });

  it('тот же тариф за 7 дней: остаток сохраняется полностью', () => {
    const { pay, end, receiptEnd } = billingWithUser();
    pay('basic', START);
    pay('basic', '2026-12-05T10:00:00.000Z');
    expect(end(START)).toBe('2027-01-10T10:00:00.000Z');
    expect(receiptEnd()).toBe('2027-01-10T10:00:00.000Z');
  });

  it('повтор уведомления о повышении срок не меняет', () => {
    const { pay, end } = billingWithUser();
    pay('basic', START);
    const upgrade = pay('pro', START);
    expect(upgrade.repeat()).toBe('duplicate');
    expect(end(START)).toBe('2026-12-23T10:00:00.000Z');
  });
});
