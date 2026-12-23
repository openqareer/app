import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { loadMixedCatalogPage } from './catalogEmployerMix';
import { languageList, type PlaceCursors } from './catalogLanguageList';
import {
  TITLE_KEY_CAP,
  TITLE_REQUEST_MS,
  TITLE_WHOLE_WORD_CARDS,
  titleSearchKey,
} from './catalogTitleSearch';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import type { CatalogEntriesQuery } from './vacancyCatalogProjection';
import { CATALOG_PAGE_SIZE } from './vacancyCatalogPage';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { decodeCatalogCursor, encodeCatalogCursor } from './vacancyCatalogProjection';
import { decodeFrom, encodeFrom } from './catalogLanguageList';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

/** Новее — больший индекс: список идёт от новых к старым. */
const cluster = (
  index: number,
  [title, city = 'Paris', company = `Acme ${index}`]: Titles[number],
): VacancyCluster => ({
  id: `cluster-${index}`,
  canonicalTitle: title,
  canonicalCompany: company,
  canonicalLocation: city,
  isRemote: false,
  descriptionSummary: 'We build products that our customers use every day with the whole team.',
  skills: [],
  primaryUrl: `https://example.test/${index}`,
  sources: [
    {
      sourceType: 'json_api',
      sourceId: 'src1',
      sourceUrl: `https://example.test/${index}`,
      observedAt: '2026-09-01T10:00:00.000Z',
    },
  ],
  firstObservedAt: new Date(Date.UTC(2026, 8, 10) + index * 3_600_000).toISOString(),
  lastSeenAt: '2026-09-28T10:00:00.000Z',
  status: 'active',
  vacanciesCount: 1,
});

type Titles = readonly (readonly [string, string?, string?])[];

const TITLES: Titles = [
  ['Comptable (H/F)'],
  ['Développeur Web', 'Lyon'],
  ...Array.from(
    { length: 10 },
    (_, index) => ['Product Manager', index % 3 ? 'Paris' : 'Lyon'] as const,
  ),
];

function open(titles: Titles = TITLES) {
  const directory = mkdtempSync(join(tmpdir(), 'catalog-title-'));
  directories.push(directory);
  const databasePath = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  stores.push(store);
  store.saveClusters(titles.map((title, index) => cluster(index, title)));
  const engine = new MultiSourceVacancyEngine({ sources: [], pool: store });
  const page = (query: CatalogEntriesQuery) => engine.getPublicCatalogEntriesPage(query);
  /** Слово становится частым: его ищут просмотром свежих вакансий, а не по ключам. */
  const frequent = (word: string) => {
    const db = new DatabaseSync(databasePath);
    db.exec('BEGIN');
    const insert = db.prepare(
      "INSERT INTO vacancy_cluster_keys (kind, key, cluster_id) VALUES ('title_token', ?, ?)",
    );
    for (let index = 0; index <= TITLE_KEY_CAP; index += 1) insert.run(word, `other-${index}`);
    db.exec('COMMIT');
    db.close();
  };
  return { databasePath, page, frequent };
}

const ids = (page: { items: readonly { clusterId: string }[] } | undefined) =>
  (page?.items ?? []).map((item) => item.clusterId);

type Page = (query: CatalogEntriesQuery) => ReturnType<ReturnType<typeof open>['page']>;

/** Все страницы подряд по «Показать ещё». */
function walk(page: Page, query: CatalogEntriesQuery): { seen: string[]; pages: number } {
  const seen: string[] = [];
  let after = query.after;
  for (let pages = 1; pages < 30; pages += 1) {
    const found = page({ ...query, ...(after ? { after } : {}) });
    seen.push(...ids(found));
    after = found?.nextCursor;
    if (!after) return { seen, pages };
  }
  return { seen, pages: 30 };
}

const MANAGERS = Array.from({ length: 10 }, (_, index) => `cluster-${11 - index}`);

describe('поиск списка каталога по названию вакансии', () => {
  it('находит редкое название далеко за окном просмотра', () => {
    const { page } = open();
    const found = page({ limit: 5, title: ' comptable ', scanCap: 4 });
    expect(ids(found)).toEqual(['cluster-0']);
    expect(found?.nextCursor).toBeUndefined();
  });

  it('требует все слова названия и учитывает город', () => {
    const { page } = open();
    expect(ids(page({ limit: 5, title: 'développeur web', place: 'lyon' }))).toEqual(['cluster-1']);
    expect(ids(page({ limit: 5, title: 'développeur web', place: 'paris' }))).toEqual([]);
    expect(ids(page({ limit: 5, title: 'développeur java' }))).toEqual([]);
  });

  it.each(['glassblower', '!!'])('«%s»: пустой список без «Показать ещё»', (title) => {
    const { page } = open();
    const none = page({ limit: 5, title });
    expect(ids(none)).toEqual([]);
    expect(none?.nextCursor).toBeUndefined();
  });

  it('листает совпадения по порядку', () => {
    const { page } = open();
    expect(walk(page, { limit: 6, title: 'product manager' }).seen).toEqual(MANAGERS);
  });

  it('частое слово в нескольких городах: один проход по дате, потолок строк общий', () => {
    const { page, frequent } = open();
    frequent('manager');
    const query = { limit: 50, title: 'manager', places: ['paris', 'lyon'], scanCap: 4 };
    const first = page(query);
    expect(ids(first)).toEqual(MANAGERS.slice(0, 4));
    expect(walk(page, query)).toEqual({ seen: MANAGERS, pages: 3 });
    expect(walk(page, { ...query, places: ['lyon'] }).seen).toEqual(
      MANAGERS.filter((id) => (Number(id.slice(8)) - 2) % 3 === 0),
    );
  });

  it('просмотр останавливается по времени и продолжается с того же места', () => {
    const { page, frequent } = open();
    frequent('manager');
    let clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += TITLE_REQUEST_MS / 2));
    const first = page({ limit: 50, title: 'manager' });
    expect(ids(first).length).toBeLessThan(MANAGERS.length);
    expect(walk(page, { limit: 50, title: 'manager' }).seen).toEqual(MANAGERS);
  });

  it.each([
    ['по ключам слова', { title: 'comptable' }],
    ['по ключам компании', { title: 'comptable', company: 'Acme 0' }],
  ])('чтение %s не укладывается в общий срок: дальше просмотр и «Показать ещё»', (_name, asked) => {
    const { page } = open();
    let clock = 0;
    const slow = vi.spyOn(performance, 'now').mockImplementation(() => (clock += TITLE_REQUEST_MS));
    const query = { limit: 5, ...asked };
    const first = page(query);
    expect(ids(first)).toEqual([]);
    expect(first?.nextCursor).toBeDefined();
    expect(walk(page, query).seen).toEqual(['cluster-0']);
    // Недочитанное не запоминается: в срок тот же запрос снова идёт по ключам.
    slow.mockRestore();
    expect(ids(page(query))).toEqual(['cluster-0']);
    expect(page(query)?.nextCursor).toBeUndefined();
  });

  it('нет таких вакансий — пусто без продолжения; не успели прочитать — с продолжением', () => {
    const { page } = open();
    expect(page({ limit: 1, title: 'glasbläser' })?.nextCursor).toBeUndefined();
    let clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += TITLE_REQUEST_MS));
    const unfinished = page({ limit: 1, title: 'vitrier' });
    expect(ids(unfinished)).toEqual([]);
    expect(unfinished?.nextCursor).toBeDefined();
  });

  /** Часы, по которым ни один подсчёт не укладывается в срок. */
  const coldDisk = () => {
    let clock = 0;
    return vi.spyOn(performance, 'now').mockImplementation(() => (clock += TITLE_REQUEST_MS));
  };

  it('целое слово на странице есть, а подсчёт не успел: курсор не закрепляет режим', () => {
    const { page } = open([['Monteu Vitrier'], ['Product Manager']]);
    coldDisk();
    const first = page({ limit: 1, title: 'monteu' });
    const second = page({ limit: 1, title: 'monteu', after: first?.nextCursor });
    expect([...ids(first), ...ids(second)]).toContain('cluster-0');
    const cursor = ids(first).length > 0 ? first?.nextCursor : second?.nextCursor;
    expect(cursor ?? {}).not.toHaveProperty('lastWord');
  });

  it('пусто при непосчитанном слове: берётся начало слова и карточка отдаётся сразу', () => {
    const { page } = open([['Vitrier Monteur']]);
    expect(ids(page({ limit: 5, title: 'vitrier' }))).toEqual(['cluster-0']);
    coldDisk();
    expect(ids(page({ limit: 5, title: 'vitrier monteu' }))).toEqual(['cluster-0']);
  });

  it('подсчёт не успевает ни на одной странице: листание доходит до конца без повторов и пропусков', () => {
    const { page } = open([
      ['Monteu Vitrier'],
      ['Product Manager'],
      ['Vitrier Monteur'],
      ['Product Owner'],
      ['Monteuse'],
      ['Monteu'],
      ['Data Analyst'],
      ['Monteur'],
    ]);
    coldDisk();
    const query = { limit: 2, title: 'monteu' };
    const seen: string[] = [];
    let after: CatalogEntriesQuery['after'];
    for (let pages = 0; pages < 30; pages += 1) {
      const found = page({ ...query, ...(after ? { after } : {}) });
      seen.push(...ids(found));
      if (!found?.nextCursor) break;
      // Курсор, равный входному, оставил бы «Показать ещё» на месте.
      expect(found.nextCursor).not.toEqual(after);
      after = found.nextCursor;
    }
    const all = ['cluster-0', 'cluster-2', 'cluster-4', 'cluster-5', 'cluster-7'];
    expect([...seen].sort()).toEqual(all);
  });

  const SPECIAL: Titles = [
    ['C++ Developer'],
    ['C# Developer'],
    ['R Programmer'],
    ['Developer C'],
    ['QA Developer'],
  ];

  it.each([
    ['C++', ['cluster-0']],
    ['c#', ['cluster-1']],
    ['R', ['cluster-2']],
    ['c++ developer', ['cluster-0']],
  ])('«%s» ищется как написано, чужих должностей нет', (title, expected) => {
    const { page } = open(SPECIAL);
    expect(ids(page({ limit: 10, title }))).toEqual(expected);
  });

  const ACCENTS: Titles = [
    ['Développeur Java'],
    ['Developpeur Web'],
    ['Приёмщик заказов'],
    ['Analista de São Paulo'],
  ];

  it.each([
    ['developpeur', ['cluster-1', 'cluster-0']],
    ['développeur', ['cluster-1', 'cluster-0']],
    ['приемщик', ['cluster-2']],
    ['sao', ['cluster-3']],
  ])('«%s»: знаки над буквами и «ё» не мешают', (title, expected) => {
    expect(ids(open(ACCENTS).page({ limit: 10, title }))).toEqual(expected);
    const scanned = open(ACCENTS);
    scanned.frequent(title);
    expect(ids(scanned.page({ limit: 10, title }))).toEqual(expected);
  });

  const CENTRAL: Titles = [
    ['Specjalista ds. sprzedaży'],
    ['Příprava výroby'],
    ['Satış Danışmanı'],
    ['Ǵreen Keeper'],
  ];

  it.each([
    ['sprzedaży', 'cluster-0'],
    ['sprzedazy', 'cluster-0'],
    ['příprava', 'cluster-1'],
    ['priprava', 'cluster-1'],
    ['satış', 'cluster-2'],
    ['satis', 'cluster-2'],
    ['ǵreen', 'cluster-3'],
  ])('«%s»: название находится и по ключам, и просмотром', (title, expected) => {
    expect(ids(open(CENTRAL).page({ limit: 10, title }))).toEqual([expected]);
    const scanned = open(CENTRAL);
    scanned.frequent(title);
    expect(ids(scanned.page({ limit: 10, title }))).toEqual([expected]);
  });

  it('вместе с компанией отбирает оба поля и не падает', () => {
    const { page } = open();
    const both = page({ limit: 5, company: 'Acme 0', title: 'comptable' });
    expect(ids(both)).toEqual(['cluster-0']);
    const other = page({ limit: 5, company: 'Acme 0', title: 'manager', places: ['paris'] });
    expect(ids(other)).toEqual([]);
    expect(other?.nextCursor).toBeUndefined();
  });

  it('счётчик поиска не подменяет число всего каталога', () => {
    const { page } = open();
    expect(page({ limit: 5, title: 'comptable' })?.total).toBe(1);
    expect(page({ limit: 5 })?.total).toBe(TITLES.length);
  });

  it('скрытую карточку без текста не находит', () => {
    vi.stubEnv('OPENQAREER_HIDE_NO_TEXT', 'on');
    const { databasePath, page } = open();
    const db = new DatabaseSync(databasePath);
    db.exec("INSERT INTO catalog_text_hidden VALUES ('cluster-0')");
    db.close();
    expect(ids(page({ limit: 5, title: 'comptable' }))).toEqual([]);
  });

  it('выдачу поиска не перемешивает по работодателям: сколько посчитано, столько показано', () => {
    const load = vi.fn((_query: CatalogEntriesQuery) => ({ items: [], total: 0 }));
    loadMixedCatalogPage(load, { limit: 50, title: 'manager' });
    expect(load.mock.calls).toEqual([[{ limit: 50, title: 'manager' }]]);
  });
});

describe('список языка с поиском по названию', () => {
  const places = ['paris', 'lyon', 'lille'];
  const request = { code: 'fr', places, perPlace: 5 } as const;

  it('читает все города одним запросом и помнит его по словам названия', () => {
    const reader = vi.fn((_query: CatalogEntriesQuery) => ({
      items: [],
      total: 0,
      nextCursor: { publishedMs: 7, key: 'k' },
    }));
    const owner = {};
    const first = languageList(owner, reader, { ...request, title: 'Développeur  Java' });
    languageList(owner, reader, { ...request, title: 'developpeur java' });
    expect(reader.mock.calls).toEqual([
      [expect.objectContaining({ places, title: 'Développeur  Java' })],
    ]);
    expect(reader.mock.calls[0]![0].place).toBeUndefined();
    languageList(owner, reader, { ...request, title: 'java', from: first?.next });
    expect(reader.mock.calls[1]![0].after).toEqual({ publishedMs: 7, key: 'k' });
  });

  it('порядок карточек не зависит от скорости чтения, страницы идут без повторов и пропусков', () => {
    // По десять вакансий подряд у одного работодателя: перемешивание меняет порядок.
    const titles: Titles = Array.from(
      { length: 90 },
      (_, index) => ['Product Manager', 'Paris', `Acme ${Math.floor(index / 10)}`] as const,
    );
    const { page, frequent } = open(titles);
    frequent('manager');
    let step = 0;
    let clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += step));
    const lists = (rowsPerRead: number): string[][] => {
      step = TITLE_REQUEST_MS / rowsPerRead;
      const owner = {};
      const read: string[][] = [];
      let from: PlaceCursors | undefined;
      do {
        const list = languageList(owner, page, {
          ...request,
          title: 'manager',
          ...(from ? { from } : {}),
        })!;
        read.push([...list.keys]);
        from = list.next;
      } while (from && read.length < 30);
      return read;
    };
    const fast = lists(70);
    const slow = lists(40);
    expect(slow[0]).toEqual(fast[0]);
    for (const read of [fast, slow]) {
      expect(read.every((keys) => keys.length <= CATALOG_PAGE_SIZE)).toBe(true);
      expect(read.flat()).toHaveLength(titles.length);
      expect(new Set(read.flat()).size).toBe(titles.length);
    }
  });

  it('компанию, формат и зарплату передаёт базе вместе с названием', () => {
    const reader = vi.fn((_query: CatalogEntriesQuery) => ({ items: [], total: 0 }));
    const owner = {};
    const filters = { company: 'Acme', format: 'remote', salaryFrom: 100_000 } as const;
    languageList(owner, reader, { ...request, title: 'java', ...filters });
    expect(reader.mock.calls[0]![0]).toMatchObject(filters);
    languageList(owner, reader, { ...request, title: 'java' });
    expect(reader).toHaveBeenCalledTimes(2);
  });
});

describe('последнее слово названия — начало слова (B918)', () => {
  const PARTIAL: Titles = [
    ['Водитель-курьер'],
    ['Главный бухгалтер'],
    ['Архитектор'],
    ['Comptable (H/F)'],
    ['Software Engineer'],
    ['Senior Developer'],
    ['Golang Developer'],
    ['Développeur Web'],
    ['C++ Developer'],
    ['Back-End разработчик'],
  ];
  const CASES: readonly (readonly [string, readonly number[]])[] = [
    ['водител', [0]],
    ['бухгал', [1]],
    ['главный бухгал', [1]],
    ['comptab', [3]],
    ['engin', [4]],
    ['develop', [8, 7, 6, 5]],
    ['senior develo', [5]],
    ['gola', [6]],
    ['developpe', [7]],
    ['back', [9]],
    ['тектор', []],
    ['вод', []],
    ['бухгал главный', []],
    ['c++', [8]],
  ];
  const found = (page: Page, title: string) => ids(page({ limit: 10, title }));
  const expected = (indexes: readonly number[]) => indexes.map((index) => `cluster-${index}`);

  it.each(CASES)('по ключам: «%s»', (title, indexes) => {
    expect(found(open(PARTIAL).page, title)).toEqual(expected(indexes));
  });

  it.each(CASES)('просмотром свежих то же самое: «%s»', (title, indexes) => {
    const { page, frequent } = open(PARTIAL);
    // Карточек с более длинным словом на этом начале много: ключи не годятся, идёт просмотр.
    frequent(`${title.split(' ').at(-1)!}zz`);
    frequent('dev');
    expect(found(page, title)).toEqual(expected(indexes));
  });

  it('«Показать ещё» идёт по тому же условию', () => {
    const { page } = open();
    expect(walk(page, { limit: 3, title: 'product manag' }).seen).toEqual(MANAGERS);
  });

  it('частое начало слова: просмотр свежих и продолжение', () => {
    const { page, frequent } = open();
    frequent('manager');
    expect(walk(page, { limit: 50, title: 'manag', scanCap: 4 }).seen).toEqual(MANAGERS);
  });

  it('порядок слов различает запросы в кеше языковых списков', () => {
    expect(titleSearchKey('web developer')).not.toBe(titleSearchKey('developer web'));
    expect(titleSearchKey('Developer  web')).toBe(titleSearchKey('developer web'));
  });
});

describe('последнее слово сначала целое (B918)', () => {
  const many = (title: string, count: number): Titles =>
    Array.from({ length: count }, () => [title] as const);
  /** `java` — целое слово у `exact` вакансий, и ещё одна про JavaScript. */
  const java = (exact: number): Titles => [
    ['JavaScript Developer'],
    ...many('Java Developer', exact),
  ];
  const all = (page: Page, title: string) => walk(page, { limit: 50, title }).seen;

  it('порог — 20 карточек', () => {
    expect(TITLE_WHOLE_WORD_CARDS).toBe(20);
  });

  it.each([
    ['по ключам', false],
    ['просмотром свежих', true],
  ])('«java» не находит JavaScript (%s)', (_name, scan) => {
    const { page, frequent } = open(java(TITLE_WHOLE_WORD_CARDS));
    if (scan) frequent('java');
    const seen = all(page, 'java');
    expect(seen).toHaveLength(TITLE_WHOLE_WORD_CARDS);
    expect(seen).not.toContain('cluster-0');
  });

  it('с обеих сторон порога: 19 целых — начало слова, 20 — только целое', () => {
    expect(all(open(java(TITLE_WHOLE_WORD_CARDS - 1)).page, 'java')).toContain('cluster-0');
    expect(all(open(java(TITLE_WHOLE_WORD_CARDS)).page, 'java')).not.toContain('cluster-0');
  });

  it.each([
    ['водител', 'Водитель такси'],
    ['бухгал', 'Главный бухгалтер'],
    ['manag', 'Product Manager'],
  ])('«%s»: целых нет, находится начало слова', (title, stored) => {
    expect(all(open([[stored]]).page, title)).toEqual(['cluster-0']);
  });

  it('город не меняет решение: целых хватает во всём каталоге', () => {
    const titles: Titles = [
      ['JavaScript Developer', 'Lyon'],
      ...many('Java Developer', TITLE_WHOLE_WORD_CARDS),
    ];
    expect(ids(open(titles).page({ limit: 10, title: 'java', place: 'lyon' }))).toEqual([]);
  });

  it('вторая страница не меняет режим, даже если целых стало больше порога', () => {
    const titles: Titles = [...many('Javanese Teacher', 5), ...many('Java Developer', 19)];
    const { databasePath, page } = open(titles);
    const first = page({ limit: 5, title: 'java' })!;
    expect(first.nextCursor?.lastWord).toBe('start');
    const db = new DatabaseSync(databasePath);
    db.exec(
      "INSERT INTO vacancy_cluster_keys (kind, key, cluster_id) VALUES ('title_token', 'java', 'x')",
    );
    db.close();
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3_600_000);
    const rest = walk(page, { limit: 5, title: 'java', after: first.nextCursor! });
    expect([...ids(first), ...rest.seen]).toHaveLength(24);
  });

  it('режим доезжает в адресе «Показать ещё» на обоих списках, чужое значение отброшено', () => {
    const cursor = { publishedMs: 5, key: 'k', lastWord: 'start' as const };
    expect(decodeCatalogCursor(encodeCatalogCursor(cursor))).toEqual(cursor);
    expect(decodeFrom(encodeFrom({ '*': cursor }))).toEqual({ '*': cursor });
    const junk = encodeCatalogCursor({ ...cursor, lastWord: 'all' as never });
    expect(decodeCatalogCursor(junk)).toEqual({ publishedMs: 5, key: 'k' });
  });

  it('хранилище в памяти решает так же', () => {
    const found = (titles: Titles) => {
      const store = new MemoryVacancyPoolStore();
      store.saveClusters(titles.map((title, index) => cluster(index, title)));
      const engine = new MultiSourceVacancyEngine({ sources: [], pool: store });
      return ids(engine.getPublicCatalogEntriesPage({ limit: 50, title: 'java' }));
    };
    expect(found(java(TITLE_WHOLE_WORD_CARDS - 1))).toContain('cluster-0');
    expect(found(java(TITLE_WHOLE_WORD_CARDS))).not.toContain('cluster-0');
  });
});
