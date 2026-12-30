/**
 * Публичный каталог вакансий (B209, срез 2).
 *
 * Маршруты без сессии: каталог, который нельзя открыть без входа, — не
 * каталог, и поисковик его не увидит. HTML собирается на запросе, потому что
 * пул меняется каждый час, а сборка неизменяема.
 */
import { isCardInRollout } from '../seo/catalogCardRolloutReader';
import { readCatalogRuSummary } from '../seo/catalogRuSummaryReader';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { textRecordIdOf } from '../vacancies/catalogTextRecord';
import { readConfirmedOpenMs } from '../vacancies/confirmedOpenReader';
import { searchIndexFor } from '../vacancies/vacancyCatalogSearch';
import { homeVacancyCounts } from '../vacancies/homeVacancyCounts';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  CATALOG_ROOT,
  listingPath,
  parseListingPath,
  parseVacancyPath,
  vacancyKey,
} from '../../shared/vacancyCatalogRoutes';
import {
  CATALOG_PAGE_SIZE,
  buildCatalogPage,
  buildCatalogPageFromEntries,
  buildListingPage,
  buildListingPageFromEntries,
  buildVacancyDetail,
  type RuSummaryReader,
  catalogEntries,
  type CatalogPage,
  type VacancyDetail,
} from '../vacancies/vacancyCatalogPage';
import {
  MIN_LISTING_SIZE,
  catalogListings,
  listingEntries,
  type CatalogListingSummary,
} from '../vacancies/vacancyCatalogFacets';
import { nearbyListings, smallListingSummary } from '../vacancies/catalogNearbyListings';
import { isIndexableListing } from '../seo/catalogIndexing';
import {
  catalogFilterGroups,
  catalogFilterGroupsFromListings,
} from '../vacancies/vacancyCatalogFilters';
import {
  decodeCatalogCursor,
  encodeCatalogCursor,
  type CatalogEntriesPage,
  type CatalogEntriesQuery,
} from '../vacancies/vacancyCatalogProjection';
import {
  renderArchivedVacancyDocument,
  renderCatalogDocument,
  renderGoneDocument,
  renderVacancyDocument,
} from '../vacancies/vacancyCatalogDocument';
import type { ListingExtras } from '../vacancies/catalogListingHtml';
import { readCatalogRedirect } from '../seo/catalogRedirectReader';
import { archivePageDecision, readCatalogArchiveCard } from '../seo/catalogArchive';
import type { CatalogArchiveCard } from '../seo/catalogArchive';
import type { CatalogEntry } from '../vacancies/vacancyCatalogPage';
import { getCatalogSitemaps, getListingHistory } from '../seo/catalogSitemapSchedule';
import { isValidIndexNowKey } from '../seo/indexNow';
import { LiveJobsCache } from '../seo/liveJobsCache';
import { renderSitemapIndex, type SitemapFile } from '../seo/sitemapXml';
import { RELOCATION_LIST_KEY, RELOCATION_PLACE } from '../vacancies/catalogChips';
import { placeSlugWithoutPostalCode } from '../../shared/postalPlace';
import { loadedVacancyTotal } from '../landing/landingStatsCache';
import { parseFormatFilter, parseSalaryFilter, type WorkFormat } from '../../shared/workFormat';
import type { RouteDeps } from './deps';
import { createYandexIndexing, type YandexIndexing } from '../seo/yandexIndexing';
import { withDeps } from './helpers';
import { signedOutLimit } from './rateLimitPolicy';
import { loadRuFirstCatalogPage } from '../vacancies/catalogRuFirst';
import { loadMixedCatalogPage, type TextProbe } from '../vacancies/catalogEmployerMix';
import { createPageTextProbe } from '../vacancies/catalogTextProbe';
import { readMatchBundle } from '../vacancies/catalogMatchBundle';

function sendDocument(reply: FastifyReply, html: string, status = 200): FastifyReply {
  return (
    reply
      .status(status)
      .header('Content-Type', 'text/html; charset=utf-8')
      // Пул обновляется опросом, поэтому страница живёт минуты, а не год.
      .header('Cache-Control', 'public, max-age=300')
      .send(html)
  );
}

const yandexByDeps = new WeakMap<RouteDeps, YandexIndexing>();

/** B912: Yandex-only noindex, off unless the owner's flags say otherwise. */
function yandexOf(deps: RouteDeps, request: FastifyRequest): YandexIndexing {
  let indexing = yandexByDeps.get(deps);
  if (!indexing) {
    indexing = createYandexIndexing({
      databasePath: deps.config.databasePath,
      env: process.env,
      log: (count) => request.log.info(count, 'yandex-noindex-count'),
    });
    yandexByDeps.set(deps, indexing);
  }
  return indexing;
}

function vacancyPageHtml(deps: RouteDeps, request: FastifyRequest, detail: VacancyDetail): string {
  return yandexOf(deps, request).card(renderVacancyDocument(detail), {
    title: detail.entry.title,
    summary: detail.entry.summary,
    ruSummary: detail.ruSummary,
    ...(detail.entry.sourceName ? { sourceName: detail.entry.sourceName } : {}),
  });
}

function pageNumber(request: FastifyRequest): number {
  const raw = (request.params as { page?: string }).page;
  const parsed = Number.parseInt(raw ?? '1', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Фильтры считаются по всему каталогу, а не по выбранному списку.
 *
 * Иначе со страницы «Берлин» нельзя было бы уйти ни в какое другое место: в
 * выбранных записях других мест нет по определению, и «сузить» превращалось бы
 * в «остаться здесь» (B209, срез 2b).
 */
function filtersFor(
  entries: readonly ReturnType<typeof catalogEntries>[number][],
  current?: { place: string; role?: string },
) {
  return catalogFilterGroups(entries, current);
}

function filtersForListings(
  listings: readonly CatalogListingSummary[],
  current?: { place: string; role?: string },
) {
  return catalogFilterGroupsFromListings(listings, current);
}

function queryValue(request: FastifyRequest, name: string): unknown {
  return (request.query as Record<string, unknown> | undefined)?.[name];
}

function cursorOf(request: FastifyRequest) {
  return decodeCatalogCursor(queryValue(request, 'after'));
}

/**
 * Pages after the first exist only behind a cursor (`?after=`). A bare
 * `/page/12` or `?page=12` used to answer 200 with a copy of page 1 (SEO
 * review, round 4); it now moves permanently to the list's first page.
 */
function cursorlessPageTarget(
  request: FastifyRequest,
  basePath: string,
  pathPage: number | undefined,
): string | null {
  if (cursorOf(request)) return null;
  const pageQuery = queryValue(request, 'page');
  return (pathPage !== undefined && pathPage > 1) || pageQuery !== undefined ? basePath : null;
}

/** B889: `?format=` and `?salary=` narrow a list like a chip; they travel with every page link. */
interface FacetFilter {
  readonly format?: WorkFormat;
  readonly salary?: number;
  readonly company?: string;
  readonly title?: string;
}

/** The store query fields of a facet filter. */
function facetQuery(facets: FacetFilter) {
  return {
    ...(facets.format ? { format: facets.format } : {}),
    ...(facets.salary !== undefined ? { salaryFrom: facets.salary } : {}),
    ...(facets.company ? { company: facets.company } : {}),
    ...(facets.title ? { title: facets.title } : {}),
  };
}

/** `?company=` и `?title=`: название без лишних пробелов; длиннее 120 знаков не принимаем. */
export function parseTextFilter(raw: unknown): string | undefined {
  const value = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
  return value && value.length <= 120 ? value : undefined;
}

function facetFilterOf(request: FastifyRequest): FacetFilter {
  const format = parseFormatFilter(queryValue(request, 'format'));
  const salary = parseSalaryFilter(queryValue(request, 'salary'));
  const company = parseTextFilter(queryValue(request, 'company'));
  const title = parseTextFilter(queryValue(request, 'title'));
  return {
    ...(format ? { format } : {}),
    ...(salary !== undefined ? { salary } : {}),
    ...(company ? { company } : {}),
    ...(title ? { title } : {}),
  };
}

/** Без входа: новое название читает базу до 0,6 с, человеку двадцати в минуту хватает. */
export const TITLE_SEARCH_MAX = 20;
const TITLE_SEARCH_LIMIT = { max: TITLE_SEARCH_MAX, timeWindow: '1 minute' };
const asksTitle = (request: FastifyRequest): boolean => queryValue(request, 'title') !== undefined;

/** Сколько свежих вакансий из других разделов показывает пустой список. */
const FRESH_WHEN_EMPTY = 10;

const isFiltered = (facets: FacetFilter): boolean => Object.keys(facets).length > 0;

function withCursor(
  path: string,
  cursor: ReturnType<typeof decodeCatalogCursor>,
  facets: FacetFilter = {},
): string {
  const query = [
    ...(facets.format ? [`format=${facets.format}`] : []),
    ...(facets.salary !== undefined ? [`salary=${facets.salary}`] : []),
    ...(facets.company ? [`company=${encodeURIComponent(facets.company)}`] : []),
    ...(facets.title ? [`title=${encodeURIComponent(facets.title)}`] : []),
    ...(cursor ? [`after=${encodeCatalogCursor(cursor)}`] : []),
  ];
  return query.length > 0 ? `${path}?${query.join('&')}` : path;
}

/**
 * B889: the old chips `?f=from-100k` and `?f=remote` became the fields «Зарплата от» and
 * «Формат работы»; their addresses still work and move permanently to the new ones.
 */
function legacyChipTarget(request: FastifyRequest, basePath: string): string | null {
  const wanted = queryValue(request, 'f');
  if (wanted === undefined) return null;
  if (wanted === 'from-100k') return `${basePath}?salary=100000`;
  if (wanted === 'remote') return `${basePath}?format=remote`;
  // B889: быстрых фильтров нет; адрес с ?f= не живёт отдельной страницей.
  return basePath;
}

/**
 * A page behind a cursor is a crawl path to the cards, not a page for the index:
 * the cursor moves with every new vacancy, so it points its canonical at the
 * first page (the bare /page/N is a 301) and never enters the sitemap. 11.11:
 * no noindex on a live page (owner decision).
 */
function cursorPageView(
  page: CatalogPage,
  cursor: ReturnType<typeof decodeCatalogCursor>,
  firstPagePath: string,
): CatalogPage {
  return cursor
    ? { ...page, canonicalPath: firstPagePath, indexable: false, continuation: true }
    : page;
}

function withoutCursor(page: CatalogEntriesPage): CatalogEntriesPage {
  const { nextCursor: _cursor, ...rest } = page;
  return rest;
}

/** B889: a facet filter narrows the list; the unfiltered list stays the indexed one. */
function facetPage(
  page: CatalogEntriesPage,
  requestedPage: number,
  listing: CatalogListingSummary | undefined,
  facets: FacetFilter,
): CatalogPage {
  const firstPage = listing?.path ?? CATALOG_ROOT;
  const {
    nextPath: _next,
    previousPath: _previous,
    ...built
  } = projectedPage(withoutCursor(page), requestedPage, listing);
  return {
    ...built,
    indexable: false,
    canonicalPath: firstPage,
    ...(page.nextCursor
      ? { nextPath: withCursor(firstPage, page.nextCursor, facets), partial: true }
      : {}),
  };
}

function projectedPage(
  page: CatalogEntriesPage,
  requestedPage: number,
  listing?: CatalogListingSummary,
  facets: FacetFilter = {},
): CatalogPage {
  if (isFiltered(facets)) return facetPage(page, requestedPage, listing, facets);
  if (listing) {
    const built = buildListingPageFromEntries(
      page.items,
      {
        place: listing.place,
        placeLabel: listing.placeLabel,
        ...(listing.role ? { role: listing.role, roleLabel: listing.roleLabel } : {}),
        path: listing.path,
        count: listing.count,
      },
      requestedPage,
      page.total,
    );
    return page.nextCursor
      ? {
          ...built,
          nextPath: withCursor(built.nextPath ?? listing.path, page.nextCursor),
        }
      : built;
  }
  const built = buildCatalogPageFromEntries(page.items, requestedPage, page.total);
  return page.nextCursor
    ? { ...built, nextPath: withCursor(built.nextPath ?? CATALOG_ROOT, page.nextCursor) }
    : built;
}

const textProbes = new WeakMap<object, TextProbe>();

/** B891: первые страницы берут карточки с текстом первыми; одна проба на движок, у неё свой счёт запросов. */
function textProbeOf(deps: RouteDeps): TextProbe {
  const found = textProbes.get(deps.multiSourceEngine);
  if (found) return found;
  const probe = createPageTextProbe(deps.multiSourceEngine);
  textProbes.set(deps.multiSourceEngine, probe);
  return probe;
}

/** B889: a list page; one employer's fresh batch does not fill the first pages. */
function mixedEntriesPage(deps: RouteDeps, query: CatalogEntriesQuery) {
  return loadMixedCatalogPage(
    (q) => deps.multiSourceEngine.getPublicCatalogEntriesPage(q),
    query,
    textProbeOf(deps),
  );
}

async function handleCatalog(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const pathPage = (request.params as { page?: string }).page ? pageNumber(request) : undefined;
  const legacy = legacyChipTarget(request, CATALOG_ROOT);
  if (legacy) return reply.redirect(legacy, 301);
  const redirect = cursorlessPageTarget(request, CATALOG_ROOT, pathPage);
  if (redirect) return reply.redirect(redirect, 301);
  const cursor = cursorOf(request);
  const facets = facetFilterOf(request);
  const projected = loadRuFirstCatalogPage(
    (q) => deps.multiSourceEngine.getPublicCatalogEntriesPage(q),
    {
      limit: CATALOG_PAGE_SIZE,
      ...(cursor ? { after: cursor } : {}),
      ...facetQuery(facets),
    },
    textProbeOf(deps),
  );
  const projectedListings = deps.multiSourceEngine.getPublicCatalogListings();
  if (projected && projectedListings) {
    const requestedPage = cursor ? pageNumber(request) : 1;
    // B890: the whole catalog names the snapshot's number, the same one the landing shows.
    const shown = isFiltered(facets)
      ? projected
      : { ...projected, total: loadedVacancyTotal() ?? projected.total };
    return sendDocument(
      reply,
      renderCatalogDocument(
        cursorPageView(
          projectedPage(shown, requestedPage, undefined, facets),
          cursor,
          CATALOG_ROOT,
        ),
        filtersForListings(projectedListings),
        listingExtras(deps, { place: '' }, facets, projected),
      ),
    );
  }
  const clusters = deps.multiSourceEngine.getPublicCatalogClusters();
  const page = buildCatalogPage(clusters, pageNumber(request));
  return sendDocument(reply, renderCatalogDocument(page, filtersFor(catalogEntries(clusters))));
}

/** B889: a list page; `?format=`, `?salary=` and `?company=` narrow it. */
function listingEntriesPage(
  deps: RouteDeps,
  request: FastifyRequest,
  listing: { place: string; role?: string },
  cursor: ReturnType<typeof cursorOf>,
) {
  const facets = facetFilterOf(request);
  const projected = mixedEntriesPage(deps, {
    limit: CATALOG_PAGE_SIZE,
    ...(cursor ? { after: cursor } : {}),
    place: listing.place,
    ...(listing.role ? { role: listing.role } : {}),
    ...facetQuery(facets),
  });
  return { projected, facets };
}

/** B889: data under the list (median, employers, formats), the search state, fresh vacancies. */
function listingExtras(
  deps: RouteDeps,
  key: { place: string; role?: string },
  facets: FacetFilter,
  projected: CatalogEntriesPage,
): Pick<ListingExtras, 'figures' | 'search' | 'fresh'> {
  const figures = deps.multiSourceEngine.getPublicCatalogSectionFacts(key);
  const fresh =
    projected.items.length === 0
      ? deps.multiSourceEngine.getPublicCatalogEntriesPage({ limit: FRESH_WHEN_EMPTY })
      : undefined;
  return {
    ...(figures ? { figures } : {}),
    search: {
      ...(facets.salary !== undefined ? { salary: facets.salary } : {}),
      ...(facets.format ? { format: facets.format } : {}),
      ...(facets.title ? { title: facets.title } : {}),
    },
    ...(fresh ? { fresh: buildCatalogPageFromEntries(fresh.items, 1, fresh.total).entries } : {}),
  };
}

/**
 * Список по месту и роли (03.11).
 * - Есть хотя бы одна вакансия — `200`. Ниже порога публикации страница
 *   честно говорит, что вакансий мало, и ведёт на соседние списки.
 * - Индексируется по порогу, а однажды проиндексированный — ещё 30 дней,
 *   пока в нём есть вакансия (`isIndexableListing`): раньше страница у порога
 *   каждый день переключалась index/noindex/410.
 * - Опустевший список, который мы публиковали, — `301` на место, место — на
 *   каталог. Адрес, которого никогда не было, уходит дальше и отвечает `410`.
 */
function handleProjectedListing(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  listing: ReturnType<typeof parseListingPath>,
): FastifyReply | undefined {
  if (!listing) return undefined;
  const projectedListings = deps.multiSourceEngine.getPublicCatalogListings();
  if (!projectedListings) return undefined;
  const cursor = cursorOf(request);
  const { projected, facets } = listingEntriesPage(deps, request, listing, cursor);
  if (!projected) return undefined;
  const listingKey = { place: listing.place, ...(listing.role ? { role: listing.role } : {}) };
  const history = getListingHistory(listing.place, listing.role);
  if (projected.total === 0 && !isFiltered(facets)) {
    return history ? reply.redirect(emptiedListingTarget(deps, listing), 301) : undefined;
  }
  const published = projectedListings.find(
    (candidate) =>
      candidate.place === listing.place && (candidate.role ?? undefined) === listing.role,
  );
  const summary = published ?? smallListingSummary(listing, projected.items, projected.total);
  if (!summary) return undefined;
  const requestedPage = cursor ? (listing.page ?? 1) : 1;
  const built = projectedPage(projected, requestedPage, summary, facets);
  const narrowed = isFiltered(facets);
  const page = cursorPageView(built, cursor, summary.path);
  // A facet page counts its own list; the listing itself is the unfiltered total.
  const total = narrowed ? summary.count : projected.total;
  const html = renderCatalogDocument(
    {
      ...page,
      indexable:
        !narrowed &&
        !cursor &&
        isIndexableListing(total, Boolean(listing.role), history, new Date()),
    },
    filtersForListings(projectedListings, listingKey),
    {
      stats: deps.multiSourceEngine.getPublicCatalogSalaryStats(listingKey),
      ...listingExtras(deps, listingKey, facets, projected),
      ...(total < MIN_LISTING_SIZE ? { nearby: nearbyListings(projectedListings, listing) } : {}),
    },
  );
  return sendDocument(
    reply,
    yandexOf(deps, request).list(html, summary.path, projectedListings.length),
  );
}

/**
 * B904: `/vacancies/75001-paris` stood in search beside `/vacancies/paris`. It moves to the
 * city (to the same role there, if listed); a city without a list keeps the old page.
 */
function postalPlaceTarget(
  deps: RouteDeps,
  listing: NonNullable<ReturnType<typeof parseListingPath>>,
): string | null {
  const city = placeSlugWithoutPostalCode(listing.place);
  if (!city) return null;
  const ofCity = (deps.multiSourceEngine.getPublicCatalogListings() ?? []).filter(
    (candidate) => candidate.place === city,
  );
  if (listing.role && ofCity.some((candidate) => candidate.role === listing.role)) {
    return listingPath(city, listing.role);
  }
  return ofCity.some((candidate) => !candidate.role) ? listingPath(city) : null;
}

/** A role list moves to its place while the place has a vacancy, else to the catalog. */
function emptiedListingTarget(
  deps: RouteDeps,
  listing: NonNullable<ReturnType<typeof parseListingPath>>,
): string {
  if (!listing.role) return CATALOG_ROOT;
  const place = deps.multiSourceEngine.getPublicCatalogEntriesPage({
    limit: 1,
    place: listing.place,
  });
  return place && place.total > 0 ? (listingPath(listing.place) ?? CATALOG_ROOT) : CATALOG_ROOT;
}

/**
 * B574: `/vacancies/relocation` — vacancies that mention relocation, over the
 * whole catalog. The maintenance process writes the list; empty means 410.
 */
function handleRelocation(
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
  listing: NonNullable<ReturnType<typeof parseListingPath>>,
): FastifyReply | undefined {
  const count = deps.multiSourceEngine.getPublicCatalogChipCounts(RELOCATION_LIST_KEY).relocation;
  if (!count) return undefined;
  const cursor = cursorOf(request);
  const projected = deps.multiSourceEngine.getPublicCatalogChipPage({
    listKey: RELOCATION_LIST_KEY,
    chip: 'relocation',
    limit: CATALOG_PAGE_SIZE,
    ...(cursor ? { after: cursor } : {}),
  });
  if (!projected) return undefined;
  const summary: CatalogListingSummary = {
    place: RELOCATION_PLACE,
    placeLabel: 'С релокацией',
    path: listingPath(RELOCATION_PLACE) ?? `${CATALOG_ROOT}/${RELOCATION_PLACE}`,
    count,
  };
  const listings = deps.multiSourceEngine.getPublicCatalogListings() ?? [];
  return sendDocument(
    reply,
    renderCatalogDocument(
      cursorPageView(
        projectedPage(projected, cursor ? (listing.page ?? 1) : 1, summary),
        cursor,
        summary.path,
      ),
      filtersForListings(listings),
    ),
  );
}

async function handleListing(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const listing = parseListingPath(request.url);
  const basePath = listing ? listingPath(listing.place, listing.role) : null;
  const legacy = basePath ? legacyChipTarget(request, basePath) : null;
  if (legacy) return reply.redirect(legacy, 301);
  const redirect = basePath ? cursorlessPageTarget(request, basePath, listing?.page) : null;
  if (redirect) return reply.redirect(redirect, 301);
  if (listing?.place === RELOCATION_PLACE && !listing.role) {
    const relocationReply = handleRelocation(deps, request, reply, listing);
    if (relocationReply) return relocationReply;
  }
  const city = listing ? postalPlaceTarget(deps, listing) : null;
  if (city) return reply.redirect(city, 301);
  const projectedReply = handleProjectedListing(deps, request, reply, listing);
  if (projectedReply) return projectedReply;
  const clusters = deps.multiSourceEngine.getPublicCatalogClusters();
  const entries = catalogEntries(clusters);
  const summary = listing
    ? catalogListings(entries).find(
        (candidate) =>
          candidate.place === listing.place && (candidate.role ?? undefined) === listing.role,
      )
    : undefined;

  if (!listing || !summary) {
    return sendDocument(reply, renderGoneDocument(buildCatalogPage(clusters, 1), 'listing'), 410);
  }

  const chosen = listingEntries(entries, listing);
  const chosenClusters = clusters.filter((cluster) =>
    chosen.some((entry) => entry.key === vacancyKey(cluster.id)),
  );
  const page = buildListingPage(chosenClusters, summary, listing.page ?? 1);
  const html = renderCatalogDocument(
    page,
    filtersFor(entries, {
      place: listing.place,
      ...(listing.role ? { role: listing.role } : {}),
    }),
  );
  const published = deps.multiSourceEngine.getPublicCatalogListings()?.length;
  return sendDocument(reply, yandexOf(deps, request).list(html, summary.path, published));
}

/**
 * Пропавшая вакансия отвечает `410 Gone`, а не `200` с пустотой: `410` —
 * единственный ответ, по которому поисковик выбрасывает адрес из индекса
 * сразу, а не копит мёртвые ссылки на домене.
 */
/** One primary-key row per card page; the maintenance process writes the summaries. */
function ruSummaryReader(deps: RouteDeps): RuSummaryReader {
  return (card) => readCatalogRuSummary(deps.config.databasePath, card);
}

/**
 * B752: адрес, опубликованный до разбиения кластера, ведёт на ту же вакансию —
 * 301 на страницу куска, а без страницы отвечает как снятая карточка. Ключ мог
 * остаться у основателя с другой вакансией, поэтому у живой страницы
 * сравнивается весь адрес, а не только ключ.
 */
function sendMovedVacancy(
  deps: RouteDeps,
  reply: FastifyReply,
  request: { readonly key: string; readonly url: string; readonly held: boolean },
): FastifyReply | undefined {
  const moved = readCatalogRedirect(deps.config.databasePath, request.key);
  const path = request.url.split('?')[0]!.replace(/\/$/u, '');
  if (!moved || moved.path === path) return undefined;
  if (request.held && moved.oldPath !== path) return undefined;
  if (moved.path) return reply.redirect(moved.path, 301);
  const gone = () => renderGoneDocument(buildCatalogPageFromEntries([], 1, 0));
  // Копия в архиве под этим ключом может быть уже другой вакансией основателя.
  return sendClosedVacancy(deps, reply, request.key, gone, moved.oldPath);
}

/**
 * Кластер несёт только первые 300 знаков описания. Полный текст лежит у
 * исходной вакансии — её идентификатор и есть хвост идентификатора кластера
 * (`cluster-<vacancyId>`), поэтому разметка и страница показывают то же
 * самое, что отдала площадка, а не обрывок на полуслове.
 */
function detailOf(deps: RouteDeps, found: VacancyCluster) {
  // B891: основную вакансию склейки могли снять — тогда текст берётся у заменившей её.
  const full = deps.multiSourceEngine.getVacancy(textRecordIdOf(found));
  return buildVacancyDetail(
    found,
    full?.fullDescription ?? full?.description,
    full,
    new Date(),
    ruSummaryReader(deps),
    (clusterId) => isCardInRollout(deps.config.databasePath, clusterId),
    (cluster) => readConfirmedOpenMs(deps.config.databasePath, cluster),
  );
}

async function handleVacancy(deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) {
  const key = parseVacancyPath(request.url);
  const projected = key ? deps.multiSourceEngine.getPublicCatalogEntry(key) : undefined;
  const moved = key
    ? sendMovedVacancy(deps, reply, { key, url: request.url, held: projected !== undefined })
    : undefined;
  if (moved) return moved;
  if (projected) {
    const found = deps.multiSourceEngine.getPublicCatalogCluster(projected.clusterId);
    const detail = found ? detailOf(deps, found) : null;
    // 11.11: the stored path is the one the sitemap and the lists link to; a slug
    // rebuilt from a since-cleaned title must not point the canonical elsewhere.
    if (detail) {
      const entry = { ...detail.entry, path: projected.path };
      return sendDocument(reply, vacancyPageHtml(deps, request, { ...detail, entry }));
    }
    return sendClosedVacancy(deps, reply, projected.key, () =>
      renderGoneDocument(buildCatalogPageFromEntries([projected], 1, 1)),
    );
  }
  const clusters = deps.multiSourceEngine.getPublicCatalogClusters();
  const found = key ? clusters.find((cluster) => vacancyKey(cluster.id) === key) : undefined;
  const detail = found ? detailOf(deps, found) : null;

  if (!detail) {
    if (!key) return sendDocument(reply, renderGoneDocument(buildCatalogPage(clusters, 1)), 410);
    return sendClosedVacancy(deps, reply, key, () =>
      renderGoneDocument(buildCatalogPage(clusters, 1)),
    );
  }
  return sendDocument(reply, vacancyPageHtml(deps, request, detail));
}

const SIMILAR_LIMIT = 6;

export function archiveEntry(card: CatalogArchiveCard): CatalogEntry {
  return {
    key: card.entryKey,
    path: card.path,
    title: card.title,
    company: card.company,
    isRemote: card.isRemote,
    summary: card.summary,
    skills: [],
    sourceUrl: '',
    publishedAt: card.publishedAt,
    lastSeenAt: card.lastSeenAt,
    sourceCount: 1,
    ...(card.location ? { location: card.location } : {}),
    ...(card.salaryLabel ? { salaryLabel: card.salaryLabel } : {}),
  };
}

/** Open cards of the same role and place; the place alone when the role has none. */
export function similarOpen(
  deps: RouteDeps,
  card: CatalogArchiveCard,
): { readonly items: readonly CatalogEntry[]; readonly sameRole: boolean } {
  if (!card.placeSlug) return { items: [], sameRole: true };
  const page = (role?: string) =>
    deps.multiSourceEngine.getPublicCatalogEntriesPage({
      limit: SIMILAR_LIMIT + 1,
      place: card.placeSlug!,
      ...(role ? { role } : {}),
    })?.items ?? [];
  const others = (items: readonly CatalogEntry[]) =>
    items.filter((item) => item.key !== card.entryKey).slice(0, SIMILAR_LIMIT);
  const sameRole = card.roleSlug ? others(page(card.roleSlug)) : [];
  return sameRole.length > 0
    ? { items: sameRole, sameRole: true }
    : { items: others(page()), sameRole: false };
}

export function publishedListingPath(
  deps: RouteDeps,
  card: CatalogArchiveCard,
): string | undefined {
  if (!card.placeSlug) return undefined;
  const found = (deps.multiSourceEngine.getPublicCatalogListings() ?? []).find(
    (listing) => listing.place === card.placeSlug && (listing.role ?? undefined) === card.roleSlug,
  );
  return found?.path;
}

/**
 * 11.11 (hybrid of the hh.ru model): a closed card that was in the sitemap or
 * had impressions keeps a 200 archive page; any other closed card answers 410.
 */
function sendClosedVacancy(
  deps: RouteDeps,
  reply: FastifyReply,
  key: string,
  gone: () => string,
  onlyPath?: string,
): FastifyReply {
  const card = readCatalogArchiveCard(deps.config.databasePath, key);
  const other = onlyPath !== undefined && card?.path !== onlyPath;
  if (!card || other || archivePageDecision(card, new Date()) === 'gone') {
    return sendDocument(reply, gone(), 410);
  }
  const listingPath = publishedListingPath(deps, card);
  const similar = similarOpen(deps, card);
  const html = renderArchivedVacancyDocument({
    entry: archiveEntry(card),
    closedAt: card.lastSeenAt,
    similar: similar.items,
    similarSameRole: similar.sameRole,
    ...(listingPath ? { listingPath } : {}),
  });
  // B912: the same rule as for an open card, on the text the archive page shows.
  const yandex = yandexOf(deps, reply.request);
  return sendDocument(reply, yandex.card(html, { title: card.title, summary: card.summary }));
}

function sitemapFiles(): readonly SitemapFile[] {
  return getCatalogSitemaps() ?? [];
}

function sendXml(reply: FastifyReply, xml: string): FastifyReply {
  return reply
    .header('Content-Type', 'application/xml; charset=utf-8')
    .header('Cache-Control', 'public, max-age=900')
    .send(xml);
}

async function handleSitemapIndex(_deps: RouteDeps, _request: FastifyRequest, reply: FastifyReply) {
  return sendXml(reply, renderSitemapIndex(sitemapFiles()));
}

function sitemapFileHandler(name: (request: FastifyRequest) => string) {
  return async (deps: RouteDeps, request: FastifyRequest, reply: FastifyReply) => {
    const wanted = name(request);
    const found = sitemapFiles().find((file) => file.name === wanted);
    if (!found) return reply.status(404).send({ error: 'not_found' });
    if (!found.name.startsWith('jobs-')) return sendXml(reply, found.xml);
    return sendXml(reply, await liveJobsFile(deps, request, found));
  };
}

/** B776: the job file follows closed and moved cards within the HTTP cache interval (900 s). */
const LIVE_JOBS_TTL_MS = 15 * 60_000;
const liveJobsByEngine = new WeakMap<object, LiveJobsCache>();

/** 11.11: the job file minus cards closed since the build, with moved slugs followed. */
function liveJobsFile(
  deps: RouteDeps,
  request: FastifyRequest,
  file: SitemapFile,
): Promise<string> {
  const engine = deps.multiSourceEngine;
  const liveJobs =
    liveJobsByEngine.get(engine) ??
    new LiveJobsCache(LIVE_JOBS_TTL_MS, Date.now, (error) =>
      request.log.warn({ err: error }, 'live-jobs-sitemap-failed'),
    );
  liveJobsByEngine.set(engine, liveJobs);
  return liveJobs.read(file.name, file.xml, (key) => {
    const entry = deps.multiSourceEngine.getPublicCatalogEntry(key);
    return entry && deps.multiSourceEngine.getPublicCatalogCluster(entry.clusterId)
      ? entry.path
      : undefined;
  });
}

/** Cities and roles that have a public list, with counts, for the search box. */
/** B889: the sign-in window of this release; 404 where the build has none. */
async function handleMatchBundle(deps: RouteDeps, _request: FastifyRequest, reply: FastifyReply) {
  const bundle = readMatchBundle(deps.config.staticRoot);
  if (!bundle) return reply.code(404).header('Cache-Control', 'no-store').send();
  return reply.header('Cache-Control', 'no-store').send(bundle);
}

async function handleSearchIndex(deps: RouteDeps, _request: FastifyRequest, reply: FastifyReply) {
  const listings = deps.multiSourceEngine.getPublicCatalogListings() ?? [];
  return reply
    .header('Cache-Control', 'public, max-age=300')
    .type('application/json; charset=utf-8')
    .send(searchIndexFor(listings));
}

/** Counts of the landing's «Вакансии» block (B888). */
async function handleHomeCounts(deps: RouteDeps, _request: FastifyRequest, reply: FastifyReply) {
  const listings = deps.multiSourceEngine.getPublicCatalogListings() ?? [];
  return reply
    .header('Cache-Control', 'public, max-age=300')
    .type('application/json; charset=utf-8')
    .send(homeVacancyCounts(listings));
}

export function registerVacancyCatalogRoutes(app: FastifyInstance, deps: RouteDeps): void {
  app.get(`${CATALOG_ROOT}/home-counts.json`, withDeps(deps, handleHomeCounts));
  app.get(`${CATALOG_ROOT}/search-index.json`, withDeps(deps, handleSearchIndex));
  app.get(`${CATALOG_ROOT}/match-bundle.json`, withDeps(deps, handleMatchBundle));
  // B918: поиск по названию читает базу мимо кеша.
  const onRequest = signedOutLimit(app, TITLE_SEARCH_LIMIT, asksTitle);
  app.get(CATALOG_ROOT, { onRequest }, withDeps(deps, handleCatalog));
  app.get(`${CATALOG_ROOT}/page/:page`, { onRequest }, withDeps(deps, handleCatalog));
  app.get(`${CATALOG_ROOT}/job/:slug`, withDeps(deps, handleVacancy));
  // Списки по месту и роли, со своей постраничной навигацией (срез 2b).
  app.get(`${CATALOG_ROOT}/:place`, { onRequest }, withDeps(deps, handleListing));
  app.get(`${CATALOG_ROOT}/:place/page/:page`, { onRequest }, withDeps(deps, handleListing));
  app.get(`${CATALOG_ROOT}/:place/:role`, { onRequest }, withDeps(deps, handleListing));
  app.get(`${CATALOG_ROOT}/:place/:role/page/:page`, { onRequest }, withDeps(deps, handleListing));
  // Карта сайта живая, поэтому маршрут перекрывает файл сборки. Сама карта —
  // индекс дочерних файлов, подготовленных процессом обслуживания.
  app.get('/sitemap.xml', withDeps(deps, handleSitemapIndex));
  app.get(
    '/sitemaps/:name',
    withDeps(
      deps,
      sitemapFileHandler((request) => {
        const raw = (request.params as { name?: string }).name ?? '';
        return /^[a-z]+-[1-9]\d{0,3}\.xml$/u.test(raw) ? raw : '';
      }),
    ),
  );
  const indexNowKey = process.env.INDEXNOW_KEY?.trim() ?? '';
  if (isValidIndexNowKey(indexNowKey)) {
    app.get(`/${indexNowKey}.txt`, async (_request, reply) =>
      reply
        .header('Content-Type', 'text/plain; charset=utf-8')
        .header('Cache-Control', 'public, max-age=3600')
        .send(indexNowKey),
    );
  }
}
