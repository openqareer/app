/**
 * B971: в какой валюте показать публичную страницу — по языку её адреса. Адрес посетителя,
 * язык браузера, cookie и вход в аккаунт цену не меняют, поэтому у одного адреса она одна.
 */
import type { FastifyRequest } from 'fastify';
import { splitSitePath } from '../../shared/siteLanguages';
import { currencyForLanguage, type PriceCurrency } from '../../shared/tariffPrices';
import type { RegionalPricing } from './regionalPricing';

export type PageCurrency = (request: FastifyRequest) => PriceCurrency;

export function createPageCurrency(deps: {
  readonly pricing: Pick<RegionalPricing, 'enabled'>;
}): PageCurrency {
  return (request) => {
    if (!deps.pricing.enabled) return 'RUB';
    const path = request.url.split(/[?#]/u)[0] ?? '/';
    return currencyForLanguage(splitSitePath(path).code);
  };
}
