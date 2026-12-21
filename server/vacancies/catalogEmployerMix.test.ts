import { describe, expect, it } from 'vitest';
import { loadMixedCatalogPage, mixEmployerPages } from './catalogEmployerMix';
import type {
  CatalogCursor,
  CatalogEntriesPage,
  CatalogEntriesQuery,
  CatalogEntryRow,
} from './vacancyCatalogProjection';

const SIZE = 24;

function row(index: number, company: string): CatalogEntryRow {
  const publishedMs = Date.UTC(2026, 11, 20) - index * 60_000;
  return {
    key: `k${String(index).padStart(4, '0')}`,
    company,
    title: `Role ${index}`,
    publishedAt: new Date(publishedMs).toISOString(),
    clusterId: `c${index}`,
    status: 'active',
  } as unknown as CatalogEntryRow;
}

/** The list as the store serves it: the newest first, a keyset cursor, never an offset. */
function store(rows: readonly CatalogEntryRow[]) {
  const ms = (entry: CatalogEntryRow) => Date.parse(entry.publishedAt);
  const loads: CatalogEntriesQuery[] = [];
  const load = (query: CatalogEntriesQuery): CatalogEntriesPage => {
    loads.push(query);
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
  };
  return { load, loads };
}

function walk(rows: readonly CatalogEntryRow[]): CatalogEntryRow[][] {
  const { load } = store(rows);
  const pages: CatalogEntryRow[][] = [];
  let after: CatalogCursor | undefined;
  for (let guard = 0; guard < 50; guard += 1) {
    const page = loadMixedCatalogPage(load, { limit: SIZE, ...(after ? { after } : {}) });
    pages.push([...page.items]);
    if (!page.nextCursor) break;
    after = page.nextCursor;
  }
  return pages;
}

/** The prod morning: 20 vacancies of one employer, 3 of another, then everyone else. */
function flood(): CatalogEntryRow[] {
  const rows: CatalogEntryRow[] = [];
  for (let i = 0; i < 20; i += 1) rows.push(row(rows.length, 'Agnico Eagle'));
  for (let i = 0; i < 3; i += 1) rows.push(row(rows.length, 'Chicago Transit Authority'));
  for (let i = 0; i < 160; i += 1) rows.push(row(rows.length, `Employer ${i}`));
  return rows;
}

describe('первая страница каталога не отдаётся одному работодателю (B889)', () => {
  it('не больше двух вакансий работодателя подряд и трёх на страницу', () => {
    const [first] = walk(flood());
    expect(first).toHaveLength(SIZE);
    const names = first!.map((r) => r.company);
    for (let i = 2; i < names.length; i += 1) {
      expect(names[i] === names[i - 1] && names[i] === names[i - 2]).toBe(false);
    }
    for (const name of new Set(names)) {
      expect(names.filter((n) => n === name).length).toBeLessThanOrEqual(3);
    }
  });

  it('«Показать ещё» ничего не теряет и не повторяет', () => {
    const rows = flood();
    const seen = walk(rows).flat();
    expect(new Set(seen.map((r) => r.key)).size).toBe(seen.length);
    expect(seen.map((r) => r.key).sort()).toEqual(rows.map((r) => r.key).sort());
  });

  it('держит порядок по свежести, где работодатели не повторяются', () => {
    const rows = Array.from({ length: 100 }, (_, i) => row(i, `Employer ${i}`));
    expect(
      walk(rows)
        .flat()
        .map((r) => r.key),
    ).toEqual(rows.map((r) => r.key));
  });

  it('когда других работодателей нет, список всё равно отдаётся целиком', () => {
    const rows = Array.from({ length: 60 }, (_, i) => row(i, 'Only Employer'));
    expect(walk(rows).flat()).toHaveLength(60);
  });

  it('безымянный работодатель не считается одним', () => {
    const rows = Array.from({ length: 30 }, (_, i) => row(i, ''));
    expect(walk(rows)[0]!.map((r) => r.key)).toEqual(rows.slice(0, SIZE).map((r) => r.key));
  });

  it('новые вакансии между нажатиями не двигают уже показанное окно', () => {
    const rows = flood();
    const { load } = store(rows);
    const first = loadMixedCatalogPage(load, { limit: SIZE });
    const fresh = [row(-1, 'Newcomer'), ...rows];
    const second = loadMixedCatalogPage(store(fresh).load, {
      limit: SIZE,
      ...(first.nextCursor ? { after: first.nextCursor } : {}),
    });
    const shown = new Set(first.items.map((r) => r.key));
    expect(second.items.some((r) => shown.has(r.key))).toBe(false);
  });

  it('список с фильтром («Компания», формат, зарплата) остаётся как есть', () => {
    const rows = flood();
    const { load, loads } = store(rows);
    loadMixedCatalogPage(load, { limit: SIZE, company: 'Agnico Eagle' });
    expect(loads).toHaveLength(1);
    expect(loads[0]?.limit).toBe(SIZE);
  });

  it('mixEmployerPages: страница короче окна не теряет остаток', () => {
    const rows = flood().slice(0, 40);
    const pages = mixEmployerPages(rows, SIZE);
    expect(pages.flat()).toHaveLength(40);
  });
});
