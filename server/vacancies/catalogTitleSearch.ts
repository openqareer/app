/**
 * Поиск списка каталога по названию вакансии (`?title=`): один проход на запрос.
 * Редкое слово (карточек не больше `TITLE_KEY_CAP`) читается по ключам `title_token`. Частое —
 * свежие вакансии по дате сразу по всем городам запроса, не больше `TITLE_SCAN_ROWS` строк и
 * `TITLE_SCAN_MS`: чтение синхронное и держит весь сайт. Остальное — по «Показать ещё».
 */
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { readCompanyCatalogRows } from './catalogCompanySearch';
import { publicCatalogEntrySql } from './catalogTextHidden';
import type { CatalogCursor, CatalogEntriesQuery } from './vacancyCatalogProjection';
import { titleSearchTokens } from './vacancyDeduplicator';

export const TITLE_KEY_CAP = 1_500;
export const TITLE_SCAN_ROWS = 40_000;
export const TITLE_SCAN_MS = 250;

/** Сравнение не различает регистр, знаки над латинскими буквами и «ё»; «й» остаётся. */
const fold = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .normalize('NFD')
    .replace(/([a-z])[\u0300-\u036f]+/g, '$1')
    .normalize('NFC')
    .replace(/front[- ]end/g, 'frontend')
    .replace(/back[- ]end/g, 'backend')
    .replace(/\bgolang\b/g, 'go');

/** Слова названия как написаны: «c++», «c#», «r» и «node.js» не превращаются в другие. */
export function searchWords(text: string): string[] {
  return fold(text)
    .split(/[^\p{L}\p{N}+#.]+/u)
    .map((word) => word.replace(/\.+$/, ''))
    .map((word) => (/^\p{L}[+#]+$/u.test(word) ? word : word.replace(/[+#]+$/, '')))
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
}

/** Один и тот же поиск, в каком бы порядке и регистре его ни написали. */
export const titleSearchKey = (title: string): string =>
  [...new Set(searchWords(title))].sort().join(' ');

/** Все слова запроса есть в названии; запрос без единого слова не подходит ни к чему. */
export function titleMatches(title: string, words: readonly string[]): boolean {
  if (words.length === 0) return false;
  const own = new Set(searchWords(title));
  return words.every((word) => own.has(word));
}

const MARKED: Readonly<Record<string, string>> = {
  a: 'áàâãä',
  c: 'ç',
  e: 'éèêë',
  i: 'íîï',
  n: 'ñ',
  o: 'óôõö',
  u: 'úùûü',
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
  read: () => Value,
): Value {
  const known = memory.get(database) ?? new Map<string, Value>();
  memory.set(database, known);
  const found = known.get(id);
  if (found && Date.now() - found.at < limits.ttl) return found;
  const value = read();
  if (known.size >= limits.max) known.delete(known.keys().next().value!);
  known.set(id, value);
  return value;
}

/** Сколько карточек у слова и под какими ключами; считается раз в десять минут. */
function wordKeys(database: DatabaseSync, word: string): Word {
  const limits = { ttl: WORD_TTL_MS, max: MAX_WORDS };
  return remember(words, database, word, limits, () => {
    const count = database.prepare(
      `SELECT count(*) AS n FROM (SELECT 1 FROM vacancy_cluster_keys
        WHERE kind = 'title_token' AND key = ? LIMIT ?)`,
    );
    const keys: string[] = [];
    let rows = 0;
    for (const key of new Set(spellings(word).flatMap((s) => titleSearchTokens(s)))) {
      const { n } = count.get(key, TITLE_KEY_CAP + 1) as { n: number };
      if (n > 0) keys.push(key);
      rows += n;
      if (rows > TITLE_KEY_CAP) break;
    }
    return { at: Date.now(), keys, rows };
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

function readByKeys(database: DatabaseSync, keys: readonly string[]): TitleRow[] {
  const found = database
    .prepare(
      // CROSS JOIN держит порядок чтения от редкого слова, как у поиска по компании.
      `SELECT ${COLUMNS} FROM vacancy_cluster_keys k
         CROSS JOIN catalog_entries ON catalog_entries.cluster_id = k.cluster_id ${FACETS}
        WHERE k.kind = 'title_token' AND k.key IN (${keys.map(() => '?').join(',')})
          AND ${publicCatalogEntrySql()}`,
    )
    .all(...keys) as unknown as TitleRow[];
  const unique = [...new Map(found.map((row) => [row.entryKey, row])).values()];
  return unique.sort((a, b) => (newer(a, b) ? -1 : 1));
}

const inScope = (row: TitleRow, { place, places, role, after }: CatalogEntriesQuery): boolean =>
  (!place || row.placeSlug === place) &&
  (!places || places.includes(row.placeSlug ?? '')) &&
  (!role || row.roleSlug === role) &&
  (!after ||
    row.publishedMs < after.publishedMs ||
    (row.publishedMs === after.publishedMs && row.entryKey > after.key));

/** Карточки самого редкого слова; `null` — все слова частые или без ключей («R», «C#»). */
function rareRows(database: DatabaseSync, wanted: readonly string[]): TitleRow[] | null {
  const rarest = wanted
    .filter((word) => titleSearchTokens(word).length > 0)
    .slice(0, MAX_KEY_WORDS)
    .map((word) => wordKeys(database, word))
    .sort((a, b) => a.rows - b.rows)[0];
  if (!rarest || rarest.rows > TITLE_KEY_CAP) return null;
  if (rarest.keys.length === 0) return [];
  const limits = { ttl: ROWS_TTL_MS, max: MAX_ROW_LISTS };
  return remember(rowLists, database, rarest.keys.join(' '), limits, () => ({
    at: Date.now(),
    rows: readByKeys(database, rarest.keys),
  })).rows;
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
      const { index, where, params } = scanSource(query, place);
      const statement = database.prepare(
        `SELECT ${COLUMNS} FROM catalog_entries INDEXED BY ${index} ${FACETS}
          WHERE ${where} ORDER BY published_ms DESC, entry_key ASC`,
      );
      sources.push(statement.iterate(...params) as unknown as IterableIterator<TitleRow>);
    }
    const heads = sources.map((source) => source.next());
    for (;;) {
      let best = -1;
      heads.forEach((head, at) => {
        if (!head.done && (best < 0 || newer(head.value, heads[best]!.value as TitleRow)))
          best = at;
      });
      if (best < 0) return;
      yield heads[best]!.value as TitleRow;
      heads[best] = sources[best]!.next();
    }
  } finally {
    sources.forEach((source) => source.return?.());
  }
}

/** По компании — карточки по ключам названия работодателя; `null` — по ним не ищется. */
function companyRows(database: DatabaseSync, query: CatalogEntriesQuery): TitleRow[] | null {
  const company = query.company?.trim().toLowerCase();
  if (!company) return null;
  const places = query.places ?? (query.place ? [query.place] : []);
  const { where, params } = scanSource(query, undefined);
  const inPlaces = places.length > 0 ? [`place_slug IN (${places.map(() => '?').join(',')})`] : [];
  return readCompanyCatalogRows(database, company, [where, ...inPlaces], [...params, ...places]);
}

export interface TitleRows {
  readonly rows: readonly TitleRow[];
  readonly next?: CatalogCursor;
}

/** До `limit` карточек с этим названием, новые первыми; `accepts` — остальные фильтры. */
export function readTitleRows(
  database: DatabaseSync,
  query: CatalogEntriesQuery,
  limit: number,
  accepts: (row: TitleRow) => boolean,
): TitleRows {
  const wanted = searchWords(query.title ?? '');
  if (wanted.length === 0) return { rows: [] };
  const indexed = companyRows(database, query);
  const byWords = query.company ? null : rareRows(database, wanted);
  const keyed = indexed?.length ? indexed : byWords?.filter((row) => inScope(row, query));
  const source = keyed ?? newestFirst(database, query);
  const ceiling = query.scanCap ?? TITLE_SCAN_ROWS;
  const deadline = performance.now() + TITLE_SCAN_MS;
  const matched: TitleRow[] = [];
  let examined = 0;
  let last: TitleRow | undefined;
  let cut = false;
  for (const row of source) {
    cut = !keyed && examined > 0 && (examined >= ceiling || performance.now() >= deadline);
    if (cut) break;
    examined += 1;
    last = row;
    if (titleMatches(row.title, wanted) && accepts(row)) matched.push(row);
    if (matched.length > limit) break;
  }
  const rows = matched.slice(0, limit);
  // Компанию искали по ключам и не нашли: пустой список без «Показать ещё».
  const notFound = indexed !== null && rows.length === 0;
  const from = matched.length > limit ? rows.at(-1) : cut && !notFound ? last : undefined;
  return {
    rows,
    ...(from ? { next: { publishedMs: from.publishedMs, key: from.entryKey } } : {}),
  };
}
