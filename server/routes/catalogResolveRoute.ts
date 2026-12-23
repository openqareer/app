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

export function sendTarget(reply: FastifyReply, target: SearchTarget) {
  return reply
    .header('Cache-Control', 'public, max-age=300')
    .type('application/json; charset=utf-8')
    .send(target);
}

export function registerCatalogResolveRoute(app: FastifyInstance, deps: RouteDeps): void {
  app.get(`${CATALOG_ROOT}/resolve.json`, async (request, reply) => {
    const engine = deps.multiSourceEngine;
    const listings = engine.getPublicCatalogListings() ?? [];
    const hasShortList = (place: string, role: string) =>
      (engine.getPublicCatalogEntriesPage({ limit: 1, place, role })?.items.length ?? 0) > 0;
    const catalog = russianSearchCatalog(listings, searchIndexFor(listings), hasShortList);
    return sendTarget(reply, resolveSearch(searchAsked(request), catalog));
  });
}
