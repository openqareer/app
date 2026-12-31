import { t } from '../../shared/i18n/t';
import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { SqliteRelocationPlacesRepository } from '../candidate/sqliteRelocationPlacesRepository';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { placesSchema, russianCityRows, type RussianCityRow } from '../domain/relocationPlaces';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { csrfError, hasSafeMutationOrigin, sendError, withDeps } from './helpers';

/**
 * B672 «Релокация»: выбранные места (страны и города России) между визитами и
 * разделы трат «Не про меня». Без флага B640 адреса отвечают как
 * несуществующие; прежние маршруты релокации не меняются.
 */
type BoundDeps = RouteDeps & { readonly places: SqliteRelocationPlacesRepository };
type Handler = (deps: BoundDeps, request: FastifyRequest, reply: FastifyReply) => Promise<unknown>;

const EMPTY_PLACES = { saved: false, places: [], updatedAt: null } as const;

async function candidateOf(deps: BoundDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return null;
  if (!principal.candidate) {
    sendError(reply, request, 401, 'unauthorized', t('Нужна действующая сессия кандидата.'), false);
    return null;
  }
  return principal.candidate.id;
}

const getPlaces: Handler = async (deps, request, reply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  // Чтение ничего не пишет: без согласия список не показывается, а удаляется он
  // в транзакции отзыва согласия (SqliteRelocationQuestionnaireRepository).
  const granted = deps.candidateStore.relocationQuestionnaireRepo.getConsent(candidateId).granted;
  const data = granted ? deps.places.read(candidateId) : EMPTY_PLACES;
  return { data, meta: { requestId: request.id } };
};

const putPlaces: Handler = async (deps, request, reply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  if (!hasSafeMutationOrigin(request, deps.config)) return csrfError(request, reply);
  const parsed = placesSchema.safeParse(request.body);
  if (!parsed.success)
    return sendError(reply, request, 400, 'invalid_places', t('Проверьте список мест.'), false);
  if (!deps.candidateStore.relocationQuestionnaireRepo.getConsent(candidateId).granted)
    return sendError(
      reply,
      request,
      403,
      'relocation_consent_required',
      t('Подтвердите согласие на данные о переезде перед сохранением.'),
      false,
    );
  const data = deps.places.replace(candidateId, parsed.data.places, new Date().toISOString());
  return { data, meta: { requestId: request.id } };
};

/**
 * B1008: числа берутся из готового списка каталога (его пишет обслуживание, движок
 * держит в памяти). Счёт по строкам каталога в запросе останавливал сервер на 11–14 с.
 */
function cityRows(deps: RouteDeps): RussianCityRow[] {
  const listings = deps.multiSourceEngine.getPublicCatalogListings() ?? [];
  return russianCityRows(
    listings.filter((item) => !item.role).map((item) => ({ slug: item.place, count: item.count })),
  );
}

const getCities: Handler = async (deps, request, reply) => {
  const candidateId = await candidateOf(deps, request, reply);
  if (!candidateId) return reply;
  try {
    const cities = cityRows(deps);
    return { data: { cities }, meta: { requestId: request.id } };
  } catch (error) {
    request.log.warn({ err: error }, 'relocation-cities-unreadable');
    return sendError(reply, request, 503, 'cities_unavailable', t('Города не прочитались.'), true);
  }
};

export function registerRelocationPlacesRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const database = new DatabaseSync(deps.config.databasePath);
  database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  applySqliteBusyTimeout(database);
  app.addHook('onClose', async () => database.close());
  const bound: BoundDeps = { ...deps, places: new SqliteRelocationPlacesRepository(database) };
  const limit = { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } };
  const path = '/api/v1/candidate/career/relocation';
  app.get(`${path}/places`, limit, withDeps(bound, getPlaces));
  app.put(`${path}/places`, { ...limit, bodyLimit: 8192 }, withDeps(bound, putPlaces));
  app.get(`${path}/cities`, limit, withDeps(bound, getCities));
}
