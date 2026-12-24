/**
 * B918: каталог и карточка вакансии на en, de, es, pt-BR и fr. Те же документы, что на русском,
 * только на языке адреса и с вакансиями этого языка. Поиску открыт один корень на язык, списки и
 * карточки — `noindex, follow`.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { convertAmount } from '../../shared/currencyRates';
import { inLanguage } from '../i18n/requestLanguage';
import {
  listingPath,
  parseListingPath,
  parseVacancyPath,
  vacancyKey,
} from '../../shared/vacancyCatalogRoutes';
import { parseFormatFilter, parseSalaryFilter, type WorkFormat } from '../../shared/workFormat';
import { getCurrencyRates } from '../currency/cbrRates';
import { archivePageDecision, readCatalogArchiveCard } from '../seo/catalogArchive';
import { readCatalogRedirect } from '../seo/catalogRedirectReader';
import {
  CATALOG_LANGUAGES,
  FILTER_CURRENCY,
  LANGUAGE_PLACES,
  REMOTE_SLUG,
  languagePlace,
  placeCurrency,
  slugsOf,
  type CatalogLanguage,
  type LanguagePlace,
} from '../vacancies/catalogLanguageRegions';
import {
  archivedRank,
  decodeFrom,
  encodeFrom,
  entryLanguage,
  languageList,
  languageRank,
  type EntriesReader,
  type LanguageList,
  type LanguageListRequest,
  type PlaceCursors,
} from '../vacancies/catalogLanguageList';
import { cityTotal, languageListings, withRemoteCount } from '../vacancies/catalogLanguageListings';
import { RELOCATION_LIST_KEY, RELOCATION_PLACE } from '../vacancies/catalogChips';
import { localMedian } from '../vacancies/catalogLocalMedian';
import { languageDocument } from '../vacancies/catalogLanguageDocument';
import { localizedSalaryLabel } from '../vacancies/salaryLabelLocalized';
import { textRecordIdOf } from '../vacancies/catalogTextRecord';
import { homeVacancyCounts } from '../vacancies/homeVacancyCounts';
import type { CatalogListingSummary } from '../vacancies/vacancyCatalogFacets';
import { catalogFilterGroupsFromListings } from '../vacancies/vacancyCatalogFilters';
import {
  renderArchivedVacancyDocument,
  renderCatalogDocument,
  renderGoneDocument,
  renderVacancyDocument,
} from '../vacancies/vacancyCatalogDocument';
import {
  CATALOG_PAGE_SIZE,
  buildCatalogPageFromEntries,
  buildListingPageFromEntries,
  buildVacancyDetail,
  type CatalogEntry,
  type CatalogPage,
  type VacancyDetail,
} from '../vacancies/vacancyCatalogPage';
import { buildSearchIndex, type CatalogSearchIndex } from '../vacancies/vacancyCatalogSearch';
import { t } from '../../shared/i18n/t';
import type { SectionFacts } from '../vacancies/catalogSectionFacts';
import { languageSearchCatalog, resolveSearch } from '../vacancies/catalogSearchResolve';
import { resolveLimit, searchAsked, sendTarget } from './catalogResolveRoute';
import type { RouteDeps } from './deps';
import { withDeps } from './helpers';
import { signedOutLimit } from './rateLimitPolicy';
import {
  archiveEntry,
  parseTextFilter,
  publishedListingPath,
  similarOpen,
  TITLE_SEARCH_MAX,
} from './vacancyCatalogRoutes';

/** Сколько свежих вакансий города просматривает список, «удалённо» и корень языка. */
const CITY_WINDOW = 1200;
const REMOTE_WINDOW = 3000;
const ROOT_WINDOW = 150;
/** Свежая часть списка с релокацией: больше чтение списка за раз не отдаёт. */
const RELOCATION_WINDOW = 500;
const MAX_OFFSET = 10_000;
/**
 * Каждый новый кусок списка читает тысячи строк мимо кеша. Человеку с запасом: одно нажатие —
 * не больше пяти кусков.
 */
const CONTINUATION_LIMIT = {
  max: (request: FastifyRequest) =>
    queryValue(request, 'title') !== undefined ? TITLE_SEARCH_MAX : 60,
  timeWindow: '1 minute',
};

const cabinetLanguage = (code: CatalogLanguage) => (code === 'pt-br' ? 'pt-BR' : code);

function sendDocument(reply: FastifyReply, html: string, status = 200): FastifyReply {
  return reply
    .status(status)
    .header('Content-Type', 'text/html; charset=utf-8')
    .header('Cache-Control', 'public, max-age=300')
    .send(html);
}

function queryValue(request: FastifyRequest, name: string): unknown {
  return (request.query as Record<string, unknown> | undefined)?.[name];
}

interface Facets {
  readonly format?: WorkFormat;
  /** Как ввёл человек, в валюте страницы. */
  readonly salary?: number;
  readonly salaryRub?: number;
  readonly company?: string;
  readonly title?: string;
}

function facetsOf(request: FastifyRequest, code: CatalogLanguage): Facets {
  const format = parseFormatFilter(queryValue(request, 'format'));
  const salary = parseSalaryFilter(queryValue(request, 'salary'));
  const raw = queryValue(request, 'company');
  const company = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ').slice(0, 120) : '';
  const title = parseTextFilter(queryValue(request, 'title'));
  const rub =
    salary === undefined
      ? undefined
      : convertAmount(salary, FILTER_CURRENCY[code], 'RUB', getCurrencyRates());
  return {
    ...(format ? { format } : {}),
    // Без курса порог сравнить не с чем: фильтр не применяется и не показывается.
    ...(rub !== undefined ? { salary: salary!, salaryRub: Math.round(rub) } : {}),
    ...(company ? { company } : {}),
    ...(title ? { title } : {}),
  };
}

const isFiltered = (facets: Facets): boolean => Object.keys(facets).length > 0;

function offsetOf(request: FastifyRequest): number {
  const raw = Number(queryValue(request, 'after'));
  return Number.isSafeInteger(raw) && raw > 0 && raw <= MAX_OFFSET ? raw : 0;
}

/** `from` — место, откуда читается кусок списка; `after` — сдвиг внутри куска. */
function pageHref(path: string, facets: Facets, offset: number, from?: PlaceCursors): string {
  const query = [
    ...(facets.format ? [`format=${facets.format}`] : []),
    ...(facets.salary !== undefined ? [`salary=${facets.salary}`] : []),
    ...(facets.company ? [`company=${encodeURIComponent(facets.company)}`] : []),
    ...(facets.title ? [`title=${encodeURIComponent(facets.title)}`] : []),
    ...(from ? [`from=${encodeFrom(from)}`] : []),
    ...(offset > 0 ? [`after=${offset}`] : []),
  ];
  return query.length > 0 ? `${path}?${query.join('&')}` : path;
}

function listOf(
  deps: RouteDeps,
  request: Omit<LanguageListRequest, 'format' | 'salaryFrom' | 'company' | 'title'>,
  facets: Facets,
): LanguageList | undefined {
  const engine = deps.multiSourceEngine;
  const reader: EntriesReader = (query) => engine.getPublicCatalogEntriesPage(query);
  return languageList(engine, reader, {
    ...request,
    ...(facets.format ? { format: facets.format } : {}),
    ...(facets.salaryRub !== undefined ? { salaryFrom: facets.salaryRub } : {}),
    ...(facets.company ? { company: facets.company } : {}),
    ...(facets.title ? { title: facets.title } : {}),
  });
}

/** Зарплата той же суммой на языке страницы; вызывать внутри `inLanguage`. */
function localizedEntry<T extends CatalogEntry>(entry: T): T {
  if (!entry.salaryLabel) return entry;
  const salaryLabel = localizedSalaryLabel(entry.salaryLabel);
  const { salaryLabel: _raw, ...rest } = entry;
  return (salaryLabel ? { ...rest, salaryLabel } : rest) as T;
}

function entriesAt(deps: RouteDeps, list: LanguageList, offset: number): CatalogEntry[] {
  return list.keys.slice(offset, offset + CATALOG_PAGE_SIZE).flatMap((key) => {
    const entry = deps.multiSourceEngine.getPublicCatalogEntry(key);
    return entry ? [localizedEntry(entry)] : [];
  });
}

interface Position {
  readonly offset: number;
  readonly from?: PlaceCursors;
}

function positionOf(request: FastifyRequest): Position {
  const from = decodeFrom(queryValue(request, 'from'));
  return { offset: offsetOf(request), ...(from ? { from } : {}) };
}

const isFirst = ({ offset, from }: Position): boolean => offset === 0 && !from;

/** Читает базу мимо кеша: продолжение списка (даже испорченное), поиск по названию и компании. */
const asksMore = (request: FastifyRequest): boolean =>
  ['from', 'after', 'title', 'company'].some((name) => queryValue(request, name) !== undefined);

/** Ссылки «дальше» вместо номеров страниц: сначала по куску, потом со следующего куска. */
function paged(
  built: CatalogPage,
  path: string,
  list: LanguageList,
  facets: Facets,
  position: Position,
): CatalogPage {
  const { nextPath: _next, previousPath: _previous, ...page } = built;
  const { offset, from } = position;
  const shown = offset + CATALOG_PAGE_SIZE;
  const more =
    shown < list.keys.length
      ? pageHref(path, facets, shown, from)
      : list.next && pageHref(path, facets, 0, list.next);
  // Недочитанный список не знает своего числа: ни под фильтром, ни когда в куске пусто.
  const unread = Boolean(from || list.next);
  const blank = unread && list.keys.length === 0;
  return {
    ...page,
    canonicalPath: path,
    ...(more ? { nextPath: more } : {}),
    ...(unread && (isFiltered(facets) || blank) ? { partial: true } : {}),
    // Заголовок вкладки и описание без «0 вакансий».
    ...(blank
      ? {
          documentTitle: `${page.heading} · OpenQareer`,
          description: t(
            'У каждой вакансии работодатель, источник и дата публикации. Отклик подаётся на сайте работодателя.',
          ),
        }
      : {}),
    ...(isFirst(position) ? {} : { continuation: true }),
  };
}

const searchState = (facets: Facets) => ({
  ...(facets.salary !== undefined ? { salary: facets.salary } : {}),
  ...(facets.format ? { format: facets.format } : {}),
  ...(facets.title ? { title: facets.title } : {}),
});

function freshEntries(deps: RouteDeps, code: CatalogLanguage): readonly CatalogEntry[] {
  const list = listOf(deps, rootRequest(code), {});
  return list ? entriesAt(deps, list, 0).slice(0, 10) : [];
}

function rootRequest(code: CatalogLanguage) {
  return { code, places: LANGUAGE_PLACES[code].flatMap(slugsOf), perPlace: ROOT_WINDOW };
}

function listingsOf(
  deps: RouteDeps,
  code: CatalogLanguage,
): readonly CatalogListingSummary[] | undefined {
  const all = deps.multiSourceEngine.getPublicCatalogListings();
  if (!all) return undefined;
  const remote = listOf(deps, { code, places: [REMOTE_SLUG], perPlace: REMOTE_WINDOW }, {});
  return withRemoteCount(languageListings(code, all), remote?.keys.length);
}

/**
 * «Удалённо» без подходящих в первом куске в подсказки не идёт, но его адрес остаётся: дальше по
 * куску вакансии могут быть.
 */
function withHiddenRemote(
  deps: RouteDeps,
  code: CatalogLanguage,
  listings: readonly CatalogListingSummary[],
): readonly CatalogListingSummary[] {
  const isRemote = (listing: CatalogListingSummary) =>
    listing.place === REMOTE_SLUG && !listing.role;
  if (listings.some(isRemote)) return listings;
  const all = deps.multiSourceEngine.getPublicCatalogListings() ?? [];
  const hidden = languageListings(code, all).find(isRemote);
  return hidden ? [...listings, hidden] : listings;
}

function rootDescription(listings: readonly CatalogListingSummary[]): string {
  const cities = listings
    .filter((listing) => !listing.role && listing.place !== REMOTE_SLUG)
    .slice(0, 5)
    .map((listing) => listing.placeLabel)
    .join(', ');
  return t(
    'Вакансии в городах: {cities}. С сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.',
    { cities },
  );
}

async function handleRoot(
  code: CatalogLanguage,
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const facets = facetsOf(request, code);
  const position = positionOf(request);
  const { offset, from } = position;
  const html = inLanguage(cabinetLanguage(code), () => {
    const listings = listingsOf(deps, code);
    const list = listOf(deps, { ...rootRequest(code), ...(from ? { from } : {}) }, facets);
    if (!listings || !list) return undefined;
    const entries = entriesAt(deps, list, offset);
    const total = isFiltered(facets) ? list.keys.length : cityTotal(listings);
    const built = buildCatalogPageFromEntries(
      entries,
      Math.floor(offset / CATALOG_PAGE_SIZE) + 1,
      total,
    );
    const page = paged(built, '/vacancies', list, facets, position);
    const document = renderCatalogDocument(
      { ...page, ...(total > 0 ? { description: rootDescription(listings) } : {}) },
      catalogFilterGroupsFromListings(listings),
      {
        search: searchState(facets),
        ...(entries.length === 0 && !page.nextPath ? { fresh: freshEntries(deps, code) } : {}),
      },
    );
    return languageDocument(document, { code, indexed: isFirst(position) && !isFiltered(facets) });
  });
  if (!html) return reply.callNotFound();
  return sendDocument(reply, html);
}

/** Тот же город (и роль) на других языках; где его нет — корень каталога того языка. */
function cityPairs(
  deps: RouteDeps,
  city: LanguagePlace,
  role: string | undefined,
): Record<string, string> {
  const all = deps.multiSourceEngine.getPublicCatalogListings() ?? [];
  const ru = listingPath(city.slug, role) ?? '/vacancies';
  const pairs: Record<string, string> = { ru };
  for (const code of CATALOG_LANGUAGES) {
    const other = languagePlace(code, city.slug);
    const listed =
      other &&
      languageListings(code, all).some(
        (listing) => listing.place === other.slug && listing.role === role,
      );
    if (other && listed) {
      const htmlLang = code === 'pt-br' ? 'pt-BR' : code;
      pairs[htmlLang] = `/${code}${listingPath(other.slug, role) ?? '/vacancies'}`;
    }
  }
  return pairs;
}

/**
 * Медиана в базе в рублях: вместо неё идёт медиана в валюте страны, а без такой — никакой. Цифры
 * «удалённо» посчитаны в основном по русским вакансиям: их не выводим.
 */
function sectionData(deps: RouteDeps, key: { place: string; role?: string }, city: string) {
  if (city === REMOTE_SLUG) return {};
  const stats = deps.multiSourceEngine.getPublicCatalogSalaryStats(key);
  const facts = deps.multiSourceEngine.getPublicCatalogSectionFacts(key);
  const figures: SectionFacts | undefined = facts ? { ...facts, median: null } : undefined;
  const median = localMedian(placeCurrency(city), stats);
  return {
    ...(stats ? { stats } : {}),
    ...(figures ? { figures } : {}),
    ...(median ? { localMedian: median } : {}),
  };
}

interface ListingTarget {
  readonly city: LanguagePlace;
  readonly summary: CatalogListingSummary;
}

/** Список города или роли в городе этого языка; иначе — куда увести читателя. */
function listingTarget(
  listings: readonly CatalogListingSummary[],
  code: CatalogLanguage,
  place: string,
  role: string | undefined,
): ListingTarget | { readonly moved: string } {
  const root = `/${code}/vacancies`;
  const city = languagePlace(code, place);
  if (!city) return { moved: root };
  const cityPath = `${root}/${city.slug}`;
  const summary = role
    ? listings.find((listing) => listing.role === role && listing.place === city.slug)
    : listings.find((listing) => !listing.role && listing.place === city.slug);
  if (!summary) return { moved: role ? cityPath : root };
  if (!role && place !== city.slug) return { moved: cityPath };
  return { city, summary };
}

interface ListingRequest {
  readonly code: CatalogLanguage;
  readonly place: string;
  readonly facets: Facets;
  readonly position: Position;
}

/** Вакансии списка: у роли — её адрес, у города — вместе с другими написаниями. */
function targetList(
  deps: RouteDeps,
  { code, facets, position }: ListingRequest,
  { city, summary }: ListingTarget,
) {
  const places = slugsOf(city);
  const perPlace = city.slug === REMOTE_SLUG ? REMOTE_WINDOW : CITY_WINDOW;
  const role = summary.role ? { role: summary.role } : {};
  const from = position.from ? { from: position.from } : {};
  // Под этим написанием города список роли и лежит в базе: по нему берутся цифры раздела.
  const stored = summary.role ? parseListingPath(summary.path)?.place : undefined;
  return {
    stored: stored ?? city.slug,
    list: listOf(deps, { code, places, perPlace, ...role, ...from }, facets),
  };
}

function listingDocument(
  deps: RouteDeps,
  listings: readonly CatalogListingSummary[],
  asked: ListingRequest,
  target: ListingTarget,
): { readonly html: string } | { readonly moved: string } | undefined {
  const { code, facets, position } = asked;
  const { offset, from } = position;
  const { city, summary } = target;
  const { stored, list } = targetList(deps, asked, target);
  if (!list) return undefined;
  if (list.keys.length === 0 && !isFiltered(facets) && !from && !list.next) {
    return { moved: summary.role ? `/${code}/vacancies/${city.slug}` : `/${code}/vacancies` };
  }
  const entries = entriesAt(deps, list, offset);
  // Свои числа списка точны, когда он прочитан весь; у «удалённо» число — только то, что показано.
  const whole = !list.next && !from;
  const partial = isFiltered(facets) && !whole;
  const exact = whole || (!isFiltered(facets) && city.slug === REMOTE_SLUG);
  const total = exact || partial ? list.keys.length : summary.count;
  const key = { place: city.slug, ...(summary.role ? { role: summary.role } : {}) };
  const section = sectionData(deps, { ...key, place: stored }, city.slug);
  const stats =
    section.stats && exact
      ? { ...section.stats, withSalary: list.withSalary, withRange: list.withRange }
      : section.stats;
  const built = buildListingPageFromEntries(
    entries,
    summary,
    Math.floor(offset / CATALOG_PAGE_SIZE) + 1,
    total,
  );
  const page = paged(built, summary.path, list, facets, position);
  const document = renderCatalogDocument(page, catalogFilterGroupsFromListings(listings, key), {
    ...section,
    ...(stats ? { stats } : {}),
    search: searchState(facets),
    ...(entries.length === 0 && !page.nextPath ? { fresh: freshEntries(deps, code) } : {}),
  });
  const pairs = cityPairs(deps, city, summary.role);
  return { html: languageDocument(document, { code, indexed: false, pairs }) };
}

/** B574: список с релокацией идёт по всему каталогу; здесь из него остаются вакансии языка. */
function relocationDocument(
  code: CatalogLanguage,
  deps: RouteDeps,
  listings: readonly CatalogListingSummary[],
  position: Position,
): { readonly html: string } | { readonly moved: string } | undefined {
  const engine = deps.multiSourceEngine;
  const { offset, from } = position;
  const reader: EntriesReader = ({ after }) =>
    engine.getPublicCatalogChipPage({
      listKey: RELOCATION_LIST_KEY,
      chip: 'relocation',
      limit: RELOCATION_WINDOW,
      ...(after ? { after } : {}),
    });
  const window = { code, places: [RELOCATION_PLACE], perPlace: RELOCATION_WINDOW };
  const list = languageList(engine, reader, { ...window, ...(from ? { from } : {}) });
  if (!list) return undefined;
  if (list.keys.length === 0 && !list.next && !from) return { moved: `/${code}/vacancies` };
  const russian = listingPath(RELOCATION_PLACE)!;
  const summary = {
    place: RELOCATION_PLACE,
    placeLabel: t('С релокацией'),
    path: russian,
    count: list.keys.length,
  };
  const built = buildListingPageFromEntries(
    entriesAt(deps, list, offset),
    summary,
    Math.floor(offset / CATALOG_PAGE_SIZE) + 1,
    list.keys.length,
  );
  const document = renderCatalogDocument(
    paged(built, russian, list, {}, position),
    catalogFilterGroupsFromListings(listings),
  );
  const pairs = Object.fromEntries([
    ['ru', russian],
    ...CATALOG_LANGUAGES.map((other) => [cabinetLanguage(other), `/${other}${russian}`]),
  ]);
  return { html: languageDocument(document, { code, indexed: false, pairs }) };
}

async function handleListing(
  code: CatalogLanguage,
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const parsed = parseListingPath(request.url.slice(code.length + 1));
  if (!parsed) return reply.callNotFound();
  const facets = facetsOf(request, code);
  const asked = { code, place: parsed.place, facets, position: positionOf(request) };
  const result = inLanguage(cabinetLanguage(code), () => {
    const listings = listingsOf(deps, code);
    if (!listings) return undefined;
    if (parsed.place === RELOCATION_PLACE && !parsed.role) {
      return relocationDocument(code, deps, listings, asked.position);
    }
    const known = withHiddenRemote(deps, code, listings);
    const target = listingTarget(known, code, parsed.place, parsed.role);
    return 'moved' in target ? target : listingDocument(deps, listings, asked, target);
  });
  if (!result) return reply.callNotFound();
  if ('moved' in result) return reply.redirect(result.moved, 302);
  return sendDocument(reply, result.html);
}

function goneDocument(code: CatalogLanguage): string {
  const html = renderGoneDocument(buildCatalogPageFromEntries([], 1, 0));
  return languageDocument(html, { code, indexed: false });
}

/** Снятая вакансия: архивная страница с открытыми вакансиями этого языка или 410. */
function sendClosed(code: CatalogLanguage, deps: RouteDeps, reply: FastifyReply, key: string) {
  const card = readCatalogArchiveCard(deps.config.databasePath, key);
  if (!card || archivePageDecision(card, new Date()) === 'gone') {
    return sendDocument(
      reply,
      inLanguage(cabinetLanguage(code), () => goneDocument(code)),
      410,
    );
  }
  if (archivedRank(code, card) === undefined) return reply.redirect(card.path, 302);
  const html = inLanguage(cabinetLanguage(code), () => {
    const similar = similarOpen(deps, card);
    const shown = similar.items.filter((entry) => languageRank(code, entry) !== undefined);
    const listing = publishedListingPath(deps, card);
    const inSet = card.placeSlug ? languagePlace(code, card.placeSlug) : undefined;
    const document = renderArchivedVacancyDocument({
      entry: localizedEntry(archiveEntry(card)),
      closedAt: card.lastSeenAt,
      similar: shown.map(localizedEntry),
      similarSameRole: similar.sameRole,
      ...(listing && inSet ? { listingPath: listing } : {}),
    });
    return languageDocument(document, { code, indexed: false });
  });
  return sendDocument(reply, html);
}

/**
 * Карточка языка закрыта от роботов, поэтому без `JobPosting`. `lang="en"` получает только
 * английский текст на странице другого языка.
 */
function languageDetail(detail: VacancyDetail, entry: CatalogEntry, code: CatalogLanguage) {
  const { language: _letters, ...rest } = detail;
  const english = code !== 'en' && entryLanguage(entry) === 'en';
  return {
    ...rest,
    entry,
    jsonLd: {
      ...detail.jsonLd,
      '@graph': detail.jsonLd['@graph'].filter((node) => node['@type'] !== 'JobPosting'),
    },
    ...(english ? { language: 'en' as const } : {}),
  };
}

/** Карточка языка или переезд на русский адрес. */
type CardAnswer = { readonly html: string } | { readonly moved: string };

async function handleVacancy(
  code: CatalogLanguage,
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const russianUrl = request.url.slice(code.length + 1);
  const key = parseVacancyPath(russianUrl);
  if (!key) return reply.callNotFound();
  const engine = deps.multiSourceEngine;
  const projected = engine.getPublicCatalogEntry(key);
  const moved = readCatalogRedirect(deps.config.databasePath, key);
  const path = russianUrl.split('?')[0]!.replace(/\/$/u, '');
  if (moved?.path && moved.path !== path && (!projected || moved.oldPath === path)) {
    return reply.redirect(`/${code}${moved.path}`, 301);
  }
  // Вакансию с hh.ru или на русском показывает только русская карточка.
  if (projected && languageRank(code, projected) === undefined) {
    return reply.redirect(projected.path, 302);
  }
  const cluster = projected
    ? engine.getPublicCatalogCluster(projected.clusterId)
    : engine.getPublicCatalogClusters().find((item) => vacancyKey(item.id) === key);
  if (!cluster) return sendClosed(code, deps, reply, key);
  const full = engine.getVacancy(textRecordIdOf(cluster));
  const page = inLanguage<CardAnswer | undefined>(cabinetLanguage(code), () => {
    const detail = buildVacancyDetail(
      cluster,
      full?.fullDescription ?? full?.description,
      full,
      new Date(),
      () => ({ described: false }),
      () => false,
    );
    if (!detail) return undefined;
    if (!projected && languageRank(code, detail.entry) === undefined) {
      return { moved: detail.entry.path };
    }
    const entry = localizedEntry({ ...detail.entry, path: projected?.path ?? detail.entry.path });
    const document = renderVacancyDocument(languageDetail(detail, entry, code));
    return { html: languageDocument(document, { code, indexed: false }) };
  });
  if (!page) return sendClosed(code, deps, reply, key);
  return 'moved' in page ? reply.redirect(page.moved, 302) : sendDocument(reply, page.html);
}

const indexes = new WeakMap<readonly CatalogListingSummary[], CatalogSearchIndex>();

function sendJson(reply: FastifyReply, body: unknown) {
  return reply
    .header('Cache-Control', 'public, max-age=300')
    .type('application/json; charset=utf-8')
    .send(body);
}

async function handleSearchIndex(
  code: CatalogLanguage,
  deps: RouteDeps,
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  return sendJson(reply, searchIndexOf(code, listingsOf(deps, code) ?? []));
}

function searchIndexOf(code: CatalogLanguage, listings: readonly CatalogListingSummary[]) {
  const index = indexes.get(listings) ?? buildSearchIndex(listings, cabinetLanguage(code));
  indexes.set(listings, index);
  return index;
}

/** B918: куда ведёт «Найти» — решает сервер, а не справочник в браузере. */
async function handleResolve(
  code: CatalogLanguage,
  deps: RouteDeps,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const listings = listingsOf(deps, code) ?? [];
  // Тот же первый кусок, что покажет страница поиска; недочитанный считается найденным.
  const findsTitle = (title: string) => {
    const list = listOf(deps, rootRequest(code), { title });
    return !list || list.keys.length > 0 || list.next !== undefined;
  };
  const catalog = languageSearchCatalog(code, listings, searchIndexOf(code, listings), findsTitle);
  return sendTarget(reply, resolveSearch(searchAsked(request), catalog));
}

async function handleHomeCounts(
  code: CatalogLanguage,
  deps: RouteDeps,
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const listings = listingsOf(deps, code) ?? [];
  const cities = Object.fromEntries(
    listings.filter((listing) => !listing.role).map((listing) => [listing.place, listing.count]),
  );
  return sendJson(reply, { cities, pairs: homeVacancyCounts(listings).pairs });
}

export function registerVacancyCatalogLanguageRoutes(app: FastifyInstance, deps: RouteDeps): void {
  const onRequest = signedOutLimit(app, CONTINUATION_LIMIT, asksMore);
  const onResolve = resolveLimit(app);
  for (const code of CATALOG_LANGUAGES) {
    const root = `/${code}/vacancies`;
    const route = (path: string, handler: typeof handleRoot) =>
      app.get(path, { onRequest }, withDeps(deps, handler.bind(null, code)));
    route(`${root}/home-counts.json`, handleHomeCounts);
    route(`${root}/search-index.json`, handleSearchIndex);
    app.get(
      `${root}/resolve.json`,
      { onRequest: onResolve },
      withDeps(deps, handleResolve.bind(null, code)),
    );
    route(root, handleRoot);
    route(`${root}/job/:slug`, handleVacancy);
    route(`${root}/:place`, handleListing);
    route(`${root}/:place/:role`, handleListing);
    // Номеров страниц у этих списков нет: дальше ведёт «Показать ещё» (`?after=`).
    app.get(`${root}/page/:page`, async (_request, reply) => reply.redirect(root, 301));
    app.get(`${root}/:place/page/:page`, async (request, reply) =>
      reply.redirect(request.url.split('/page/')[0]!, 301),
    );
    app.get(`${root}/:place/:role/page/:page`, async (request, reply) =>
      reply.redirect(request.url.split('/page/')[0]!, 301),
    );
  }
}
