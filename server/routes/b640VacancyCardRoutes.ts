import { t } from '../../shared/i18n/t';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { ApplyTarget } from '../../shared/applyTarget';
import { applyRedirects } from '../vacancies/applyRedirect';
import { resolveVacancyApplyTarget } from '../vacancies/vacancyApplyTarget';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { withHhAttempt } from '../vacancies/hhAttemptHold';
import { withRemoteScope } from '../vacancies/clusterRemoteScope';
import { engineListReads } from './matchedVacancyList';
import { withCardPlaceItems } from '../vacancies/clusterPlaces';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import { addStoredVacancyLevels } from '../vacancies/storedVacancyLevels';
import { matchCandidateWithVacancy } from '../vacancies/vacancyMatcher';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { readB640ListContext, sessionCandidate } from './b640VacancyContext';
import { requireCabinetB640 } from './cabinetB640Flag';
import { selectionFitLimit } from './fitSelectionSweep';
import type { RouteDeps } from './deps';
import { candidatePlan, sendError, withDeps } from './helpers';
import { withShownPageFitViews } from './matchedVacancyFit';
import { startShownPageFit, withMarketSalary } from './matchedVacancyRoutes';

const BASE = '/api/v1/candidate/b640/vacancies';
const ID_MAX = 200;

type VacancyCard = MatchedVacancyItem & { readonly applyTarget: ApplyTarget | null };

type CardDeps = RouteDeps & { readonly hh: SqliteHhSessionRepository };

function cardCluster(deps: CardDeps, candidateId: string, id: string): VacancyCluster | undefined {
  const engine = deps.multiSourceEngine;
  const resolved = resolveRowVacancyCluster(engine, id);
  const cluster = resolved && withRemoteScope(resolved, (key) => engine.getVacancy?.(key));
  return cluster && withHhAttempt(cluster, deps.hh.vacancyInProgress(candidateId, id, new Date()));
}

/** Объяснение совпадения для одной вакансии — тем же сравнением, что и строка подборки. */
function cardItem(deps: CardDeps, candidateId: string, clusterId: string): VacancyCard | undefined {
  const cluster = cardCluster(deps, candidateId, clusterId);
  if (!cluster) return undefined;
  const context = readB640ListContext(deps, candidateId);
  const explanation = matchCandidateWithVacancy(
    {
      candidateId,
      targetRoles: context.targetRoles,
      confirmedSkills: context.confirmedSkills,
      confirmedFacts: [],
      ...(context.targetLevel ? { targetLevel: context.targetLevel } : {}),
    },
    cluster,
  );
  const [priced] = withMarketSalary(deps, [{ cluster, explanation }]);
  const closed = engineListReads(deps.multiSourceEngine).closedNow?.();
  const [item] = priced ? withCardPlaceItems(deps.multiSourceEngine, [priced], closed) : [];
  return (
    item && {
      ...item,
      applyTarget: resolveVacancyApplyTarget(deps.multiSourceEngine, cluster, applyRedirects.peek),
    }
  );
}

/**
 * B845: строка «Сохранённых» по id — та же, что в подборке: с уровнем и видом процента, расчёт
 * ставится по тем же правилам тарифа, что и для показанной строки списка.
 */
async function asListRow(
  deps: CardDeps,
  request: FastifyRequest,
  candidateId: string,
  item: VacancyCard,
): Promise<MatchedVacancyItem> {
  const { targetLevel } = readB640ListContext(deps, candidateId);
  const levels = addStoredVacancyLevels([item], targetLevel, (key) =>
    deps.titleParseStore.getByKey(key),
  );
  const [row = item] = await withShownPageFitViews(deps, candidateId, levels);
  const fitLimit = selectionFitLimit(await candidatePlan(deps, candidateId));
  startShownPageFit(deps, candidateId, [row], 0, fitLimit, request);
  return row;
}

/**
 * B715: карточка v04 для вакансии, которой нет в загруженной подборке кандидата — ссылка hh.ru
 * из «Своей вакансии» (`in_pool`), вакансия после отклика, переход по прямому адресу.
 */
async function getVacancyCard(deps: CardDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return reply;
  const candidate = sessionCandidate(request, reply, principal.candidate);
  if (!candidate) return reply;
  const id = (request.params as { id?: string }).id ?? '';
  const item = id && id.length <= ID_MAX ? cardItem(deps, candidate.id, id) : undefined;
  if (item) {
    const row = (request.query as { view?: string }).view === 'row';
    const data = row ? await asListRow(deps, request, candidate.id, item) : item;
    return { data, meta: { requestId: request.id } };
  }
  if (id && deps.multiSourceEngine.isKnownVacancyGone?.(id)) {
    const closedAt = deps.multiSourceEngine.goneSince?.(id);
    const details = closedAt ? { closedAt } : undefined;
    const message = t('Вакансия снята с площадки.');
    return sendError(reply, request, 410, 'vacancy_gone', message, false, undefined, details);
  }
  return sendError(reply, request, 404, 'vacancy_not_found', t('Вакансия не найдена.'), false);
}

/**
 * C5: рынок роли для шкалы «Деньги». Страница подборки оценивает только вакансии без зарплаты,
 * карточка показывает рынок и рядом с названной вилкой.
 */
async function getVacancyMarket(deps: CardDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return reply;
  const candidate = sessionCandidate(request, reply, principal.candidate);
  if (!candidate) return reply;
  const id = (request.params as { id?: string }).id ?? '';
  const cluster = id && id.length <= ID_MAX ? cardCluster(deps, candidate.id, id) : undefined;
  if (!cluster)
    return sendError(reply, request, 404, 'vacancy_not_found', t('Вакансия не найдена.'), false);
  const market = deps.marketSalaryEstimates?.estimate(
    cluster,
    (key) => deps.titleParseStore.getByKey(key) ?? undefined,
  );
  return { data: { market: market ?? null }, meta: { requestId: request.id } };
}

/** B909: дольше кандидата не держим; проверка идёт дальше и запишет результат сама. */
const LIVENESS_ANSWER_MS = 4_500;

async function withinAnswerTime(check: Promise<boolean>, request: FastifyRequest): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), LIVENESS_ANSWER_MS);
  });
  // Ошибка после ответа не должна остаться необработанной.
  check.catch((error: unknown) => {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    request.log.warn({ errorName }, 'opened-vacancy-check-failed');
  });
  try {
    return await Promise.race([check, late]);
  } finally {
    clearTimeout(timer);
  }
}

async function openedClusterGone(
  deps: CardDeps,
  request: FastifyRequest,
  cluster: VacancyCluster,
): Promise<boolean> {
  try {
    const dayOld = deps.config.livenessBeforeApply === true;
    const check = deps.multiSourceEngine.openedVacancyGone?.(cluster, dayOld);
    return check === undefined ? false : await withinAnswerTime(check, request);
  } catch (error: unknown) {
    // Сбой сверки карточку не закрывает: следующее открытие спросит снова.
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    request.log.warn({ errorName }, 'opened-vacancy-check-failed');
    return false;
  }
}

/** B797: открытая карточка сверяется с площадкой своим запросом, пока кандидат её уже читает. */
async function postVacancyLiveness(deps: CardDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return reply;
  const candidate = sessionCandidate(request, reply, principal.candidate);
  if (!candidate) return reply;
  const id = (request.params as { id?: string }).id ?? '';
  const cluster = id && id.length <= ID_MAX ? cardCluster(deps, candidate.id, id) : undefined;
  if (!cluster && !(id && deps.multiSourceEngine.isKnownVacancyGone?.(id))) {
    return sendError(reply, request, 404, 'vacancy_not_found', t('Вакансия не найдена.'), false);
  }
  const closed = cluster
    ? await openedClusterGone(deps, request, { ...cluster, id })
    : (deps.multiSourceEngine.detachedRowGone?.(id) ?? true);
  const closedAt = closed ? deps.multiSourceEngine.goneSince?.(id) : undefined;
  return { data: { closed, closedAt }, meta: { requestId: request.id } };
}

/** B787: кандидат открыл отклик — адрес трекера раскрывается одним переходом и запоминается. */
async function postApplyTarget(deps: CardDeps, request: FastifyRequest, reply: FastifyReply) {
  const principal = await requireCabinetB640(request, reply, deps);
  if (!principal) return reply;
  const candidate = sessionCandidate(request, reply, principal.candidate);
  if (!candidate) return reply;
  const id = (request.params as { id?: string }).id ?? '';
  const cluster = id && id.length <= ID_MAX ? cardCluster(deps, candidate.id, id) : undefined;
  if (!cluster)
    return sendError(reply, request, 404, 'vacancy_not_found', t('Вакансия не найдена.'), false);
  const read = () =>
    resolveVacancyApplyTarget(deps.multiSourceEngine, cluster, applyRedirects.peek);
  const target = read();
  if (target?.needsRedirect && (await applyRedirects.resolve(target.url, candidate.id))) {
    return { data: { applyTarget: read() }, meta: { requestId: request.id } };
  }
  return { data: { applyTarget: target }, meta: { requestId: request.id } };
}

export function registerB640VacancyCardRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const hh = new SqliteHhSessionRepository({
    databasePath: deps.config.databasePath,
    encryptionKey: deps.config.dataEncryptionKey,
  });
  app.addHook('onClose', async () => hh.close());
  const bound: CardDeps = { ...deps, hh };
  app.post(`${BASE}/:id/apply-target`, withDeps(bound, postApplyTarget));
  app.post(`${BASE}/:id/liveness`, withDeps(bound, postVacancyLiveness));
  app.get(`${BASE}/:id/market`, withDeps(bound, getVacancyMarket));
  app.get(`${BASE}/:id`, withDeps(bound, getVacancyCard));
}
