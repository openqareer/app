import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
import type { ServerConfig } from '../config';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';

// B875: разовая оплата без одобренных автоплатежей. Робокасса подменена: наружу ничего не уходит.
const PASSWORD_2 = 'second-test-password';
const ORIGIN = 'http://localhost:3000';

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
  vi.unstubAllGlobals();
});

async function paymentApp() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-pay-'));
  const databasePath = join(directory, 'pay.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath, candidateStore: candidates });
  await auth.seedAccounts(
    [{ username: 'payer', password: 'payer-password-for-tests', role: 'candidate' }],
    candidates,
  );
  const login = await auth.login('payer', 'payer-password-for-tests');
  if (!login) throw new Error('login failed');
  const robokassaCalls = vi.fn(async (_url: unknown, init?: { body?: string }) => {
    const token = JSON.parse(init?.body ?? '""') as string;
    const invoice = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as { InvId: number };
    return new Response(
      JSON.stringify({ isSuccess: true, invId: invoice.InvId, url: `https://auth.robokassa.ru/pay/${invoice.InvId}` }),
    );
  });
  vi.stubGlobal('fetch', robokassaCalls);
  const config: ServerConfig = {
    host: '127.0.0.1',
    port: 3210,
    previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
    dataEncryptionKey: Buffer.alloc(32, 8),
    databasePath,
    model: 'gpt-5.6-sol',
    staticRoot: directory,
    release: 'test',
    logLevel: 'fatal',
    secureCookies: false,
    allowedOrigins: [ORIGIN],
    seedAccounts: [],
    robokassa: {
      merchantLogin: 'openqareer-test',
      password1: 'first-test-password',
      password2: PASSWORD_2,
      hashAlgorithm: 'SHA256',
      testMode: false,
      recurringApproved: false,
      vat: 'none',
      paymentMethod: 'full_payment',
      taxSystem: 'usn_income',
      paymentMethods: ['BankCard', 'SBP'],
    },
  };
  const app = await buildApp({
    config,
    coachProvider: { createTurn: async () => Promise.reject(new Error('no model')) },
    candidateStore: candidates,
    authService: auth,
    serveStatic: false,
  });
  cleanups.push(
    () => rmSync(directory, { recursive: true, force: true }),
    () => candidates.close(),
    () => auth.close(),
    () => app.close(),
  );
  const headers = { authorization: `Bearer ${login.sessionToken}`, origin: ORIGIN };
  const checkout = (key: string, payload: object = { planId: 'basic', autoRenew: false }) =>
    app.inject({
      method: 'POST',
      url: '/api/v1/candidate/billing/checkouts',
      headers: { ...headers, 'idempotency-key': key },
      payload,
    });
  const summary = async () =>
    (await app.inject({ method: 'GET', url: '/api/v1/candidate/billing', headers })).json().data;
  const receipts = async () =>
    (await app.inject({ method: 'GET', url: '/api/v1/candidate/billing/receipts', headers })).json().data;
  return { app, checkout, summary, receipts, robokassaCalls };
}

/** Уведомление, как его шлёт Робокасса: сумма с шестью знаками, подпись SHA256 паролем 2. */
function notification(invoiceId: number, outSum = '990.000000', password = PASSWORD_2) {
  const signature = createHash('sha256').update(`${outSum}:${invoiceId}:${password}`).digest('hex').toUpperCase();
  return new URLSearchParams({ OutSum: outSum, InvId: String(invoiceId), SignatureValue: signature }).toString();
}

type App = Awaited<ReturnType<typeof buildApp>>;
const post = (app: App, body: string) =>
  app.inject({
    method: 'POST',
    url: '/api/v1/billing/robokassa/result',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    payload: body,
  });
const get = (app: App, body: string) => app.inject({ method: 'GET', url: `/api/v1/billing/robokassa/result?${body}` });

describe('B875: разовая оплата без автоплатежей', () => {
  it('автопродление отвергается до создания счёта понятной ошибкой', async () => {
    const { checkout, robokassaCalls } = await paymentApp();
    const refused = await checkout('checkout-auto-001', { planId: 'basic', autoRenew: true });
    expect(refused.statusCode).toBe(409);
    expect(refused.json().error.code).toBe('billing_auto_renew_unavailable');
    expect(robokassaCalls).not.toHaveBeenCalled();
    // Счёт не заведён: следующая разовая оплата получает первый номер и не блокируется.
    const next = await checkout('checkout-once-001');
    expect(next.statusCode).toBe(201);
    expect(next.json().data.invoiceId).toBe(1);
  });

  it.each([
    ['POST', post],
    ['GET', get],
  ])('%s-уведомление включает тариф, отвечает OK<InvId>, повтор ничего не меняет', async (_method, send) => {
    const { app, checkout, summary, receipts } = await paymentApp();
    const created = await checkout('checkout-once-001');
    expect(created.json().data.paymentUrl).toBe('https://auth.robokassa.ru/pay/1');
    const first = await send(app, notification(1));
    expect([first.statusCode, first.body]).toEqual([200, 'OK1']);
    const paid = await summary();
    expect(paid).toMatchObject({ currentPlan: 'basic', subscription: { autoRenew: false, nextChargeAt: null } });
    const again = await send(app, notification(1));
    expect([again.statusCode, again.body]).toEqual([200, 'OK1']);
    expect(await summary()).toEqual(paid);
    expect(await receipts()).toHaveLength(1);
  });

  it('чужая сумма и чужая подпись отвергаются, тариф не включается', async () => {
    const { app, checkout, summary } = await paymentApp();
    await checkout('checkout-once-001');
    expect((await post(app, notification(1, '1.000000'))).statusCode).toBe(409);
    expect((await post(app, notification(1, '990.000000', 'wrong-password'))).statusCode).toBe(403);
    expect((await post(app, notification(2))).statusCode).toBe(404);
    expect((await summary()).currentPlan).toBe('free');
  });

  it('брошенный счёт не запирает оплату: тот же тариф получает прежнюю ссылку', async () => {
    const { checkout, robokassaCalls } = await paymentApp();
    const first = await checkout('checkout-once-001');
    const back = await checkout('checkout-once-002');
    expect(back.statusCode).toBe(200);
    expect(back.json().data).toEqual(first.json().data);
    expect(robokassaCalls).toHaveBeenCalledTimes(1);
    const other = await checkout('checkout-once-003', { planId: 'pro', autoRenew: false });
    expect(other.json().error.code).toBe('billing_payment_processing');
  });
});
