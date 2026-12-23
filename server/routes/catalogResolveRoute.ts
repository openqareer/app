/**
 * B918: `GET /vacancies/resolve.json` — куда ведёт «Найти». Ответ в сотню байт вместо того, чтобы
 * форма ждала справочник подсказок и решала по тому, успел ли он скачаться.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { CATALOG_ROOT } from '../../shared/vacancyCatalogRoutes';
import {
  resolveSearch,
  russianSearchCatalog,
  type SearchAsked,
  type SearchTarget,
} from '../vacancies/catalogSearchResolve';
import { searchIndexFor } from '../vacancies/vacancyCatalogSearch';
import type { RouteDeps } from './deps';
import { signedOutLimit } from './rateLimitPolicy';
import { TITLE_SEARCH_MAX } from './vacancyCatalogRoutes';

/** Длиннее поиск по названию не принимает. */
const MAX_TEXT = 120;

export function searchAsked(request: FastifyRequest): SearchAsked {
  const query = request.query as Record<string, unknown>;
  const text = (name: string): string => {
    const value = typeof query[name] === 'string' ? query[name].trim().replace(/\s+/g, ' ') : '';
    return value.length <= MAX_TEXT ? value : '';
  };
  return {
    role: text('role'),
    roleSlug: text('roleSlug'),
    city: text('city'),
    citySlug: text('citySlug'),
    keepTitle: text('keep') === '1',
  };
}

/** Профессия без города — это поиск по названию: без входа он ограничен, как сама страница. */
const runsTitleSearch = (request: FastifyRequest): boolean => {
  const { role, city, keepTitle } = searchAsked(request);
  return Boolean(role) && !city && !keepTitle;
};

export const resolveLimit = (app: FastifyInstance) =>
  signedOutLimit(app, { max: TITLE_SEARCH_MAX, timeWindow: '1 minute' }, runsTitleSearch);

export function sendTarget(reply: FastifyReply, target: SearchTarget) {
  return reply
    .header('Cache-Control', 'public, max-age=300')
    .type('application/json; charset=utf-8')
    .send(target);
}

export function registerCatalogResolveRoute(app: FastifyInstance, deps: RouteDeps): void {
  const onRequest = resolveLimit(app);
  app.get(`${CATALOG_ROOT}/resolve.json`, { onRequest }, async (request, reply) => {
    const engine = deps.multiSourceEngine;
    const listings = engine.getPublicCatalogListings() ?? [];
    const hasShortList = (place: string, role: string) =>
      (engine.getPublicCatalogEntriesPage({ limit: 1, place, role, knownTotal: 0 })?.items.length ??
        0) > 0;
    // Не дочитанный в срок поиск пуст, но с продолжением: считаем, что нашлось.
    const findsTitle = (title: string) => {
      const page = engine.getPublicCatalogEntriesPage({ limit: 1, title, knownTotal: 0 });
      return !page || page.items.length > 0 || page.nextCursor !== undefined;
    };
    const catalog = russianSearchCatalog(listings, searchIndexFor(listings), {
      findsTitle,
      hasShortList,
    });
    return sendTarget(reply, resolveSearch(searchAsked(request), catalog));
  });
}
