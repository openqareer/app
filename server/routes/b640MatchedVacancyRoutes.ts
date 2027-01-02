import type { ParsedUrlQuery } from 'node:querystring';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  B640_SORT_DIRECTIONS,
  B640_SORT_KEYS,
} from '../../shared/b640Vacancies';
import { meetsMonthlySalaryMinimum } from '../../shared/monthlySalaryMinimum';
import { DEFAULT_VACANCY_SORT, type VacancySort } from '../../shared/vacancySort';
import { getCurrencyRates } from '../currency/cbrRates';
import { sortMatchedByColumn, type ColumnSortKey } from '../vacancies/matchedColumnSort';
import { cachedMatchedSourceRegistry } from '../vacancies/matchedSourceRegistryCache';
import {
  matchedVacanciesQuerySchema,
  type MatchedVacancyFilters,
} from '../vacancies/matchedVacancyFilters';
import { trim } from '../vacancies/matchedVacancyPage';
import { matchedBuildCounts, readMatchedSnapshot } from '../vacancies/matchedPoolContext';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { VacancyMatchUnavailable } from '../vacancies/vacancyMatchReader';
import { addStoredVacancyLevels } from '../vacancies/storedVacancyLevels';
import {
  campaignMeta,
  invalidQuery,
  nextOffsetOf,
  pagingSchema,
  profileIsEmpty,
  readB640ListContext,
  sessionCandidate,
  type B640ListContext,
} from './b640VacancyContext';
import { requireCabinetB640 } from './cabinetB640Flag';
import type { RouteDeps } from './deps';
import { withFilteredDates, type FacetsSource } from './matchedVacancyPart';
import { withOrderedPercents, withShownPageFitViews, withWantedCompanyOrder } from './matchedVacancyFit';
import { engineListReads, withoutClosedFromOldList, type MatchedList } from './matchedVacancyList';
import { withCardPlaceItems } from '../vacancies/clusterPlaces';
import { fitWorkIds, prepareMatchedRead, startFitWork, startShownPageFit, withMarketSalary } from './matchedVacancyRoutes';
import { createListPages } from './b640ListPages';
import { listYieldWaitMs, readListWithin } from './b640ListBuild';
import { readB640Sealed } from './b640SealedAnswer';
import { careerTimeZone, withinLastDays } from './careerRoleCounts';
import { selectionFitLimit } from './fitSelectionSweep';
import { candidatePlan, withDeps } from './helpers';
import { titleFactsCount } from './matchedFitRelevance';
import { withRequestScopedCandidateReads } from './requestScopedCandidateReads';


/** Валюты фильтра «Зарплата» списка (MoneyCurrency без «как в вакансии» — она считается в рублях). */
const MONEY_FILTER_CURRENCIES = ['RUB', 'USD', 'EUR', 'AED'] as const;

const querySchema = matchedVacanciesQuerySchema
  .omit({ sort: true, dir: true, offset: true })
  .extend({
    ...pagingSchema,
    sort: z.enum(B640_SORT_KEYS).default('fit'),
    direction: z.enum(B640_SORT_DIRECTIONS).default('desc'),
    /**
     * B726: фильтр «Дата» на сервере — те же дни и та же граница дня, что у числа роли «Карьеры».
     * Без него в серверном порядке число подборки с «Датой» было неизвестно, пока не дочитаны все порции.
     */
    days: z.coerce.number().int().min(0).max(366).optional(),
    tz: z.string().max(64).optional(),
    /**
     * B765 (B645 s07): «Зарплата от» в месяц, в валюте `moneyCurrency`, — тоже на сервере, иначе
     * «Показать N» и «осталось N» не знали числа, пока подборка не дочитана.
     */
    money: z.coerce.number().int().min(1).max(1_000_000_000).optional(),
    moneyCurrency: z.enum(MONEY_FILTER_CURRENCIES).default('RUB'),
    /** Первое чтение списка: роли поиска подставляет сервер и называет их в `meta.roles`. */
    roles: z.literal('campaign').optional(),
  });
type Query = z.infer<typeof querySchema>;

/**
 * Список строится ровно с тем выбором, который взял бы прежний маршрут: запомненная сортировка
 * читается без записи. Так ключ запечатанной строки и список в памяти те же, и новый маршрут
 * ничего в них не меняет. Порядок запроса ложится в памяти поверх готового списка.
 */
function savedOrder(deps: RouteDeps, candidateId: string): VacancySort {
  return deps.candidateStore.getCandidateWorkspace(candidateId)?.vacancySort ?? DEFAULT_VACANCY_SORT;
}

/** Только фильтры подборки: страница и сортировка запроса не входят в ключ списка. */
function listFilters(deps: RouteDeps, candidateId: string, query: Query, order: VacancySort): MatchedVacancyFilters {
  const { region, level, source, role, remote, place, placeRemote, where, remoteFrom, relocation } = query;
  // Выключенное условие в выбор не входит: ключи готовых списков остаются прежними.
  const relocationHelp =
    query.relocationHelp && deps.candidateStore.decisionProfileRepo.get(candidateId)?.relocationHelpOnly
      ? { relocationHelp: query.relocationHelp }
      : {};
  return { offset: 0, region, level, source, role, remote, place, placeRemote, where, remoteFrom, relocation, ...relocationHelp, sort: order.by, dir: order.dir };
}

/**
 * B776: основной вид подборки — только роли. Его список пишется в запечатанную строку, как у
 * прежнего маршрута, иначе после перезапуска первое открытие строило его заново (прод 23.11,
 * 13 ролей — 14–18 с). Сужающие фильтры не пишутся (B674): строк на кандидата четыре, и выбор
 * фильтров вытеснял бы общий список. Ключ строки — тот же выбор, что у чтения (`readB640Sealed`).
 */
function sealsMainView(filters: MatchedVacancyFilters): boolean {
  const { region, level, source, place, where, remote, placeRemote, remoteFrom, relocation, relocationHelp } = filters;
  return !remote && !placeRemote && !remoteFrom && !relocation && !relocationHelp && [region, level, source, place, where].every((values) => !values?.length);
}

function emptyResponse(request: FastifyRequest, query: Query, context: B640ListContext) {
  return {
    data: [],
    meta: {
      requestId: request.id,
      reason: 'candidate_profile_unconfirmed',
      sort: { by: query.sort, direction: query.direction },
      total: 0,
      offset: query.offset,
      limit: query.limit,
      nextOffset: null,
      campaign: campaignMeta(context.campaign),
    },
  };
}

const builtTiming = (list: MatchedList) => ({
  prepareMs: list.prepareMs,
  listMs: list.listMs,
  yieldWaitMs: listYieldWaitMs(list),
  phasesMs: list.phasesMs,
});

/** How long the screen's request waits for each step before it answers «собираем». */
interface ListWaits {
  readonly snapshotMs: number;
  readonly listMs: number;
}

async function readList(
  deps: RouteDeps,
  request: Pick<FastifyRequest, 'log'>,
  candidateId: string,
  context: B640ListContext,
  query: Query,
  waits?: ListWaits,
) {
  const startedAt = performance.now();
  const order = savedOrder(deps, candidateId);
  const filters = listFilters(deps, candidateId, query, order);
  const read = await prepareMatchedRead(deps, candidateId, context.targetRoles, order, request.log, context.campaign.homePlace);
  const snapshotAt = performance.now();
  const snapshot = await readMatchedSnapshot(
    deps.multiSourceEngine,
    candidateId,
    context.confirmedSkills,
    context.targetRoles,
    context.targetLevel,
    context.geography,
    waits ? { waitMs: waits.snapshotMs } : {},
  );
  const listAt = performance.now();
  const listReads = engineListReads(deps.multiSourceEngine);
  const input = {
    ...context,
    candidateStore: deps.candidateStore,
    titleParseStore: deps.titleParseStore,
    candidateId,
    snapshot,
    filters,
    sourceRegistry: cachedMatchedSourceRegistry(deps.multiSourceEngine).registry,
    order: read.order,
    seal: sealsMainView(filters),
    ...listReads,
  };
  const listWait = waits && { pool: deps.multiSourceEngine, waitMs: waits.listMs };
  const built = await readListWithin(input, request.log, listWait);
  if (!built) return undefined;
  const { list: held, served } = built;
  const list = served === 'built' ? held : withoutClosedFromOldList(held, listReads.closedNow, request.log);
  const timing: ListReadTiming = {
    served,
    setupMs: roundMs(snapshotAt - startedAt),
    snapshotMs: roundMs(listAt - snapshotAt),
    listReadMs: roundMs(performance.now() - listAt),
    ...(served === 'built' ? builtTiming(list) : {}),
  };
  return { list, saved: order, fitLimit: read.fitLimit, targetLevel: read.targetLevel, timing };
}

/** B770: what the b640 list spent, by step; built lists carry their phases. */
interface ListReadTiming {
  readonly served: string;
  readonly setupMs: number;
  readonly snapshotMs: number;
  readonly listReadMs: number;
  readonly prepareMs?: number;
  readonly listMs?: number;
  /** Part of `listMs` spent between the slices of work, waiting for the event loop (B940). */
  readonly yieldWaitMs?: number;
  readonly phasesMs?: Readonly<Record<string, number>>;
}

const roundMs = (ms: number): number => Number(ms.toFixed(2));

interface PageSpent {
  readonly orderMs: number;
  readonly pageMs: number;
  readonly liveMs: number;
}

/** B879: города строк страницы; снятые записи — те же, что отсеивает список. */
function withPlaces<T extends MatchedVacancyItem>(deps: RouteDeps, rows: readonly T[]): T[] {
  const closed = engineListReads(deps.multiSourceEngine).closedNow?.();
  return withCardPlaceItems(deps.multiSourceEngine, rows, closed);
}

/** Строки страницы с уровнями, разбором и деньгами; `liveMs` — разбор показанных строк. */
async function shownPage(
  deps: RouteDeps,
  candidateId: string,
  rows: Rows,
  query: Query,
  targetLevel: B640ListContext['targetLevel'],
) {
  const shown = rows.slice(query.offset, query.offset + query.limit).map(trim);
  const levels = addStoredVacancyLevels(shown, targetLevel, (key) => deps.titleParseStore.getByKey(key));
  const liveStartedAt = performance.now();
  const live = await withShownPageFitViews(deps, candidateId, levels);
  const liveMs = performance.now() - liveStartedAt;
  const priced = withMarketSalary(deps, withOrderedPercents(live, rows.slice(query.offset)));
  // B879: города — по всем участникам кластера, только для показанных строк.
  const data = withPlaces(deps, priced);
  return { shown, live, data, liveMs };
}

const pageSpent = (orderStartedAt: number, pageStartedAt: number, liveMs: number): PageSpent => ({
  orderMs: pageStartedAt - orderStartedAt,
  pageMs: performance.now() - pageStartedAt,
  liveMs,
});

function logListTiming(
  deps: RouteDeps,
  request: FastifyRequest,
  candidateId: string,
  query: Query,
  timing: ListReadTiming,
  spent: PageSpent,
): void {
  request.log.info(
    {
      ...timing,
      builds: matchedBuildCounts(deps.multiSourceEngine, candidateId),
      orderMs: roundMs(spent.orderMs),
      pageMs: roundMs(spent.pageMs),
      liveMs: roundMs(spent.liveMs),
      offset: query.offset,
      sort: query.sort,
      titleFacts: titleFactsCount(),
      heapUsedMb: Math.round(process.memoryUsage().heapUsed / 1_048_576),
    },
    'b640-matched-timing',
  );
}

type Rows = readonly MatchedVacancyItem[];

const inPageOrder = createListPages();

/** Порядок «Совпадение» или «Деньги» поверх готового списка. */
async function reordered(
  deps: RouteDeps,
  request: Pick<FastifyRequest, 'log'>,
  candidateId: string,
  context: B640ListContext,
  rows: Rows,
  order: VacancySort,
): Promise<Rows> {
  const { targetRoles, campaign } = context;
  const wanted = withWantedCompanyOrder(deps, candidateId, order, request.log, 'read', targetRoles, campaign.homePlace);
  await wanted.prepare(rows);
  return wanted(rows);
}

interface Ordering {
  readonly rows: Rows;
  /** Те же строки по совпадению: по нему идёт подсчёт процентов, каким бы ни был столбец. */
  readonly byFit: Rows;
}

async function orderRows(
  deps: RouteDeps,
  request: FastifyRequest,
  candidateId: string,
  context: B640ListContext,
  read: { readonly list: { readonly filtered: Rows } },
  query: Query,
): Promise<Ordering> {
  const { filtered } = read.list;
  // B789: и в порядке готового списка — проценты досчитались после его сборки.
  const arrange = (order: VacancySort) => reordered(deps, request, candidateId, context, filtered, order);
  const byFit = await arrange(DEFAULT_VACANCY_SORT);
  if (query.sort === 'fit' && query.direction === 'desc') return { byFit, rows: byFit };
  if (query.sort === 'fit' || query.sort === 'money') {
    return { byFit, rows: await arrange({ by: query.sort, dir: query.direction }) };
  }
  return { byFit, rows: sortMatchedByColumn(byFit, query.sort as ColumnSortKey, query.direction, careerTimeZone(query)) };
}

/** Фасеты — с первой порцией; числа «Даты» — по поясу кандидата, как у прежнего маршрута. */
function firstPageFacets(
  query: Query,
  source: Pick<FacetsSource, 'facets' | 'filteredObserved'>,
): { readonly facets?: FacetsSource['facets'] } {
  if (query.offset !== 0 || !source.facets) return {};
  return { facets: withFilteredDates(source.facets, source.filteredObserved, careerTimeZone(query)) };
}

/** B702: страница из списка прошлого процесса; проценты, уровни и деньги читаются как обычно. */
async function sealedAnswer(
  deps: RouteDeps,
  backgroundDeps: RouteDeps,
  request: FastifyRequest,
  candidateId: string,
  context: B640ListContext,
  query: Query,
) {
  const saved = savedOrder(deps, candidateId);
  const slice = readB640Sealed(deps, backgroundDeps, request, {
    candidateId,
    context,
    filters: listFilters(deps, candidateId, query, saved),
    saved,
    sort: query.sort,
    direction: query.direction,
    offset: query.offset,
    limit: query.limit,
  });
  if (!slice) return undefined;
  const shown = slice.rows.map(trim);
  const levels = addStoredVacancyLevels(shown, context.targetLevel, (key) => deps.titleParseStore.getByKey(key));
  const live = await withShownPageFitViews(deps, candidateId, levels);
  const priced = withMarketSalary(deps, withOrderedPercents(live, slice.rows));
  const data = withPlaces(deps, priced);
  const fitLimit = selectionFitLimit(await candidatePlan(deps, candidateId));
  startShownPageFit(backgroundDeps, candidateId, live, query.offset, fitLimit, request);
  request.log.info({ rows: slice.total, offset: query.offset }, 'b640-matched-served-sealed');
  return {
    data,
    meta: {
      requestId: request.id,
      sort: { by: query.sort, direction: query.direction },
      total: slice.total,
      offset: query.offset,
      limit: query.limit,
      nextOffset: nextOffsetOf(query.offset, shown.length, slice.total),
      campaign: campaignMeta(slice.campaignWithHypotheses),
      candidateLevel: context.targetLevel ?? null,
      ...firstPageFacets(query, slice),
    },
  };
}

/** Строки с месячной суммой не ниже `money` и строки без месячной суммы; без `money` — все. */
function withinMoney(rows: Rows, query: Query): Rows {
  const { money, moneyCurrency } = query;
  if (!money) return rows;
  const rates = getCurrencyRates();
  return rows.filter((item) => meetsMonthlySalaryMinimum(item.cluster.salary, money, moneyCurrency, rates));
}

/** Строки за последние `days` дней кандидата; без `days` — все. */
function withinDays(rows: Rows, query: Query): Rows {
  const { days } = query;
  if (!days) return rows;
  return withinLastDays(rows, days, new Date(), careerTimeZone(query));
}

/**
 * B702 (prod 30.11 10:21Z): with no list of these roles to stand in, the reader waited 12 s for a
 * build of 20-90 s and got 503. The screen keeps «Загружаем подборку…» and asks again; the build
 * goes on behind the answer.
 */
const LIST_SNAPSHOT_WAIT_MS = 2_500;
const LIST_BUILDING_RETRY_MS = 3_000;
/**
 * Prod 23.12 15:13 MSK: the snapshot was ready in 2.7 s and the list on top of it took up to 14 s
 * more. An ordinary build is 3-4 s and still answers with rows at once.
 */
const LIST_BUILD_WAIT_MS = 5_000;
const SCREEN_WAITS: ListWaits = { snapshotMs: LIST_SNAPSHOT_WAIT_MS, listMs: LIST_BUILD_WAIT_MS };

const isMatchTimeout = (error: unknown): boolean =>
  error instanceof VacancyMatchUnavailable && error.message === 'vacancy_match_timeout';

async function readListOrBuilding(
  deps: RouteDeps,
  request: FastifyRequest,
  candidateId: string,
  context: B640ListContext,
  query: Query,
): Promise<Awaited<ReturnType<typeof readList>> | undefined> {
  const building = (step: 'snapshot' | 'list', waitedMs: number): undefined => {
    const builds = matchedBuildCounts(deps.multiSourceEngine, candidateId);
    request.log.info({ step, waitedMs, builds }, 'b640-matched-building');
    return undefined;
  };
  try {
    const read = await readList(deps, request, candidateId, context, query, SCREEN_WAITS);
    return read ?? building('list', LIST_BUILD_WAIT_MS);
  } catch (error) {
    if (!isMatchTimeout(error)) throw error;
    return building('snapshot', LIST_SNAPSHOT_WAIT_MS);
  }
}

function buildingResponse(request: FastifyRequest, query: Query, roles: ListQuery['roles']) {
  return {
    data: [],
    meta: {
      requestId: request.id,
      building: true,
      retryAfterMs: LIST_BUILDING_RETRY_MS,
      sort: { by: query.sort, direction: query.direction },
      total: 0,
      offset: query.offset,
      limit: query.limit,
      nextOffset: null,
      ...roles,
    },
  };
}

interface ListQuery {
  readonly query: Query;
  /** Роли, которые подставил сервер; их не выбирали — пусто. */
  readonly roles: { readonly roles: readonly string[] } | undefined;
}

/** Роли «по умолчанию» (кандидат их не выбирал) подборку не сужают — как `defaultRoles` клиента. */
function withCampaignRoles(parsed: Query, { campaign }: B640ListContext): ListQuery {
  const { roles: asked, ...query } = parsed;
  if (!asked || query.role?.length) return { query, roles: undefined };
  const roles = campaign.roles.origin === 'default' ? [] : [...campaign.roles.value];
  return { query: roles.length > 0 ? { ...query, role: roles } : query, roles: { roles } };
}

/**
 * B702 (prod 16.12): the first read of the screen is always the same: the campaign roles the server
 * names and, when the profile asks for it, relocation help. The background pass builds exactly this
 * list, from the same two steps the route takes (`withCampaignRoles`, `listFilters`), so the screen's
 * request finds it ready after any restart. `undefined`: nothing to read for an empty profile.
 */
export function firstScreenFilters(deps: RouteDeps, candidateId: string): MatchedVacancyFilters | undefined {
  const context = readB640ListContext(deps, candidateId);
  if (profileIsEmpty(context)) return undefined;
  const parsed = querySchema.parse({ roles: 'campaign', relocationHelp: '1' });
  const { query } = withCampaignRoles(parsed, context);
  return listFilters(deps, candidateId, query, savedOrder(deps, candidateId));
}

const getMatchedVacancies = async (
  backgroundDeps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<unknown> => {
  const principal = await requireCabinetB640(request, reply, backgroundDeps);
  if (!principal) return reply;
  const candidate = sessionCandidate(request, reply, principal.candidate);
  if (!candidate) return reply;
  const parsed = querySchema.safeParse(request.query);
  if (!parsed.success) return invalidQuery(request, reply);
  const deps = withRequestScopedCandidateReads(backgroundDeps);
  const context = readB640ListContext(deps, candidate.id);
  const { query, roles } = withCampaignRoles(parsed.data, context);
  if (profileIsEmpty(context)) return emptyResponse(request, query, context);
  // Запечатанный список прошлого процесса — без окна дат и суммы: с ними читаем список как обычно.
  const sealed = query.days || query.money
    ? undefined
    : await sealedAnswer(deps, backgroundDeps, request, candidate.id, context, query);
  if (sealed) return { ...sealed, meta: { ...sealed.meta, ...roles } };
  const read = await readListOrBuilding(deps, request, candidate.id, context, query);
  if (!read) return buildingResponse(request, query, roles);
  const { list, fitLimit, targetLevel } = read;
  const orderStartedAt = performance.now();
  const ordered = await orderRows(deps, request, candidate.id, context, read, query);
  const pageStartedAt = performance.now();
  const { offset: _offset, limit: _limit, ...view } = query;
  const pagesKey = `${candidate.id}|${JSON.stringify(view)}`;
  const rows = inPageOrder(pagesKey, withinMoney(withinDays(ordered.rows, query), query), query.offset);
  const { shown, live, data, liveMs } = await shownPage(deps, candidate.id, rows, query, targetLevel);
  // B770: ответ 0,9–1,5 с при ~40 мс до порядка строк (прод 30.11) — сборка страницы тоже в журнале.
  logListTiming(deps, request, candidate.id, query, read.timing, pageSpent(orderStartedAt, pageStartedAt, liveMs));
  // Подсчёт процентов идёт по порядку совпадения, а не по выбранному столбцу.
  const work = fitWorkIds(ordered.byFit, query.offset, fitLimit);
  startFitWork(backgroundDeps, candidate.id, { ...work, data: live }, { offset: query.offset, fitLimit }, request);
  return {
    data,
    meta: {
      requestId: request.id,
      sort: { by: query.sort, direction: query.direction },
      total: rows.length,
      offset: query.offset,
      limit: query.limit,
      nextOffset: nextOffsetOf(query.offset, shown.length, rows.length),
      campaign: campaignMeta(list.campaignWithHypotheses),
      candidateLevel: targetLevel ?? null,
      ...roles,
      ...firstPageFacets(query, list),
    },
  };
};

/**
 * B675: вся подборка кандидата по фильтрам списка, в порядке списка, для разбора «Помочь выбрать».
 * Читается тем же путём, что и список (без записи запечатанной строки); `null` — фильтры неверны.
 */
export async function readB640PoolRows(
  deps: RouteDeps,
  request: Pick<FastifyRequest, 'log'>,
  candidateId: string,
  context: B640ListContext,
  filters: Readonly<ParsedUrlQuery>,
): Promise<Rows | null> {
  const parsed = querySchema.safeParse(filters);
  if (!parsed.success) return null;
  const read = await readList(deps, request, candidateId, context, parsed.data);
  // Without a wait the read always ends with a list.
  return read ? read.list.filtered : null;
}

/** B674: подборка с сортировкой по любому столбцу; запомненную сортировку читает как прежний маршрут, но не пишет; запечатанный список пишет только для основного вида (B776). */
export function registerB640MatchedVacancyRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get('/api/v1/candidate/b640/matched-vacancies', withDeps(deps, getMatchedVacancies));
}
