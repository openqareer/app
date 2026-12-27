import { createHmac } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
import { installIpCountryResolver } from '../auth/userRegion/ipCountrySchedule';
import type { ServerConfig } from '../config';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';

// B971: собранная страница рублёвая; на других языках сервер подменяет суммы на доллары.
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
  for (const code of ['en', 'de', 'es', 'fr', 'pt-br']) {
    mkdirSync(join(directory, code));
    for (const file of ['index.html', 'tariffs.html', 'not-found.html'])
      writeFileSync(join(directory, code, file), PAGE);
  }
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
  return (url: string, headers: Record<string, string> = {}) =>
    app.inject({ method: 'GET', url, headers: { 'user-agent': BROWSER, ...headers } });
}

const RU_BROWSER = { 'accept-language': 'ru-RU,ru;q=0.9' };
const EN_BROWSER = { 'accept-language': 'en-US,en;q=0.9,ru;q=0.8' };
/** Cookie, какую ставил B881: теперь она ничего не решает. */
const oldCookie = (currency: string) => {
  const mac = createHmac('sha256', Buffer.alloc(32, 8))
    .update(`price-currency:${currency}`)
    .digest('base64url');
  return `oq_price_currency=${currency}.${mac}`;
};

describe('B971: цена на публичной странице — по языку адреса', () => {
  const RUSSIAN = ['/', '/tariffs', '/tariffs/', '/tariffs.html'];
  const FOREIGN = [
    '/en',
    '/en/',
    '/en/index.html',
    '/en/tariffs',
    '/en/tariffs/',
    '/en/tariffs.html',
    '/de/tariffs',
    '/es/tariffs',
    '/fr/tariffs',
    '/pt-br/tariffs',
  ];

  it.each(RUSSIAN)(
    '%s: рубли с зарубежного адреса, при английском браузере и старой долларовой cookie',
    async (address) => {
      const get = await site();

      const page = await get(address, { ...EN_BROWSER, cookie: oldCookie('USD') });

      expect(page.statusCode).toBe(200);
      expect(page.body).toBe(PAGE);
      expect(page.headers['set-cookie']).toBeUndefined();
      expect(String(page.headers['cache-control'])).toContain('no-store');
    },
  );

  it.each(FOREIGN)(
    '%s: доллары из России при русском браузере и старой рублёвой cookie',
    async (address) => {
      const get = await site();
      installIpCountryResolver(() => 'RU');

      const page = await get(address, { ...RU_BROWSER, cookie: oldCookie('RUB') });

      expect(page.statusCode).toBe(200);
      expect(page.body).toContain('<b>$19</b>');
      expect(page.body).toContain('data-price-currency="USD"');
      expect(page.headers['set-cookie']).toBeUndefined();
      expect(String(page.headers['cache-control'])).toContain('no-store');
    },
  );

  it('вошедший видит на публичной странице ту же цену, что гость', async () => {
    const get = await site();

    const page = await get('/tariffs', { authorization: 'Bearer whatever', ...EN_BROWSER });

    expect(page.body).toBe(PAGE);
  });

  it('робот получает ту же страницу, что и человек', async () => {
    const get = await site();
    const robot = { 'user-agent': GOOGLEBOT };

    expect((await get('/tariffs', robot)).body).toBe(PAGE);
    expect((await get('/en/tariffs', robot)).body).toContain('<b>$19</b>');
  });

  it('404 на другом языке тоже в долларах', async () => {
    const get = await site();

    const missing = await get('/en/no-such-page', RU_BROWSER);

    expect(missing.statusCode).toBe(404);
    expect(missing.body).toContain('<b>$19</b>');
  });

  it('B874: прямой файл переведённых «Вопросов» отдаётся с числами, а не с метками', async () => {
    const get = await site();

    const faq = await get('/en/faq.html', EN_BROWSER);

    expect(faq.statusCode).toBe(200);
    expect(faq.body).not.toContain('%%OQ_');
  });

  it('пока показ выключен, страницы на всех языках рублёвые', async () => {
    const get = await site({ regionPricing: false });

    expect((await get('/en/tariffs')).body).toContain('<b>990 ₽</b>');
    expect((await get('/tariffs')).body).toContain('<b>990 ₽</b>');
  });
});
