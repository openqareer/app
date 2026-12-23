import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCurrencyRates, setCurrencyRates } from '../currency/cbrRates';
import { registerPublicCurrencyRateRoutes } from './publicCurrencyRateRoutes';

const before = getCurrencyRates();

afterEach(() => setCurrencyRates(before));

describe('B919: курс для публичной страницы переезда', () => {
  it('отдаётся без входа и не кешируется дольше часа', async () => {
    const app = Fastify();
    registerPublicCurrencyRateRoutes(app);
    setCurrencyRates({ date: '2026-12-23', rubPerUnit: { USD: 80 } });
    const response = await app.inject({ method: 'GET', url: '/api/v1/public/currency-rates' });
    expect(response.statusCode).toBe(200);
    expect(response.json().data).toEqual({ date: '2026-12-23', rubPerUnit: { USD: 80 } });
    expect(response.headers['cache-control']).toBe('public, max-age=3600');
    await app.close();
  });

  it('пока курсов нет, пустой ответ не кешируется', async () => {
    vi.resetModules();
    const { registerPublicCurrencyRateRoutes: register } =
      await import('./publicCurrencyRateRoutes');
    const app = Fastify();
    register(app);
    const response = await app.inject({ method: 'GET', url: '/api/v1/public/currency-rates' });
    expect(response.json().data).toBeNull();
    expect(response.headers['cache-control']).toBe('no-store');
    await app.close();
  });
});
