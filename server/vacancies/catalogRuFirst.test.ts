import { describe, expect, it } from 'vitest';
import { loadRuFirstCatalogPage } from './catalogRuFirst';
import type {
  CatalogCursor,
  CatalogEntriesPage,
  CatalogEntriesQuery,
  CatalogEntryRow,
} from './vacancyCatalogProjection';

const SIZE = 24;

function row(index: number, over: Partial<CatalogEntryRow> = {}): CatalogEntryRow {
  const publishedMs = Date.UTC(2026, 11, 20) - index * 60_000;
  return {
    key: `k${String(index).padStart(4, '0')}`,
    company: `Company ${index}`,
    title: `Role ${index}`,
    publishedAt: new Date(publishedMs).toISOString(),
    clusterId: `c${index}`,
    status: 'active',
    ...over,
  } as unknown as CatalogEntryRow;
}

const russian = (index: number, company = `Компания ${index}`): CatalogEntryRow =>
  row(index, { title: `Менеджер ${index}`, salaryLabel: 'от 90 000 ₽ в месяц', company });

/** Хранилище как есть: новые сверху, курсор по ключу, фильтр «русская с зарплатой». */
function store(rows: readonly CatalogEntryRow[]) {
  const ms = (entry: CatalogEntryRow) => Date.parse(entry.publishedAt);
  const loads: CatalogEntriesQuery[] = [];
  const load = (query: CatalogEntriesQuery): CatalogEntriesPage => {
    loads.push(query);
    const after = query.after;
    const base = query.ruSalaried
      ? rows.filter((r) => /[А-Яа-я]/.test(r.title) && r.salaryLabel)
      : rows;
    const rest = after
      ? base.filter(
          (r) => ms(r) < after.publishedMs || (ms(r) === after.publishedMs && r.key > after.key),
        )
      : base;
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
  for (let guard = 0; guard < 200; guard += 1) {
    const page = loadRuFirstCatalogPage(load, { limit: SIZE, ...(after ? { after } : {}) });
    if (!page) throw new Error('no page');
    pages.push([...page.items]);
    if (!page.nextCursor) break;
    after = page.nextCursor;
  }
  return pages;
}

describe('B889: русские вакансии с зарплатой — в начале списка', () => {
  // Свежие зарубежные без зарплаты, под ними русские с зарплатой.
  const rows = [
    ...Array.from({ length: 60 }, (_, i) => row(i)),
    ...Array.from({ length: 120 }, (_, i) => russian(100 + i)),
    ...Array.from({ length: 30 }, (_, i) => row(300 + i)),
  ];

  it('первые две страницы — свежие русские с зарплатой, дальше обычный список', () => {
    const pages = walk(rows);
    for (const page of pages.slice(0, 2)) {
      expect(page).toHaveLength(SIZE);
      expect(page.every((entry) => /[А-Яа-я]/.test(entry.title) && entry.salaryLabel)).toBe(true);
    }
    expect(pages[2]?.[0]?.key).toBe('k0000');
  });

  it('без пропусков и повторов: каждая вакансия ровно один раз', () => {
    const keys = walk(rows)
      .flat()
      .map((entry) => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBe(rows.length);
  });

  it('не больше трёх вакансий одного работодателя на странице', () => {
    const batch = [
      ...Array.from({ length: 30 }, (_, i) => russian(i, 'Магнит')),
      ...Array.from({ length: 60 }, (_, i) => russian(100 + i)),
    ];
    const [first, second] = walk(batch);
    for (const page of [first, second]) {
      expect(page?.filter((entry) => entry.company === 'Магнит').length).toBeLessThanOrEqual(3);
    }
  });

  it('вакансия без названного работодателя в начало не попадает', () => {
    const anonymous = Array.from({ length: 40 }, (_, i) => russian(i - 50, 'частный работодатель'));
    const pages = walk([...anonymous, ...rows]);
    expect(pages[0]?.some((entry) => entry.company === 'частный работодатель')).toBe(false);
  });

  it('русских с зарплатой нет — список как был', () => {
    const foreign = Array.from({ length: 50 }, (_, i) => row(i));
    const pages = walk(foreign);
    expect(pages[0]?.[0]?.key).toBe('k0000');
    expect(pages.flat()).toHaveLength(50);
  });

  it('русских меньше страницы — начала нет, список как был', () => {
    const few = [...rows.slice(0, 60), ...Array.from({ length: 5 }, (_, i) => russian(500 + i))];
    const pages = walk(few);
    expect(pages[0]?.[0]?.key).toBe('k0000');
    expect(pages.flat()).toHaveLength(65);
  });

  it('страница с фильтром или местом обычная', () => {
    const { load, loads } = store(rows);
    loadRuFirstCatalogPage(load, { limit: SIZE, place: 'moskva' });
    loadRuFirstCatalogPage(load, { limit: SIZE, salaryFrom: 100_000 });
    expect(loads.some((query) => query.ruSalaried)).toBe(false);
  });
});
