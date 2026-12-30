import { mkdtempSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
import { config } from '../appTestHarness';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { fillDisk } from '../storageFullTestSupport';
import type { RobokassaGateway } from './robokassaGateway';

const cleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  vi.restoreAllMocks();
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

const gateway = {
  testMode: true,
  recurringApproved: true,
  createCheckout: async (input: { invoiceId: number }) => ({
    invoiceId: input.invoiceId,
    paymentUrl: `https://auth.robokassa.ru/Merchant/Invoice/${input.invoiceId}`,
  }),
  verifyResultSignature: () => true,
} as unknown as RobokassaGateway;

async function billingApp() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-full-billing-'));
  const databasePath = join(directory, 'billing.db');
  const candidates = new SqliteCandidateStore({
    databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  const auth = new AuthService({ databasePath, candidateStore: candidates });
  const password = 'candidate-password-for-tests';
  await auth.seedAccounts([{ username: 'full.disk', password, role: 'candidate' }], candidates);
  const session = await auth.login('full.disk', password);
  const app = await buildApp({
    config: { ...config, databasePath, staticRoot: directory },
    coachProvider: { createTurn: async () => Promise.reject(new Error('unused')) },
    candidateStore: candidates,
    authService: auth,
    robokassaGateway: gateway,
    serveStatic: false,
  });
  cleanups.push(
    () => rmSync(directory, { recursive: true, force: true }),
    () => candidates.close(),
    () => auth.close(),
    () => app.close(),
  );
  const checkout = () =>
    app.inject({
      method: 'POST',
      url: '/api/v1/candidate/billing/checkouts',
      headers: {
        authorization: `Bearer ${session?.sessionToken}`,
        origin: 'http://localhost:3000',
        'idempotency-key': 'checkout-full-disk-1',
      },
      payload: { planId: 'basic', autoRenew: false },
    });
  const invoices = () => {
    const database = new DatabaseSync(databasePath);
    try {
      return database.prepare('SELECT COUNT(*) AS count FROM billing_invoices').get()?.count;
    } finally {
      database.close();
    }
  };
  const notify = () =>
    app.inject({
      method: 'POST',
      url: '/api/v1/billing/robokassa/result',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      payload: 'InvId=1&OutSum=990.00&SignatureValue=valid',
    });
  const plan = async () =>
    (
      await app.inject({
        method: 'GET',
        url: '/api/v1/candidate/billing',
        headers: { authorization: `Bearer ${session?.sessionToken}` },
      })
    ).json().data.currentPlan;
  const rows = (table: string, where = '1') => {
    const database = new DatabaseSync(databasePath);
    try {
      return database.prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE ${where}`).get()?.count;
    } finally {
      database.close();
    }
  };
  return { checkout, invoices, notify, plan, rows };
}

describe('B972: счёт на оплату при нехватке места', () => {
  it('507 и ни одной строки счёта; после освобождения повтор создаёт ровно один', async () => {
    const { checkout, invoices } = await billingApp();
    fillDisk();
    const refused = await checkout();
    expect(refused.statusCode).toBe(507);
    expect(refused.json().error.code).toBe('storage_full');
    vi.restoreAllMocks();
    expect(invoices()).toBe(0);

    expect((await checkout()).statusCode).toBe(201);
    expect(invoices()).toBe(1);
  });

  // Отказ на последней записи зачёта: откатиться должно всё, включая статус счёта.
  it('зачёт оплаты без места: ответ не OK, доступа нет; повтор выдаёт его один раз', async () => {
    const { checkout, notify, plan, rows } = await billingApp();
    expect((await checkout()).statusCode).toBe(201);
    fillDisk(/INSERT INTO billing_subscriptions/u);
    const refused = await notify();
    expect(refused.statusCode).toBe(507);
    expect(refused.body).not.toContain('OK1');
    vi.restoreAllMocks();
    expect(await plan()).toBe('free');
    expect(rows('billing_invoices', "status = 'paid'")).toBe(0);

    expect((await notify()).body).toBe('OK1');
    expect((await notify()).body).toBe('OK1');
    expect(await plan()).toBe('basic');
    expect(rows('billing_subscriptions')).toBe(1);
    expect(rows('billing_events', "event_type = 'payment.confirmed'")).toBe(1);
  });
});
