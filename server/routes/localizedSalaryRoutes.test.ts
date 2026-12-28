/**
 * B921: зарплаты на других языках. Данные — только из готовых выборок, страницы не идут в поиск,
 * профессия ниже порога отвечает 404.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Fastify from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { CountryRole } from '../../shared/foreignSalary';
import type { CountryCatalog } from '../../shared/salaryCountryCities';
import { alternateLinks, LOCALIZABLE_PATHS, siteLanguage } from '../../shared/siteLanguages';
import { resetCountryCatalogs, setCountryCatalog } from '../salaryMarket/countryCatalogCache';
import { resetUsRoles, setUsRoles } from '../salaryMarket/countryRoles';
import { registerLocalizedSalaryRoutes, salaryTemplateFile } from './localizedSalaryRoutes';

const template =
  '<!doctype html><html><head><title>x</title><meta name="description" content=""></head>' +
  '<body>%%SALARY_CONTENT%%</body></html>';

const percentiles = (value: number) => ({
  p25: value,
  p50: value + 1000,
  p75: value + 2000,
  p90: value,
});
const role: CountryRole = {
  role: 'product-manager',
  label: 'Product Manager',
  updatedAt: '2026-12-25T10:00:00.000Z',
  figures: [
    {
      grade: 'all',
      sampleSize: 306,
      taxBasis: 'unknown',
      lower: percentiles(123_000),
      upper: percentiles(165_000),
    },
  ],
};

const catalog = (sampleSize: number): CountryCatalog => ({
  readAt: '2026-12-25T10:00:00.000Z',
  cities: [{ slug: 'berlin', label: 'Berlin', count: 11_000 }],
  localPay: {
    median: 63_000,
    low: 50_000,
    high: 80_000,
    sign: '€',
    period: 'year',
    sampleSize,
    withSalary: sampleSize,
    readAt: '2026-12-25T10:00:00.000Z',
    sources: ['greenhouse.io'],
  },
});

const root = mkdtempSync(join(tmpdir(), 'oq-salary-lang-'));
for (const code of ['en', 'de', 'es', 'fr'] as const)
  writeFileSync(join(root, salaryTemplateFile(code)), template);
const app = Fastify();

beforeAll(async () => {
  registerLocalizedSalaryRoutes(app, { staticRoot: root });
  await app.ready();
});
afterAll(async () => {
  await app.close();
  rmSync(root, { recursive: true, force: true });
});
beforeEach(() => {
  resetCountryCatalogs();
  resetUsRoles();
});

const get = (url: string) => app.inject({ method: 'GET', url });

describe('страницы зарплат на других языках', () => {
  it('до первого расчёта — страница ожидания с шапкой, 503 и Retry-After', async () => {
    for (const url of [
      '/en/salaries',
      '/en/salaries/usa',
      '/en/salaries/product-manager',
      '/de/salaries',
      '/es/salaries',
      '/fr/salaries',
    ]) {
      const response = await get(url);
      expect(response.statusCode).toBe(503);
      expect(response.headers['retry-after']).toBe('120');
      expect(response.body).toContain('<title>');
      expect(response.body).toContain('id="main"');
      expect(response.body).not.toContain('%%SALARY_CONTENT%%');
      expect(response.body).not.toContain('id="sp-pay"');
    }
    expect((await get('/de/salaries')).body).toContain('in ein paar Minuten');
  });

  it('выключатель: страницы GB, ES, FR отвечают 404, DE и US на месте', async () => {
    const off = Fastify();
    registerLocalizedSalaryRoutes(off, { staticRoot: root, foreignSalary: false });
    await off.ready();
    setUsRoles([role]);
    setCountryCatalog('US', catalog(500));
    setCountryCatalog('GB', catalog(348));
    for (const url of ['/es/salaries', '/fr/salaries', '/en/salaries/united-kingdom'])
      expect((await off.inject({ method: 'GET', url })).statusCode).toBe(404);
    const hub = await off.inject({ method: 'GET', url: '/en/salaries' });
    expect(hub.body).not.toContain('united-kingdom');
    expect((await off.inject({ method: 'GET', url: '/de/salaries' })).statusCode).toBe(503);
    setCountryCatalog('DE', catalog(137));
    expect((await off.inject({ method: 'GET', url: '/de/salaries' })).statusCode).toBe(200);
    await off.close();
  });

  it('страна: noindex, без hreflang, с валютой, выборкой, датой и городами', async () => {
    setCountryCatalog('DE', catalog(137));
    const { statusCode, body } = await get('/de/salaries');
    expect(statusCode).toBe(200);
    expect(body).toContain('<meta name="robots" content="noindex, follow">');
    expect(body).not.toContain('hreflang');
    expect(body).toContain('63.000');
    expect(body).toContain('€');
    expect(body).toContain('137');
    expect(body).toContain('2026');
    expect(body).toContain('href="/de/vacancies/berlin"');
    expect(body).not.toMatch(/href="\/(vacancies|salaries|tools)/u);
  });

  it('ниже порога: цифры нет и пустого блока нет', async () => {
    setCountryCatalog('DE', catalog(29));
    const { statusCode, body } = await get('/de/salaries');
    expect(statusCode).toBe(200);
    expect(body).not.toContain('63.000');
    expect(body).not.toContain('id="sp-pay"');
    expect(body).not.toContain('sp-faq');
  });

  it('en: хаб, страна и профессия; выпавшая профессия — 404', async () => {
    setUsRoles([role]);
    setCountryCatalog('US', { ...catalog(500), cities: [] });
    const hub = await get('/en/salaries');
    expect(hub.body).toContain('href="/en/salaries/product-manager"');
    expect(hub.body).toContain('href="/en/salaries/usa"');
    expect((await get('/en/salaries/usa')).statusCode).toBe(200);
    const page = await get('/en/salaries/product-manager');
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('$124,000');
    expect(page.body).toContain('306');
    setUsRoles([]);
    expect((await get('/en/salaries/product-manager')).statusCode).toBe(404);
  });

  it('раздел в поиск не идёт: ни hreflang, ни список переведённых страниц карты сайта', () => {
    expect(alternateLinks('/salaries')).toEqual([]);
    expect(LOCALIZABLE_PATHS).not.toContain('/salaries');
    expect(siteLanguage('pt-br').translatedPaths).not.toContain('/salaries');
    for (const code of ['en', 'de', 'es', 'fr'] as const)
      expect(siteLanguage(code).translatedPaths).toContain('/salaries');
  });
});
