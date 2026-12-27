import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEGAL_PACK_VERSION_ID } from '../../shared/legalRegistry';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
import { installIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import type { ServerConfig } from '../config';
import { writeCurrencyRates } from '../currency/cbrRates';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';

// B881: долларовая цена, рублёвый счёт. Робокасса подменена: наружу ничего не уходит.
const PASSWORD_2 = 'second-test-password';
const ORIGIN = 'http://localhost:3000';
const CHECKOUTS = '/api/v1/candidate/billing/checkouts';

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
  vi.unstubAllGlobals();
  installIpCountryResolver(null);
});

async function usaApp(options: { regionPricing?: boolean; language?: 'ru' | 'en' } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'oq-usd-'));
  const databasePath = join(directory, 'pay.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath, candidateStore: candidates });
  await auth.seedAccounts(
    [{ username: 'payer', password: 'payer-password-for-tests', role: 'candidate' }],
    candidates,
  );
  const login = await auth.login('payer', 'payer-password-for-tests');
  if (!login) throw new Error('login failed');
  const setLanguage = (language: 'ru' | 'en') =>
    auth.saveInterfaceLanguage(login.principal.userId, language);
  await setLanguage(options.language ?? 'en');
  const database = new DatabaseSync(databasePath);
  const rate = (usd: number) =>
    writeCurrencyRates(
      database,
      { date: new Date().toISOString().slice(0, 10), rubPerUnit: { USD: usd } },
      new Date(),
    );
  const invoices: Array<{ OutSum: number }> = [];
  vi.stubGlobal('fetch', async (url: unknown, init?: { body?: string }) => {
    if (!String(url).includes('robokassa')) throw new Error('unexpected request');
    const token = JSON.parse(init?.body ?? '""') as string;
    const invoice = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as {
      InvId: number;
      OutSum: number;
    };
    invoices.push(invoice);
    return new Response(
      JSON.stringify({
        isSuccess: true,
        invId: invoice.InvId,
        url: `https://auth.robokassa.ru/pay/${invoice.InvId}`,
      }),
    );
  });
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
    cabinetB640Usernames: ['payer'],
    englishUsernames: ['payer'],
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
      paymentMethods: ['BankCard'],
    },
  };
  const app = await buildApp({
    config,
    coachProvider: { createTurn: async () => Promise.reject(new Error('no model')) },
    serveStatic: false,
    candidateStore: candidates,
    authService: auth,
    regionPricing: options.regionPricing ?? true,
  });
  await app.ready();
  installIpCountryResolver(() => 'US');
  cleanups.push(
    () => rmSync(directory, { recursive: true, force: true }),
    () => candidates.close(),
    () => auth.close(),
    () => database.close(),
    () => app.close(),
  );
  const headers = { authorization: `Bearer ${login.sessionToken}`, origin: ORIGIN };
  const checkout = (key: string, extra: Record<string, string> = {}, planId = 'basic') =>
    app.inject({
      method: 'POST',
      url: CHECKOUTS,
      headers: { ...headers, 'idempotency-key': key, 'accept-language': 'en-US,en;q=0.9' },
      payload: { planId, autoRenew: false, ...extra },
    });
  const result = (invoiceId: number, outSum: string) =>
    app.inject({
      method: 'POST',
      url: '/api/v1/billing/robokassa/result',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      payload: new URLSearchParams({
        OutSum: outSum,
        InvId: String(invoiceId),
        SignatureValue: createHash('sha256')
          .update(`${outSum}:${invoiceId}:${PASSWORD_2}`)
          .digest('hex'),
      }).toString(),
    });
  const get = async (url: string) =>
    (await app.inject({ method: 'GET', url, headers })).json().data;
  return { checkout, result, get, rate, invoices, database, setLanguage };
}

describe('B881: оплата из-за рубежа', () => {
  it('B845: кабинету из-за рубежа сервер отдаёт долларовые цены тарифов', async () => {
    const { get } = await usaApp();

    const summary = await get('/api/v1/candidate/billing');

    expect(summary.priceCurrency).toBe('USD');
    const prices = Object.fromEntries(
      (summary.plans as { id: string; priceMinor: number; priceCurrency: string }[]).map((plan) => [
        plan.id,
        `${plan.priceMinor} ${plan.priceCurrency}`,
      ]),
    );
    expect(prices).toEqual({ basic: '1900 USD', pro: '3900 USD', max: '7900 USD' });
  });

  it('счёт в рублях по курсу, в истории — те доллары, что видел человек', async () => {
    const { checkout, result, get, rate, invoices, database } = await usaApp();
    rate(83.36);

    const created = (await checkout('usd-checkout-1')).json().data;

    expect(created).toMatchObject({
      amountKopecks: 158_384,
      currency: 'RUB',
      priceCurrency: 'USD',
      priceMinor: 1_900,
    });
    expect(invoices[0]!.OutSum).toBe(1583.84);
    expect((await result(created.invoiceId, '1900.00')).statusCode).toBe(409);
    expect((await result(created.invoiceId, '1583.840000')).body).toBe(`OK${created.invoiceId}`);
    const receipts = await get('/api/v1/candidate/billing/receipts');
    expect(receipts[0]).toMatchObject({ priceCurrency: 'USD', priceMinor: 1_900 });
    expect(
      database.prepare('SELECT fx_rate, legal_version FROM billing_invoices').get(),
    ).toMatchObject({ fx_rate: 83.36, legal_version: LEGAL_PACK_VERSION_ID });
  });

  it('повтор с тем же ключом после смены курса отдаёт тот же счёт', async () => {
    const { checkout, rate } = await usaApp();
    rate(83.36);
    const first = (await checkout('usd-checkout-2')).json().data;
    rate(84);

    const repeat = await checkout('usd-checkout-2');

    expect(repeat.json().data.invoiceId).toBe(first.invoiceId);
  });

  it('новый ключ после смены курса возвращает ту же неоплаченную ссылку', async () => {
    const { checkout, rate, invoices } = await usaApp();
    rate(83.36);
    const first = (await checkout('usd-checkout-4')).json().data;
    rate(84);

    const again = (await checkout('usd-checkout-5')).json().data;

    expect(again.invoiceId).toBe(first.invoiceId);
    expect(invoices).toHaveLength(1);
  });

  it('курс пропал — повтор с тем же ключом всё равно отдаёт ссылку', async () => {
    const { checkout, rate, database } = await usaApp();
    rate(83.36);
    const first = (await checkout('usd-checkout-6')).json().data;
    database.exec('DELETE FROM currency_rates');

    const repeat = await checkout('usd-checkout-6');

    expect(repeat.json().data.invoiceId).toBe(first.invoiceId);
  });

  it('курса нет — счёта нет, обычная ошибка', async () => {
    const { checkout, invoices } = await usaApp();

    const response = await checkout('usd-checkout-3');

    expect(response.statusCode).toBe(503);
    expect(response.json().error.message).toBe('Couldn’t create a payment link.');
    expect(invoices).toEqual([]);
  });

  it('пока показ выключен, из США счёт прежний рублёвый', async () => {
    const { checkout, get, rate } = await usaApp({ regionPricing: false });
    rate(83.36);

    expect((await checkout('rub-checkout-1')).json().data).toMatchObject({
      amountKopecks: 99_000,
      priceCurrency: 'RUB',
    });
    expect((await get('/api/v1/candidate/billing')).priceCurrency).toBe('RUB');
  });
});

describe('B971: цена кабинета и счёта — по языку интерфейса', () => {
  it('русский интерфейс с зарубежного адреса: рубли в кабинете и в счёте', async () => {
    const { checkout, get, rate, database } = await usaApp({ language: 'ru' });
    rate(83.36);
    database
      .prepare(
        'INSERT INTO billing_price_currency (user_id, currency, locked_at) SELECT id, ?, ? FROM users',
      )
      .run('USD', new Date().toISOString());

    expect((await get('/api/v1/candidate/billing')).priceCurrency).toBe('RUB');
    expect((await checkout('ru-checkout-1')).json().data).toMatchObject({
      amountKopecks: 99_000,
      priceCurrency: 'RUB',
      priceMinor: 99_000,
    });
  });

  it('английский интерфейс с российского адреса: доллары', async () => {
    const { get } = await usaApp({ language: 'en' });
    installIpCountryResolver(() => 'RU');

    expect((await get('/api/v1/candidate/billing')).priceCurrency).toBe('USD');
  });

  it('счёт равен показанной цене: другая валюта в заявке счёта не создаёт', async () => {
    const { checkout, rate, invoices, setLanguage } = await usaApp({ language: 'ru' });
    rate(83.36);
    await setLanguage('en');

    const stale = await checkout('stale-checkout-1', { shownCurrency: 'RUB' });

    expect(stale.statusCode).toBe(409);
    expect(stale.json().error.code).toBe('billing_price_changed');
    expect(invoices).toEqual([]);
    const fresh = await checkout('fresh-checkout-1', { shownCurrency: 'USD' });
    expect(fresh.json().data).toMatchObject({ priceCurrency: 'USD', priceMinor: 1_900 });
  });

  it('оплаченная долларовая подписка остаётся в долларах и в русском кабинете', async () => {
    const { checkout, result, get, rate, setLanguage } = await usaApp({ language: 'en' });
    rate(83.36);
    const first = (await checkout('paid-usd-1')).json().data;
    await result(first.invoiceId, '1583.840000');
    await setLanguage('ru');

    const summary = await get('/api/v1/candidate/billing');

    expect(summary.priceCurrency).toBe('USD');
    const upgrade = await checkout('upgrade-usd-1', { shownCurrency: 'USD' }, 'pro');
    expect(upgrade.json().data).toMatchObject({ priceCurrency: 'USD', priceMinor: 3_900 });
  });
});
