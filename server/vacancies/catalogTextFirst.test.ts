import { describe, expect, it } from 'vitest';
import { loadMixedCatalogPage } from './catalogEmployerMix';
import { loadRuFirstCatalogPage } from './catalogRuFirst';
import type {
  CatalogCursor,
  CatalogEntriesPage,
  CatalogEntriesQuery,
  CatalogEntryRow,
} from './vacancyCatalogProjection';

const SIZE = 24;

function row(index: number): CatalogEntryRow {
  const publishedMs = Date.UTC(2026, 11, 20) - index * 60_000;
  return {
    key: `k${String(index).padStart(4, '0')}`,
    company: `Employer ${index}`,
    title: `Role ${index}`,
    publishedAt: new Date(publishedMs).toISOString(),
    clusterId: `cluster-${index}`,
    status: 'active',
  } as unknown as CatalogEntryRow;
}

const rows = Array.from({ length: 400 }, (_, index) => row(index));
/** Каждая третья карточка без текста. */
const noText = new Set(rows.filter((_, index) => index % 3 === 0).map((entry) => entry.clusterId));
const probe = (entries: readonly CatalogEntryRow[]): ReadonlySet<string> =>
  new Set(entries.map((entry) => entry.clusterId).filter((id) => noText.has(id)));

function load(query: CatalogEntriesQuery): CatalogEntriesPage {
  const ms = (entry: CatalogEntryRow) => Date.parse(entry.publishedAt);
  const after = query.after;
  const rest = after
    ? rows.filter(
        (r) => ms(r) < after.publishedMs || (ms(r) === after.publishedMs && r.key > after.key),
      )
    : rows;
  const items = rest.slice(0, query.limit);
  const last = items.at(-1);
  const nextCursor: CatalogCursor | undefined =
    rest.length > items.length && last ? { publishedMs: ms(last), key: last.key } : undefined;
  return { items, total: rows.length, ...(nextCursor ? { nextCursor } : {}) };
}

function walk(withoutText?: typeof probe): CatalogEntryRow[][] {
  const pages: CatalogEntryRow[][] = [];
  let after: CatalogCursor | undefined;
  for (let guard = 0; guard < 40; guard += 1) {
    const page = loadMixedCatalogPage(
      load,
      { limit: SIZE, ...(after ? { after } : {}) },
      withoutText,
    );
    pages.push([...page.items]);
    if (!page.nextCursor) break;
    after = page.nextCursor;
  }
  return pages;
}

describe('B891: первые страницы списка берут вакансии с текстом первыми', () => {
  it('на первых двух страницах нет карточек без текста, они идут после тех, что с текстом', () => {
    const pages = walk(probe);
    expect(pages[0]!.filter((entry) => noText.has(entry.clusterId))).toEqual([]);
    expect(pages[1]!.filter((entry) => noText.has(entry.clusterId))).toEqual([]);
    const windowPages = pages.slice(0, 4).flat();
    const firstWithout = windowPages.findIndex((entry) => noText.has(entry.clusterId));
    expect(windowPages.slice(firstWithout).every((entry) => noText.has(entry.clusterId))).toBe(
      true,
    );
  });

  it('ничего не теряется и не повторяется: весь список обходится и совпадает с прежним составом', () => {
    const withProbe = walk(probe).flat();
    const plain = walk().flat();
    expect(new Set(withProbe.map((entry) => entry.key)).size).toBe(withProbe.length);
    expect(withProbe.map((entry) => entry.key).sort()).toEqual(
      plain.map((entry) => entry.key).sort(),
    );
  });

  it('без пробы список прежний', () => {
    const plain = walk().flat();
    expect(plain.slice(0, 5).map((entry) => entry.key)).toEqual(
      rows.slice(0, 5).map((entry) => entry.key),
    );
  });

  it('русский список с началом тоже берёт пробу', () => {
    const page = loadRuFirstCatalogPage(load, { limit: SIZE }, probe);
    expect(page?.items.some((entry) => noText.has(entry.clusterId))).toBe(false);
  });
});
