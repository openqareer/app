/**
 * Поиск списка каталога по названию вакансии (`?title=`): один проход на запрос.
 * Слова ищутся целиком. Последнее от `TITLE_PREFIX_LETTERS` букв становится началом слова, только
 * когда целым его называют меньше `TITLE_WHOLE_WORD_CARDS` карточек: «java» не находит JavaScript.
 * Редкое слово (карточек не больше `TITLE_KEY_CAP`) читается по ключам `title_token`. Частое —
 * свежие вакансии по дате сразу по всем городам запроса, не больше `TITLE_SCAN_ROWS` строк.
 * Чтение синхронное и держит весь сайт, поэтому срок у запроса один — `TITLE_REQUEST_MS` на все
 * шаги: не успели ключи — дальше просмотр, а он продолжается по «Показать ещё».
 */
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { readCompanyCatalogRows, type Expired } from './catalogCompanySearch';
import { publicCatalogEntrySql } from './catalogTextHidden';
import {
  alsoInCities,
  CITY_ENTRIES_FROM,
  CITY_ENTRIES_ORDER,
  cityEntriesWhere,
  inCitiesSql,
  mergeNewest,
} from './cityEntries/cityEntriesRead';
import type { CatalogCursor, CatalogEntriesQuery, LastWord } from './vacancyCatalogProjection';
import { titleSearchTokens } from './vacancyDeduplicator';

export const TITLE_KEY_CAP = 1_500;
export const TITLE_SCAN_ROWS = 40_000;
export const TITLE_REQUEST_MS = 300;
/** Столько из срока остаётся просмотру свежих, сколько бы ни заняли ключи. */
const TITLE_SCAN_MIN_MS = 100;
/** Столько букв в последнем слове делают его началом слова: его не успели дописать. */
export const TITLE_PREFIX_LETTERS = 4;
/** Столько карточек со словом целиком делают его известным: продолжения не нужны. */
export const TITLE_WHOLE_WORD_CARDS = 20;

/** Буквы, которые не раскладываются на основу и знак. */
const PLAIN: Readonly<Record<string, string>> = { ё: 'е', ı: 'i', ł: 'l', ø: 'o', đ: 'd' };

/** Сравнение не различает регистр, знаки над латинскими буквами и «ё»; «й» остаётся. */
const fold = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/([a-z])[\u0300-\u036f]+/g, '$1')
    .normalize('NFC')
    .replace(/[ёıłøđ]/g, (letter) => PLAIN[letter]!)
    .replace(/front[- ]end/g, 'frontend')
    .replace(/back[- ]end/g, 'backend')
    .replace(/\bgolang\b/g, 'go');

/** «c++», «c#», «r» и «node.js» не превращаются в другие слова. */
function splitWords(text: string): string[] {
  return text
    .split(/[^\p{L}\p{M}\p{N}+#.]+/u)
    .map((word) => word.replace(/\.+$/, ''))
    .map((word) => (/^\p{L}[+#]+$/u.test(word) ? word : word.replace(/[+#]+$/, '')))
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
}

export const searchWords = (text: string): string[] => splitWords(fold(text));

/** Слова со знаками, как набраны: под таким написанием они и лежат в ключах. */
const typedWords = (text: string): string[] => splitWords(text.toLowerCase().normalize('NFC'));

/** Что ищем: слова целиком и, если последнее достаточно длинное, начало слова. */
export interface TitleQuery {
  readonly whole: readonly string[];
  readonly prefix?: string;
}

/** Последнее слово, если оно достаточно длинное, чтобы сойти за начало слова. */
export function unfinishedWord(title: string): string | undefined {
  const last = searchWords(title).at(-1) ?? '';
  return (last.match(/\p{L}/gu)?.length ?? 0) >= TITLE_PREFIX_LETTERS ? last : undefined;
}

/** Решение о последнем слове по числу карточек, где оно есть целиком. */
export const lastWordFor = (wholeCards: number): LastWord =>
  wholeCards >= TITLE_WHOLE_WORD_CARDS ? 'whole' : 'start';

export function titleQuery(title: string, lastWord?: LastWord): TitleQuery {
  const words = searchWords(title);
  return lastWord === 'start'
    ? { whole: words.slice(0, -1), prefix: words.at(-1)! }
    : { whole: words };
}

/** Один и тот же поиск: порядок слов не важен, кроме того, которое может быть не дописано. */
export function titleSearchKey(title: string): string {
  const last = unfinishedWord(title);
  const words = searchWords(title);
  const rest = last ? words.slice(0, -1) : words;
  return [...[...new Set(rest)].sort(), ...(last ? [`${last}*`] : [])].join(' ');
}

/** `golang` в названии уже стал `go`, поэтому «gola» сверяется и с полным словом. */
const startsAs = (word: string, prefix: string): boolean =>
  word.startsWith(prefix) || (word === 'go' && 'golang'.startsWith(prefix));

/** Все слова запроса есть в названии; запрос без единого слова не подходит ни к чему. */
export function titleMatches(title: string, { whole, prefix }: TitleQuery): boolean {
  if (whole.length === 0 && !prefix) return false;
  const own = new Set(searchWords(title));
  return (
    whole.every((word) => own.has(word)) &&
    (!prefix || [...own].some((word) => startsAs(word, prefix)))
  );
}

/** Буквы со знаками из ключей каталога (замер прода 23.12), частые первыми. */
const MARKED: Readonly<Record<string, string>> = {
  a: 'äåáãâāąăà',
  c: 'çčć',
  d: 'đ',
  e: 'éèêęėëěē',
  g: 'ğ',
  i: 'íıīîïįì',
  k: 'ķ',
  l: 'łļľ',
  n: 'ñńňņ',
  o: 'öøóôőõòōơ',
  r: 'ř',
  s: 'šśşș',
  t: 'țť',
  u: 'üúűůųûūưù',
  y: 'ý',
  z: 'žżź',
  е: 'ё',
};
const MAX_SPELLED = 20;
/** Потолки на запрос: название в 120 знаков не заставляет перебрать тысячи написаний. */
const MAX_SPELLINGS = 400;
const MAX_KEY_WORDS = 4;

interface Spelling {
  readonly text: string;
  /** С какой буквы можно добавить следующий знак. */
  readonly from: number;
}

const marked = ({ text, from }: Spelling): Spelling[] =>
  [...text].flatMap((letter, at) =>
    at < from
      ? []
      : [...(MARKED[letter] ?? '')].map((other) => ({
          text: text.slice(0, at) + other + text.slice(at + 1),
          from: at + 1,
        })),
  );

/** Написания слова в ключах: ключи знаки над буквами хранят, поэтому пробуем до двух знаков. */
function spellings(word: string): string[] {
  if (word.length > MAX_SPELLED) return [word];
  const one = marked({ text: word, from: 0 });
  const two = one.flatMap(marked);
  const all = [word, `${word}.`, ...one.map((s) => s.text), ...two.map((s) => s.text)];
  return all.slice(0, MAX_SPELLINGS);
}

interface Word {
  readonly at: number;
  readonly keys: readonly string[];
  readonly rows: number;
}

const WORD_TTL_MS = 10 * 60_000;
const ROWS_TTL_MS = 60_000;
const MAX_WORDS = 2_000;
const MAX_ROW_LISTS = 20;
const words = new WeakMap<DatabaseSync, Map<string, Word>>();
const rowLists = new WeakMap<DatabaseSync, Map<string, { at: number; rows: TitleRow[] }>>();

function remember<Value extends { readonly at: number }>(
  memory: WeakMap<DatabaseSync, Map<string, Value>>,
  database: DatabaseSync,
  id: string,
  limits: { ttl: number; max: number },
  read: () => Value | null,
): Value | null {
  const known = memory.get(database) ?? new Map<string, Value>();
  memory.set(database, known);
  const found = known.get(id);
  if (found && Date.now() - found.at < limits.ttl) return found;
  const value = read();
  if (!value) return null;
  if (known.size >= limits.max) known.delete(known.keys().next().value!);
  known.set(id, value);
  return value;
}

/** Целые ключи, которые начинаются так же, но хранятся под другим словом. */
const RENAMED_KEYS: readonly (readonly [string, string])[] = [
  ['developer', 'dev'],
  ['engineer', 'dev'],
  ['golang', 'go'],
];

interface Lookup {
  readonly word: string;
  /** Как набрано: этих букв может не быть среди известных знаков. */
  readonly typed: readonly string[];
  readonly prefix: boolean;
}

/** Ключи одного написания: целое слово или все, что с него начинаются. */
function keysOf(database: DatabaseSync, from: string, prefix: boolean) {
  const statement = database.prepare(
    `SELECT key, count(*) AS n FROM (SELECT key FROM vacancy_cluster_keys
      WHERE kind = 'title_token' AND ${prefix ? 'key >= ? AND key < ?' : 'key = ?'} LIMIT ?)
      GROUP BY key`,
  );
  const range = prefix ? [from, `${from}\u{10FFFF}`] : [from];
  return statement.all(...range, TITLE_KEY_CAP + 1) as unknown as { key: string; n: number }[];
}

/** Что спросить у ключей: написания слова, для начала слова — ещё и переименованные целые. */
function keyReads({ word, typed, prefix }: Lookup): readonly (readonly [string, boolean])[] {
  // Набранное проверяется первым.
  const written = [...typed, ...spellings(word)];
  if (!prefix) {
    return [...new Set(written.flatMap((s) => titleSearchTokens(s)))].map((key) => [key, false]);
  }
  const renamed = RENAMED_KEYS.filter(([full]) => full.startsWith(word)).map(([, key]) => key);
  return [
    ...[...new Set(renamed)].map((key) => [key, false] as const),
    ...[...new Set(written)].map((start) => [start, true] as const),
  ];
}

/** Сколько карточек у слова и под какими ключами; `null` — не досчитано в срок. */
function wordKeys(database: DatabaseSync, lookup: Lookup, expired: Expired): Word | null {
  const limits = { ttl: WORD_TTL_MS, max: MAX_WORDS };
  const id = [lookup.prefix ? '*' : '=', lookup.word, ...lookup.typed].join(' ');
  return remember(words, database, id, limits, () => {
    const keys = new Set<string>();
    let rows = 0;
    for (const [from, prefix] of keyReads(lookup)) {
      if (expired()) return null;
      for (const { key, n } of keysOf(database, from, prefix)) {
        if (keys.has(key)) continue;
        keys.add(key);
        rows += n;
      }
      if (rows > TITLE_KEY_CAP) break;
    }
    return { at: Date.now(), keys: [...keys], rows };
  });
}

export interface TitleRow {
  readonly entryKey: string;
  readonly publishedMs: number;
  readonly company: string;
  readonly title: string;
  readonly workFormat: string | null;
  readonly salaryMonthRub: number | null;
  readonly placeSlug?: string | null;
  readonly roleSlug?: string | null;
}

const COLUMNS = `catalog_entries.entry_key AS entryKey, catalog_entries.published_ms AS publishedMs,
  catalog_entries.company AS company, catalog_entries.title AS title,
  catalog_entries.place_slug AS placeSlug, catalog_entries.role_slug AS roleSlug,
  f.work_format AS workFormat, f.salary_month_rub AS salaryMonthRub`;
const FACETS = 'LEFT JOIN catalog_entry_facets f ON f.cluster_id = catalog_entries.cluster_id';

const newer = (a: TitleRow, b: TitleRow): boolean =>
  a.publishedMs > b.publishedMs || (a.publishedMs === b.publishedMs && a.entryKey < b.entryKey);

function readByKeys(
  database: DatabaseSync,
  keys: readonly string[],
  expired: Expired,
): TitleRow[] | null {
  const found = database
    .prepare(
      // CROSS JOIN держит порядок чтения от редкого слова, как у поиска по компании.
      `SELECT ${COLUMNS} FROM vacancy_cluster_keys k
         CROSS JOIN catalog_entries ON catalog_entries.cluster_id = k.cluster_id ${FACETS}
        WHERE k.kind = 'title_token' AND k.key IN (${keys.map(() => '?').join(',')})
          AND ${publicCatalogEntrySql()}`,
    )
    .iterate(...keys) as unknown as IterableIterator<TitleRow>;
  const unique = new Map<string, TitleRow>();
  for (const row of found) {
    if (expired()) return null;
    unique.set(row.entryKey, row);
  }
  return [...unique.values()].sort((a, b) => (newer(a, b) ? -1 : 1));
}

const inScope = (
  row: TitleRow,
  { place, places, role, after }: CatalogEntriesQuery,
  alsoIn: (entryKey: string) => boolean,
): boolean =>
  (((!place || row.placeSlug === place) && (!places || places.includes(row.placeSlug ?? ''))) ||
    alsoIn(row.entryKey)) &&
  (!role || row.roleSlug === role) &&
  (!after ||
    row.publishedMs < after.publishedMs ||
    (row.publishedMs === after.publishedMs && row.entryKey > after.key));

/** Набранные написания слова: под ними оно может лежать в ключах. */
const typedAs = (title: string, word: string): string[] =>
  typedWords(title).filter((as) => searchWords(as)[0] === word);

/**
 * Целое слово или начало — один раз на запрос, по всему каталогу без учёта города. Не успели
 * посчитать — `undefined`: эта страница ищет слово целиком, следующая решает заново.
 */
function lastWordOf(database: DatabaseSync, title: string, expired: Expired): LastWord | undefined {
  const word = unfinishedWord(title);
  if (!word) return undefined;
  const lookup = { word, typed: typedAs(title, word), prefix: false };
  const counted = wordKeys(database, lookup, expired);
  return counted ? lastWordFor(counted.rows) : undefined;
}

/** Карточки самого редкого слова; `null` — слова частые, без ключей («R») или не успели. */
function rareRows(
  database: DatabaseSync,
  title: string,
  { whole, prefix }: TitleQuery,
  expired: Expired,
): TitleRow[] | null {
  const asked = whole.map((word) => ({ word, prefix: false }));
  const [rarest] = [...asked, ...(prefix ? [{ word: prefix, prefix: true }] : [])]
    .filter(({ word }) => titleSearchTokens(word).length > 0)
    .slice(0, MAX_KEY_WORDS)
    .map((word) => wordKeys(database, { ...word, typed: typedAs(title, word.word) }, expired))
    .filter((counted) => counted !== null)
    .sort((a, b) => a.rows - b.rows);
  if (!rarest || rarest.rows > TITLE_KEY_CAP) return null;
  if (rarest.keys.length === 0) return [];
  const limits = { ttl: ROWS_TTL_MS, max: MAX_ROW_LISTS };
  const list = remember(rowLists, database, rarest.keys.join(' '), limits, () => {
    const rows = readByKeys(database, rarest.keys, expired);
    return rows ? { at: Date.now(), rows } : null;
  });
  return list?.rows ?? null;
}

/** Условия одного источника просмотра: место, роль и «дальше курсора». */
function scanSource(query: CatalogEntriesQuery, place: string | undefined) {
  const where = [publicCatalogEntrySql()];
  const params: SQLInputValue[] = [];
  if (place) {
    where.push('place_slug = ?');
    params.push(place);
  }
  if (query.role) {
    where.push('role_slug = ?');
    params.push(query.role);
  }
  if (query.after) {
    where.push('published_ms <= ? AND (published_ms < ? OR entry_key > ?)');
    params.push(query.after.publishedMs, query.after.publishedMs, query.after.key);
  }
  const index = !place ? 'order' : query.role ? 'role' : 'place';
  return { index: `catalog_entries_${index}`, where: where.join(' AND '), params };
}

/** Свежие вакансии всех городов запроса одним списком по дате: у каждого города свой индекс. */
function* newestFirst(database: DatabaseSync, query: CatalogEntriesQuery): Generator<TitleRow> {
  const places = query.places ?? [query.place];
  const sources: IterableIterator<TitleRow>[] = [];
  // Открытые курсоры закрываются и тогда, когда очередной город не открылся.
  try {
    for (const place of places) {
      const also = cityEntriesWhere(database, query, place);
      if (also) {
        const statement = database.prepare(
          `SELECT ${COLUMNS} FROM ${CITY_ENTRIES_FROM} ${FACETS}
            WHERE ${also.where.join(' AND ')} ORDER BY ${CITY_ENTRIES_ORDER}`,
        );
        sources.push(statement.iterate(...also.params) as unknown as IterableIterator<TitleRow>);
      }
      const { index, where, params } = scanSource(query, place);
      const statement = database.prepare(
        `SELECT ${COLUMNS} FROM catalog_entries INDEXED BY ${index} ${FACETS}
          WHERE ${where} ORDER BY published_ms DESC, entry_key ASC`,
      );
      sources.push(statement.iterate(...params) as unknown as IterableIterator<TitleRow>);
    }
    yield* mergeNewest(sources, newer);
  } finally {
    sources.forEach((source) => source.return?.());
  }
}

/** По компании — карточки по ключам названия работодателя; `null` — по ним не ищется. */
function companyRows(
  database: DatabaseSync,
  query: CatalogEntriesQuery,
  expired: Expired,
): TitleRow[] | null {
  const company = query.company?.trim().toLowerCase();
  if (!company) return null;
  const places = query.places ?? (query.place ? [query.place] : []);
  const { where, params } = scanSource(query, undefined);
  const inPlaces = places.length > 0 ? inCitiesSql(database, places) : { where: [], params: [] };
  const conditions = [where, ...inPlaces.where];
  const values = [...params, ...inPlaces.params];
  return readCompanyCatalogRows(database, company, conditions, values, expired);
}

export interface TitleRows {
  readonly rows: readonly TitleRow[];
  readonly next?: CatalogCursor;
}

/** Режим «начало слова», если в запросе вообще есть что дописывать. */
const undecidedStart = (title: string): LastWord | undefined =>
  unfinishedWord(title) === undefined ? undefined : 'start';

interface Collecting {
  readonly title: string;
  readonly lastWord: LastWord | undefined;
  readonly accepts: (row: TitleRow) => boolean;
  readonly limit: number;
  readonly stopScan: (examined: number) => boolean;
}

/**
 * Карточки по порядку, пока не набралась страница. Без решения о слове не проходим карточку,
 * которую оно может добавить; пока на странице пусто, решение принимается здесь — «начало слова».
 */
function collectTitleRows(source: Iterable<TitleRow>, asked: Collecting) {
  let { lastWord } = asked;
  let wanted = titleQuery(asked.title, lastWord);
  const start = undecidedStart(asked.title);
  const maybe = !lastWord && start ? titleQuery(asked.title, start) : undefined;
  const matched: TitleRow[] = [];
  let examined = 0;
  let last: TitleRow | undefined;
  let cut = false;
  for (const row of source) {
    cut = examined > 0 && asked.stopScan(examined);
    if (cut) break;
    if (maybe && !lastWord && !titleMatches(row.title, wanted) && titleMatches(row.title, maybe)) {
      cut = matched.length > 0;
      if (cut) break;
      lastWord = start;
      wanted = maybe;
    }
    examined += 1;
    last = row;
    if (titleMatches(row.title, wanted) && asked.accepts(row)) matched.push(row);
    if (matched.length > asked.limit) break;
  }
  return { matched, last, cut, lastWord };
}

/** Откуда читать дальше: после последней карточки, с режимом слова, если он решён. */
const cursorFrom = (row: TitleRow, lastWord: LastWord | undefined): CatalogCursor => ({
  publishedMs: row.publishedMs,
  key: row.entryKey,
  ...(lastWord ? { lastWord } : {}),
});

/**
 * B928: компания без должности в нескольких городах: ключи названия и срок поиска по названию.
 * `query.scanCap` — потолок просмотра свежих, когда по ключам не нашлось.
 */
export function readCompanyRows(
  database: DatabaseSync,
  query: CatalogEntriesQuery,
  limit: number,
  accepts: (row: TitleRow) => boolean,
): TitleRows {
  const deadline = performance.now() + TITLE_REQUEST_MS;
  const expired = () => performance.now() >= deadline - TITLE_SCAN_MIN_MS;
  const indexed = companyRows(database, query, expired);
  // Пусто по ключам — ещё смотрим свежие: у части карточек ключи прежнего названия.
  const keyed = indexed?.length ? indexed : undefined;
  const ceiling = query.scanCap ?? TITLE_SCAN_ROWS;
  const scanUntil = Math.max(deadline, performance.now() + TITLE_SCAN_MIN_MS);
  const matched: TitleRow[] = [];
  let last: TitleRow | undefined;
  let examined = 0;
  let cut = false;
  for (const row of keyed ?? newestFirst(database, query)) {
    cut = !keyed && examined > 0 && (examined >= ceiling || performance.now() >= scanUntil);
    if (cut) break;
    examined += 1;
    last = row;
    if (accepts(row)) matched.push(row);
    if (matched.length > limit) break;
  }
  const rows = matched.slice(0, limit);
  // Компанию искали по ключам и не нашли: пустой список без «Показать ещё».
  const notFound = indexed !== null && rows.length === 0;
  const from = matched.length > limit ? rows.at(-1) : cut && !notFound ? last : undefined;
  return { rows, ...(from ? { next: cursorFrom(from, undefined) } : {}) };
}

/** До `limit` карточек с этим названием, новые первыми; `accepts` — остальные фильтры. */
export function readTitleRows(
  database: DatabaseSync,
  query: CatalogEntriesQuery,
  limit: number,
  accepts: (row: TitleRow) => boolean,
): TitleRows {
  if (searchWords(query.title ?? '').length === 0) return { rows: [] };
  const deadline = performance.now() + TITLE_REQUEST_MS;
  const expired = () => performance.now() >= deadline - TITLE_SCAN_MIN_MS;
  // Следующая страница берёт режим из курсора и не меняет его.
  const lastWord = query.after?.lastWord ?? lastWordOf(database, query.title!, expired);
  const wanted = titleQuery(query.title!, lastWord);
  const indexed = companyRows(database, query, expired);
  const byWords = query.company ? null : rareRows(database, query.title!, wanted, expired);
  const alsoIn = alsoInCities(database, query.places ?? (query.place ? [query.place] : []));
  const keyed = indexed?.length ? indexed : byWords?.filter((row) => inScope(row, query, alsoIn));
  const source = keyed ?? newestFirst(database, query);
  const ceiling = query.scanCap ?? TITLE_SCAN_ROWS;
  const scanUntil = keyed ? 0 : Math.max(deadline, performance.now() + TITLE_SCAN_MIN_MS);
  const read = collectTitleRows(source, {
    title: query.title!,
    lastWord,
    accepts,
    limit,
    stopScan: (examined) => !keyed && (examined >= ceiling || performance.now() >= scanUntil),
  });
  const { matched, last, cut } = read;
  const rows = matched.slice(0, limit);
  // Компанию искали по ключам и не нашли: пустой список без «Показать ещё».
  const notFound = indexed !== null && rows.length === 0;
  const from = matched.length > limit ? rows.at(-1) : cut && !notFound ? last : undefined;
  // Не успели решить и на странице пусто — режим «начало слова» закрепляется: чтение идёт дальше.
  const mode = read.lastWord ?? (rows.length === 0 ? undecidedStart(query.title!) : undefined);
  const next = from ? cursorFrom(from, mode) : undefined;
  return { rows, ...(next ? { next } : {}) };
}
