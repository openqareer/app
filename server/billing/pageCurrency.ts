/**
 * B881: в какой валюте показать публичную страницу. Вошедший — в валюте аккаунта, гость — в
 * запомненной или по стране, поисковый робот — всегда в рублях.
 */
import type { FastifyReply, FastifyRequest } from 'fastify';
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

export type PageCurrency = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<PriceCurrency>;

export function rememberedCurrency(request: FastifyRequest): PriceCurrency | null {
  const value = request.cookies?.[PRICE_COOKIE];
  return value === 'RUB' || value === 'USD' ? value : null;
}

function isRobot(userAgent: string | undefined): boolean {
  return !userAgent || reportedBot(userAgent) !== null || ANY_ROBOT.test(userAgent);
}

export function createPageCurrency(deps: {
  readonly pricing: RegionalPricing;
  readonly authService: SessionAuth;
  readonly config: ServerConfig;
}): PageCurrency {
  const { pricing, authService, config } = deps;
  return async (request, reply) => {
    if (!pricing.enabled || isRobot(request.headers['user-agent'])) return 'RUB';
    const remembered = rememberedCurrency(request);
    const principal = await authenticateSession(request, authService, config);
    if (principal?.role === 'candidate') {
      const account = { userId: principal.userId, candidateId: principal.candidate?.id ?? null };
      return pricing.currencyFor(account, request.ip, new Date().toISOString(), remembered);
    }
    if (remembered) return remembered;
    const found = pricing.currencyByIp(request.ip);
    if (found) {
      reply.setCookie(PRICE_COOKIE, found, {
        path: '/',
        maxAge: YEAR_SECONDS,
        sameSite: 'lax',
        httpOnly: true,
        secure: config.secureCookies,
      });
    }
    return found ?? 'RUB';
  };
}
