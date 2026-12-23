import type {
  CatalogCursor,
  CatalogEntriesPage,
  CatalogEntriesQuery,
  CatalogEntryRow,
} from './vacancyCatalogProjection';

/**
 * B889: the first pages of the catalog. Sorted by date alone, one employer's fresh batch
 * (20 of 24 cards from one mining company on the day it was first read) fills the page.
 * Inside a window of the first pages an employer gets at most 3 cards a page and never
 * 3 in a row; the rest of the window is shown on the following pages, nothing is dropped.
 */
export const MIX_WINDOW_PAGES = 4;
const PER_PAGE = 3;
const IN_A_ROW = 2;

function employerOf(entry: CatalogEntryRow): string {
  return entry.company.trim().toLowerCase();
}

/** Cuts the window into pages by the rule; a row nobody else can replace is taken as it is. */
export function mixEmployerPages(
  rows: readonly CatalogEntryRow[],
  pageSize: number,
): CatalogEntryRow[][] {
  const rest = [...rows];
  const pages: CatalogEntryRow[][] = [];
  while (rest.length > 0) {
    const page: CatalogEntryRow[] = [];
    const counts = new Map<string, number>();
    while (page.length < pageSize && rest.length > 0) {
      const names = page.map(employerOf);
      const fits = (entry: CatalogEntryRow): boolean => {
        const name = employerOf(entry);
        if (name === '') return true;
        const run = names.slice(-IN_A_ROW);
        return (
          (counts.get(name) ?? 0) < PER_PAGE &&
          !(run.length === IN_A_ROW && run.every((other) => other === name))
        );
      };
      const index = Math.max(0, rest.findIndex(fits));
      const [taken] = rest.splice(index, 1);
      if (!taken) break;
      page.push(taken);
      const name = employerOf(taken);
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    pages.push(page);
  }
  return pages;
}

/**
 * B891: какие из карточек без текста (id кластера). Вызывается один раз на окно первых страниц.
 */
export type TextProbe = (entries: readonly CatalogEntryRow[]) => ReadonlySet<string>;

/** Карточки с текстом первыми, без текста — после них; порядок по дате внутри каждой части. */
export function textFirst(
  rows: readonly CatalogEntryRow[],
  withoutText: TextProbe | undefined,
): CatalogEntryRow[] {
  if (!withoutText) return [...rows];
  const missing = withoutText(rows);
  if (missing.size === 0) return [...rows];
  return [
    ...rows.filter((entry) => !missing.has(entry.clusterId)),
    ...rows.filter((entry) => missing.has(entry.clusterId)),
  ];
}

function isMixed(query: CatalogEntriesQuery): boolean {
  return !query.company && !query.title && !query.format && query.salaryFrom === undefined;
}

type Load<Page extends CatalogEntriesPage | undefined> = (query: CatalogEntriesQuery) => Page;

/**
 * One request of the list. Without a cursor, or with a cursor of the window, the window is
 * read again from its first row (a keyset read, so a vacancy added above does not move it)
 * and the page asked for is cut out of it; past the window the list is the plain keyset one.
 */
export function loadMixedCatalogPage<Page extends CatalogEntriesPage | undefined>(
  load: Load<Page>,
  query: CatalogEntriesQuery,
  withoutText?: TextProbe,
): Page | CatalogEntriesPage {
  const cursor = query.after;
  if (!isMixed(query) || (cursor && !cursor.mix)) return load(query);
  const { after: _after, ...rest } = query;
  const window = load({
    ...rest,
    limit: query.limit * MIX_WINDOW_PAGES,
    ...(cursor?.mix ? { after: { publishedMs: cursor.mix.startMs, key: '' } } : {}),
  });
  if (!window) return window;
  const pages = mixEmployerPages(textFirst(window.items, withoutText), query.limit);
  const index = cursor?.mix?.page ?? 0;
  const first = window.items[0];
  const end = window.items.at(-1);
  const startMs = cursor?.mix?.startMs ?? (first ? Date.parse(first.publishedAt) : 0);
  const next: CatalogCursor | undefined =
    index + 1 < pages.length && end
      ? {
          publishedMs: Date.parse(end.publishedAt),
          key: end.key,
          mix: { startMs, page: index + 1 },
        }
      : window.nextCursor;
  return {
    items: pages[index] ?? [],
    total: window.total,
    ...(next ? { nextCursor: next } : {}),
  };
}
