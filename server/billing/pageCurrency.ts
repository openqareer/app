/**
 * B881: в какой валюте показать публичную страницу. Вошедший — в валюте аккаунта, гость — в
 * запомненной или по стране, поисковый робот — всегда в рублях.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { SOURCE_SITE_LANGUAGE, splitSitePath } from '../../shared/siteLanguages';
import type { PriceCurrency } from '../../shared/tariffPrices';
import { authenticateSession } from '../routes/helpers';
import type { SessionAuth } from '../auth/authService';
import type { ServerConfig } from '../config';
import { reportedBot } from '../observability/reportedSeoBots';
import type { RegionalPricing } from './regionalPricing';

export const PRICE_COOKIE = 'oq_price_currency';
const YEAR_SECONDS = 365 * 24 * 60 * 60;
/** Кроме известных по именам: всё, что собирает страницы или строит по ним превью. */
const ANY_ROBOT = /bot\b|bot\/|crawl|spider|slurp|preview|facebookexternalhit|headless/iu;

export type PageCurrency = (request: FastifyRequest, reply: FastifyReply) => Promise<PriceCurrency>;

/**
 * Подпись: валюту выбирает сервер по стране, а не сам гость правкой cookie — рублёвая цена
 * дешевле долларовой.
 */
function signed(currency: PriceCurrency, key: Buffer): string {
  const mac = createHmac('sha256', key).update(`price-currency:${currency}`).digest('base64url');
  return `${currency}.${mac}`;
}

export function rememberedCurrency(request: FastifyRequest, key: Buffer): PriceCurrency | null {
  const value = Buffer.from(request.cookies?.[PRICE_COOKIE] ?? '');
  return (
    (['RUB', 'USD'] as const).find((currency) => {
      const expected = Buffer.from(signed(currency, key));
      return value.length === expected.length && timingSafeEqual(value, expected);
    }) ?? null
  );
}

function defaultCurrency(url: string): PriceCurrency {
  return splitSitePath(url.split(/[?#]/u)[0] ?? '/').code === SOURCE_SITE_LANGUAGE ? 'RUB' : 'USD';
}

export function isRobot(userAgent: string | undefined): boolean {
  return !userAgent || reportedBot(userAgent) !== null || ANY_ROBOT.test(userAgent);
}

export function createPageCurrency(deps: {
  readonly pricing: RegionalPricing;
  readonly authService: SessionAuth;
  readonly config: ServerConfig;
}): PageCurrency {
  const { pricing, authService, config } = deps;
  const resolve: PageCurrency = async (request, reply) => {
    if (!pricing.enabled) return 'RUB';
    // B874: на страницах другого языка робот видит доллары, как посетитель из США.
    if (isRobot(request.headers['user-agent'])) return defaultCurrency(request.url);
    const remembered = rememberedCurrency(request, config.dataEncryptionKey);
    const language = request.headers['accept-language'] ?? null;
    const now = new Date().toISOString();
    const principal = await authenticateSession(request, authService, config);
    if (principal?.role === 'candidate') {
      const account = {
        userId: principal.userId,
        candidateId: principal.candidate?.id ?? null,
        readOnly: principal.impersonatedBy !== undefined,
      };
      return pricing.currencyFor(account, request.ip, now, remembered, language);
    }
    if (remembered) return remembered;
    const found = pricing.guestCurrency(request.ip, language, now);
    if (found) {
      reply.setCookie(PRICE_COOKIE, signed(found, config.dataEncryptionKey), {
        path: '/',
        maxAge: YEAR_SECONDS,
        sameSite: 'lax',
        httpOnly: true,
        secure: config.secureCookies,
      });
    }
    // B874: страну определить нечем — другой язык показывает доллары, как роботу; не запоминаем.
    return found ?? defaultCurrency(request.url);
  };
  // Цена — не повод отдать вместо страницы ошибку: при сбое базы показываем рубли.
  return async (request, reply) => {
    try {
      return await resolve(request, reply);
    } catch (error) {
      request.log.error(
        { errorName: error instanceof Error ? error.name : 'UnknownError' },
        'billing_page_currency_failed',
      );
      return 'RUB';
    }
  };
}
