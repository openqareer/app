import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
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

  it('пока показ выключен, страница рублёвая и без cookie', async () => {
    const get = await site({ regionPricing: false });

    const response = await get('/tariffs');

    expect(response.body).toContain('<b>990 ₽</b>');
    expect(response.headers['set-cookie']).toBeUndefined();
  });
});
