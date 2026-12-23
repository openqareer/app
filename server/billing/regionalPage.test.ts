import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
import { evaluateUserRegionFor } from '../auth/userRegion/userRegionRuntime';
import { installIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import type { ServerConfig } from '../config';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';

// B881: собранная страница рублёвая; доллары — только живому гостю не из России.
const BROWSER = 'Mozilla/5.0 (Macintosh) Safari/605.1.15';
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const PAGE = '<!doctype html><html lang="ru"><head></head><body><b>990 ₽</b></body></html>';

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
  installIpCountryResolver(null);
});

async function site(options: { regionPricing?: boolean } = {}) {
  const directory = mkdtempSync(join(tmpdir(), 'oq-usd-page-'));
  const databasePath = join(directory, 'page.db');
  for (const file of ['index.html', 'tariffs.html']) writeFileSync(join(directory, file), PAGE);
  mkdirSync(join(directory, 'en'));
  for (const file of ['en/index.html', 'en/tariffs.html', 'en/not-found.html'])
    writeFileSync(join(directory, file), PAGE);
  writeFileSync(join(directory, 'en/faq.html'), '<!doctype html><b>%%OQ_ACTIVE%%</b>');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath, candidateStore: candidates });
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
    allowedOrigins: ['http://localhost:3000'],
    seedAccounts: [],
  };
  const app = await buildApp({
    config,
    coachProvider: { createTurn: async () => Promise.reject(new Error('no model')) },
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
    () => app.close(),
  );
  const get = (url: string, headers: Record<string, string> = {}) =>
    app.inject({ method: 'GET', url, headers: { 'user-agent': BROWSER, ...headers } });
  /** Регистрация и вход тем же браузером: регион аккаунта считает B861. */
  const signUp = async (headers: Record<string, string>) => {
    await auth.seedAccounts(
      [{ username: 'guest', password: 'guest-password-for-tests', role: 'candidate' }],
      candidates,
    );
    const login = await auth.login('guest', 'guest-password-for-tests');
    if (!login) throw new Error('login failed');
    await evaluateUserRegionFor(
      { config, candidateStore: candidates },
      { headers, ip: '127.0.0.1', log: app.log },
      { candidateId: login.principal.candidate?.id, force: true },
    );
    const billing = await get('/api/v1/candidate/billing', {
      ...headers,
      authorization: `Bearer ${login.sessionToken}`,
    });
    return billing.json().data.priceCurrency as string;
  };
  return Object.assign(get, { signUp });
}

describe('B881: цена на публичной странице', () => {
  it.each(['/', '/tariffs'])('гость из США на %s видит доллары и запоминает их', async (url) => {
    const get = await site();

    const response = await get(url);

    expect(response.body).toContain('<b>$19</b>');
    expect(response.body).toContain('data-price-currency="USD"');
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(String(response.headers['set-cookie'])).toContain('oq_price_currency=USD.');
  });

  it('запомненная валюта главнее страны: в поездке цена та же', async () => {
    const get = await site();
    const first = await get('/tariffs');
    const cookie = String(first.headers['set-cookie']).split(';')[0]!;
    installIpCountryResolver(() => 'RU');

    const response = await get('/tariffs', { cookie });

    expect(response.body).toContain('<b>$19</b>');
  });

  it.each(['RUB', 'RUB.0000', 'USD'])('самодельной cookie «%s» не верим', async (value) => {
    const get = await site();

    const response = await get('/tariffs', { cookie: `oq_price_currency=${value}` });

    // Гость из США не выбирает себе рубли: cookie выставляет только сервер.
    expect(response.body).toContain('<b>$19</b>');
    expect(String(response.headers['set-cookie'])).toContain('oq_price_currency=USD.');
  });

  it('робот получает ту же рублёвую страницу, что и россиянин', async () => {
    const get = await site();
    const robot = await get('/tariffs', { 'user-agent': GOOGLEBOT });
    installIpCountryResolver(() => 'RU');
    const russian = await get('/tariffs');

    expect(robot.body).toBe(russian.body);
    expect(robot.body).toContain('<b>990 ₽</b>');
    expect(robot.headers['set-cookie']).toBeUndefined();
  });

  it('B874: на страницах другого языка робот видит доллары, на русских рубли', async () => {
    const get = await site();
    const robot = { 'user-agent': GOOGLEBOT };
    installIpCountryResolver(() => 'RU');

    for (const address of [
      '/en/tariffs',
      '/en',
      '/en/tariffs?x=1',
      '/de/tariffs',
      '/es',
      '/pt-br/tariffs',
      '/fr',
    ]) {
      const page = await get(address, robot);
      expect(page.body, address).toContain('<b>$19</b>');
      expect(page.headers['set-cookie']).toBeUndefined();
    }
    for (const address of ['/tariffs', '/']) {
      expect((await get(address, robot)).body, address).toContain('<b>990 ₽</b>');
    }
    // Человек из России на английской странице по-прежнему получает рубли.
    expect((await get('/en/tariffs')).body).toContain('<b>990 ₽</b>');
  });

  it('B874: пока региональные цены выключены, робот видит рубли и на /en', async () => {
    const get = await site({ regionPricing: false });
    expect((await get('/en/tariffs', { 'user-agent': GOOGLEBOT })).body).toContain('990 ₽');
  });

  it.each([
    ['русский браузер из Германии', 'ru-RU,ru;q=0.9', 'DE', 'RUB'],
    ['россиянин с VPN в США', 'ru-RU,ru;q=0.9,en;q=0.8', 'US', 'RUB'],
    ['английский браузер из Германии', 'en-US,en;q=0.9', 'DE', 'USD'],
    ['английский браузер из России', 'en-US,en;q=0.9', 'RU', 'RUB'],
  ])('%s: до и после регистрации одна валюта', async (_, language, country, currency) => {
    const get = await site();
    installIpCountryResolver(() => country);
    const headers = { 'accept-language': language };

    const guest = await get('/tariffs', headers);

    expect(guest.body).toContain(currency === 'USD' ? '<b>$19</b>' : '<b>990 ₽</b>');
    const cookie = String(guest.headers['set-cookie']).split(';')[0]!;
    expect(cookie).toContain(`oq_price_currency=${currency}.`);
    expect(await get.signUp({ ...headers, cookie })).toBe(currency);
  });

  it('страницы на другом языке и их 404 показывают цену по тому же правилу', async () => {
    const get = await site();
    const headers = { 'accept-language': 'en-US,en;q=0.9' };

    const tariffs = await get('/en/tariffs', headers);
    const missing = await get('/en/no-such-page', headers);

    expect(tariffs.body).toContain('<b>$19</b>');
    expect(missing.statusCode).toBe(404);
    expect(missing.body).toContain('<b>$19</b>');
  });

  it('B874: прямой файл переведённых «Вопросов» отдаётся с числами, а не с метками', async () => {
    const get = await site();

    const faq = await get('/en/faq.html', { 'accept-language': 'en-US,en;q=0.9' });

    expect(faq.statusCode).toBe(200);
    expect(faq.body).not.toContain('%%OQ_');
  });

  // Один адрес с косой чертой на конце или прямой файл не должен обходить цену региона.
  const ADDRESSES = [
    '/en',
    '/en/',
    '/en/index.html',
    '/en/tariffs',
    '/en/tariffs/',
    '/tariffs',
    '/tariffs/',
    '/tariffs.html',
    '/en/tariffs.html',
  ];

  it.each(ADDRESSES)('%s: из-за рубежа доллары и cookie', async (address) => {
    const get = await site();

    const guest = await get(address, { 'accept-language': 'en-US,en;q=0.9' });

    expect(guest.statusCode).toBe(200);
    expect(guest.body).toContain('<b>$19</b>');
    expect(guest.body).toContain('data-price-currency="USD"');
    expect(String(guest.headers['set-cookie'])).toContain('oq_price_currency=USD.');
    expect(String(guest.headers['cache-control'])).toContain('no-store');
  });

  it.each(ADDRESSES)('%s: из России рубли, страница как собрана', async (address) => {
    const get = await site();
    installIpCountryResolver(() => 'RU');

    const guest = await get(address, { 'accept-language': 'ru-RU,ru;q=0.9' });

    expect(guest.statusCode).toBe(200);
    expect(guest.body).toBe(PAGE);
  });

  it('прямая страница без цены не требует валюты и не запоминает её', async () => {
    const get = await site();

    const bot = await get('/', { 'user-agent': GOOGLEBOT });

    expect(bot.body).toBe(PAGE);
    expect(bot.headers['set-cookie']).toBeUndefined();
  });

  it('пока показ выключен, страница рублёвая и без cookie', async () => {
    const get = await site({ regionPricing: false });

    const response = await get('/tariffs');

    expect(response.body).toContain('<b>990 ₽</b>');
    expect(response.headers['set-cookie']).toBeUndefined();
  });
});
