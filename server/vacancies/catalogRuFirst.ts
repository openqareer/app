import { isNamedEmployer } from '../../shared/employerLabel';
import {
  loadMixedCatalogPage,
  mixEmployerPages,
  textFirst,
  type TextProbe,
} from './catalogEmployerMix';
import type {
  CatalogCursor,
  CatalogEntriesPage,
  CatalogEntriesQuery,
  CatalogEntryRow,
} from './vacancyCatalogProjection';

/**
 * B889: первые страницы русского списка. Сначала свежие вакансии на русском с названной
 * зарплатой и работодателем (то же правило, что у ленты главной), по два раза по странице,
 * дальше обычный список по дате без этих карточек: пропусков и повторов нет.
 */
export const RU_HEAD_PAGES = 2;
const POOL_PAGES = 6;
const HEAD_KEY = 'ru-head';
const CYRILLIC = /[А-Яа-яЁё]/u;

type Load = (query: CatalogEntriesQuery) => CatalogEntriesPage | undefined;

function isRootList(query: CatalogEntriesQuery): boolean {
  return (
    !query.place &&
    !query.role &&
    !query.company &&
    !query.title &&
    !query.format &&
    query.salaryFrom === undefined
  );
}

function isRussianSalaried(entry: CatalogEntryRow): boolean {
  return CYRILLIC.test(entry.title) && Boolean(entry.salaryLabel) && isNamedEmployer(entry.company);
}

/** Полные страницы начала: свежие русские с зарплатой, не больше трёх от работодателя. */
function headPages(load: Load, limit: number, withoutText?: TextProbe): CatalogEntryRow[][] {
  const pool = load({ limit: limit * POOL_PAGES, ruSalaried: true, knownTotal: 0 });
  const rows = textFirst((pool?.items ?? []).filter(isRussianSalaried), withoutText);
  return mixEmployerPages(rows, limit)
    .filter((page) => page.length === limit)
    .slice(0, RU_HEAD_PAGES);
}

function headCursor(page: number): CatalogCursor {
  return { publishedMs: 0, key: HEAD_KEY, head: page };
}

/** Остальной список: карточки начала в нём не повторяются. */
function withoutHead(load: Load, hidden: ReadonlySet<string>): Load {
  if (hidden.size === 0) return load;
  return (query) => {
    const page = load(query);
    return page && { ...page, items: page.items.filter((entry) => !hidden.has(entry.key)) };
  };
}

export function loadRuFirstCatalogPage(
  load: Load,
  query: CatalogEntriesQuery,
  withoutText?: TextProbe,
): CatalogEntriesPage | undefined {
  if (!isRootList(query)) return loadMixedCatalogPage(load, query, withoutText);
  const pages = headPages(load, query.limit, withoutText);
  const cursor = query.after;
  const index = cursor?.head ?? (cursor ? pages.length : 0);
  const shown = pages[index];
  if (shown) {
    // Итог — тот же, что у обычного списка: хранилище отдаёт его без пересчёта.
    const total = load({ limit: 1 })?.total ?? 0;
    return { items: shown, total, nextCursor: headCursor(index + 1) };
  }
  const hidden = new Set(pages.flat().map((entry) => entry.key));
  const { after: _after, ...rest } = query;
  const tail = cursor && cursor.head === undefined ? query : rest;
  return loadMixedCatalogPage(withoutHead(load, hidden), tail, withoutText);
}
