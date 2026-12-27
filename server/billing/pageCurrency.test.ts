import type { FastifyRequest } from 'fastify';
import { describe, expect, it } from 'vitest';
import { createPageCurrency } from './pageCurrency';

const request = (url: string) => ({ url }) as FastifyRequest;

describe('B971: валюта публичной страницы — по языку адреса', () => {
  it.each([
    ['/', 'RUB'],
    ['/tariffs', 'RUB'],
    ['/tariffs?utm=en', 'RUB'],
    ['/en', 'USD'],
    ['/de/tariffs', 'USD'],
    ['/es/', 'USD'],
    ['/fr/tariffs#top', 'USD'],
    ['/pt-br/tariffs', 'USD'],
  ])('%s: %s', (url, currency) => {
    expect(createPageCurrency({ pricing: { enabled: true } })(request(url))).toBe(currency);
  });

  it('пока показ выключен, рубли на любом языке', () => {
    expect(createPageCurrency({ pricing: { enabled: false } })(request('/en/tariffs'))).toBe('RUB');
  });
});
