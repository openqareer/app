import { htmlToFeedText } from '../../connectors/feedText';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import {
  asArray,
  fromIso,
  numeric,
  record,
  text,
  type JsonAdapterContext,
} from '../jsonVacancyRecord';
import { createFeedClient, type FeedClient } from './feedClient';
import {
  HEAD_MAX_PAGES,
  pacedClient,
  refusalHoldMs,
  type PacedClient,
} from './myCareersFutureLimits';
import { mcfPartsEnabled, MYCAREERSFUTURE_SOURCE_ID } from './myCareersFutureFlag';
import { feed, toVacancy, type FreehireFeed, type Row } from './feedKit';
import { sharedWalkStore, type FeedWalk, type WalkStore } from './walkStore';

export { mcfPartsEnabled, MYCAREERSFUTURE_SOURCE_ID };

const PAGE_SIZE = 100;
const MAX_PAGES = 1_500;
const PAGE_DELAY_MS = 1_000;
const LIST = 'https://api.mycareersfuture.gov.sg/v2/jobs';
const PART_SIZE = 2_000;
/**
 * За многочасовой обход снятые сдвигают страницы, и часть строк проскакивает (до 1 % за 3 часа).
 * Пропущенную защищают второй обход и карточка; проверка отсекает только обрубленный список.
 */
const TOTAL_TOLERANCE = 0.98;
/** Брошенный дольше обход начинается заново. */
const WALK_MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** Отказ дольше этого: давность места считается от конца ожидания, иначе место пропадёт. */
const LONG_HOLD_MS = 12 * 60 * 60 * 1000;
/** Между концом полного обхода и началом следующего. */
const WALK_REST_MS = 24 * 60 * 60 * 1000;

function salaryFor(row: Record<string, unknown>): Row['salary'] {
  const salary = record(row.salary);
  const type = text(record(salary.type).salaryType);
  const period: NonNullable<Row['salary']>['period'] =
    type === 'Monthly'
      ? 'month'
      : type === 'Annually' || type === 'Yearly'
        ? 'year'
        : type === 'Hourly'
          ? 'hour'
          : undefined;
  const from = numeric(salary.minimum);
  const to = numeric(salary.maximum);
  if (!period || (from === undefined && to === undefined)) return undefined;
  return { from, to, currency: 'SGD', period };
}

function rowOf(posting: Record<string, unknown>): Row | undefined {
  const uuid = text(posting.uuid);
  const title = text(posting.title);
  const company = text(record(posting.postedCompany).name);
  if (!uuid || !title || !company) return undefined;
  const address = record(posting.address);
  const location =
    address.isOverseas === true && text(address.overseasCountry)
      ? text(address.overseasCountry)
      : 'Singapore';
  return {
    externalId: uuid,
    title,
    url: `https://www.mycareersfuture.gov.sg/job/${encodeURIComponent(uuid)}`,
    company,
    location,
    remote: /remote/i.test(title),
    // B916: разметка чистится сразу: карточка берёт эту же строку, а не держит вторую рядом.
    description: htmlToFeedText(text(posting.description)),
    publishedAt: fromIso(text(record(posting.metadata).newPostingDate)),
    salary: salaryFor(posting),
  };
}

interface Page {
  readonly number: number;
  readonly rows: readonly Row[];
  /** Номера всех объявлений страницы, включая непригодные: с ними сверяется число площадки. */
  readonly listed: readonly string[];
  /** Страница короче полной — список кончился. */
  readonly last: boolean;
  /** Сколько вакансий площадка называет всего. */
  readonly total: number | undefined;
}

interface PagesOptions {
  readonly from?: number;
  /** Отказ нулевой страницы — отказ площадки, а не обрыв чтения. */
  readonly throwsOnFirst?: boolean;
  readonly onError?: (error: unknown) => void;
}

/** `false` в конце — список прочитан не до конца. */
async function* pages(
  client: PacedClient,
  delayMs: number,
  { from = 0, throwsOnFirst = true, onError }: PagesOptions = {},
): AsyncGenerator<Page, boolean> {
  for (let page = from; page < MAX_PAGES; page += 1) {
    if (page > from) await client.pause(delayMs);
    let payload: Record<string, unknown>;
    try {
      payload = record(await client.getJson(`${LIST}?limit=${PAGE_SIZE}&page=${page}`));
    } catch (error) {
      onError?.(error);
      if (page === 0 && throwsOnFirst) throw error;
      return false;
    }
    const postings = (asArray(payload.results) ?? []).map(record);
    const last = postings.length < PAGE_SIZE;
    const rows = postings.map(rowOf).filter((row): row is Row => row !== undefined);
    const listed = postings.map(({ uuid }) => text(uuid)).filter(Boolean);
    yield { number: page, rows, listed, last, total: numeric(payload.total) };
    if (last) return true;
  }
  return false;
}

export const myCareersFutureFeed: FreehireFeed = feed(
  {
    id: 'mycareersfuture',
    name: 'MyCareersFuture',
    company: '',
    market: 'Singapore',
    homeUrl: 'https://www.mycareersfuture.gov.sg/',
    pageDelayMs: PAGE_DELAY_MS,
  },
  async (client, delayMs) => {
    const rows: Row[] = [];
    const reading = pages(client, delayMs);
    for (;;) {
      const step = await reading.next();
      if (step.done) return { rows, partial: !step.value };
      rows.push(...step.value.rows);
    }
  },
);

export interface FeedPart {
  readonly vacancies: UnifiedVacancy[];
  /** Порция записана: место обхода можно сдвинуть. */
  readonly commit: () => void;
}

export interface FeedPartsEnd {
  /** Прочитаны все страницы и номеров не меньше названного: только такое чтение ставит пометки. */
  readonly complete: boolean;
  /** Начало обхода, в том числе начатого до перезапуска. */
  readonly startedMs: number;
  /** Номера вакансий, названных площадкой за обход. */
  readonly seen: ReadonlySet<string>;
}

export interface FeedPartsOptions {
  /** Клиент без собственных повторов: темп и повторы задаёт обход. */
  readonly client?: FeedClient;
  readonly partSize?: number;
  readonly store?: WalkStore;
  readonly now?: () => number;
}

function resumed(store: WalkStore, nowMs: number): FeedWalk {
  const saved = store.load();
  if (saved && nowMs - saved.savedMs < WALK_MAX_AGE_MS) return saved;
  return { startedMs: nowMs, nextPage: 0, listed: [], savedMs: nowMs };
}

/** Новые строки страницы; номера всей страницы добавляются в `listed`. */
function freshRows(page: Page, listed: Set<string>): Row[] {
  const rows = page.rows.filter((row) => !listed.has(row.externalId));
  const unique = [...new Map(rows.map((row) => [row.externalId, row])).values()];
  for (const uuid of page.listed) listed.add(uuid);
  return unique;
}

interface Walking {
  readonly context: JsonAdapterContext;
  readonly client: PacedClient;
  readonly store: WalkStore;
  readonly now: () => number;
  readonly partSize: number;
  readonly startedMs: number;
  readonly listed: Set<string>;
  nextPage: number;
  headPage: number | undefined;
  total: number | undefined;
  part: UnifiedVacancy[];
  /** Когда место последний раз сдвинулось: неудачная попытка его не молодит. */
  readMs: number;
}

function placeOf(walk: Walking): FeedWalk {
  const { startedMs, nextPage, headPage } = walk;
  const head = headPage === undefined ? {} : { headPage };
  return { startedMs, nextPage, listed: [...walk.listed], savedMs: walk.readMs, ...head };
}

function portion(walk: Walking): FeedPart {
  const place = placeOf(walk);
  const vacancies = walk.part;
  walk.part = [];
  return { vacancies, commit: () => walk.store.save(place) };
}

/** Остаток порции и место: сюда генератор возвращается только после записи порции. */
async function* flush(walk: Walking): AsyncGenerator<FeedPart, void> {
  if (walk.part.length > 0) yield portion(walk);
  walk.store.save(placeOf(walk));
}

/** Страницы с порциями; `onPage` говорит, что дальше читать незачем. */
async function* consume(
  walk: Walking,
  reading: AsyncGenerator<Page, boolean>,
  onPage: (page: Page) => boolean,
): AsyncGenerator<FeedPart, 'ended' | 'stopped' | 'failed'> {
  for (;;) {
    const step = await reading.next();
    if (step.done) return step.value ? 'ended' : 'failed';
    walk.total = step.value.total ?? walk.total;
    walk.readMs = walk.now();
    const stop = onPage(step.value);
    for (const row of freshRows(step.value, walk.listed)) {
      walk.part.push(toVacancy(myCareersFutureFeed, row, walk.context, MYCAREERSFUTURE_SOURCE_ID));
    }
    if (walk.part.length >= walk.partSize) yield portion(walk);
    if (stop) return 'stopped';
  }
}

function holdOnRefusal(walk: Walking): (error: unknown) => void {
  return (error) => {
    const hold = refusalHoldMs(error, walk.now());
    if (hold === undefined) return;
    walk.store.restUntil(walk.now() + hold);
    if (hold >= LONG_HOLD_MS) walk.readMs = walk.now() + hold;
  };
}

/**
 * Весь список, затем первые страницы до страницы без новых номеров: добавленное во время обхода
 * встаёт сверху, позади места чтения. `caught` — дочитали, `capped` — упёрлись в предел.
 */
async function* traverse(walk: Walking): AsyncGenerator<FeedPart, 'caught' | 'capped' | 'failed'> {
  const onError = holdOnRefusal(walk);
  if (walk.headPage === undefined) {
    const main = pages(walk.client, PAGE_DELAY_MS, { from: walk.nextPage, onError });
    const list = yield* consume(walk, main, (page) => {
      walk.nextPage = page.number + 1;
      return false;
    });
    if (list === 'failed') return 'failed';
    yield* flush(walk);
    walk.headPage = 0;
    walk.store.save(placeOf(walk));
  }
  // Дочитывание идёт с первой страницы и проходит прежнее место: за паузу список съезжает вниз.
  const reached = walk.headPage;
  const known = walk.listed.size;
  let caught = false;
  const head = pages(walk.client, PAGE_DELAY_MS, {
    throwsOnFirst: false,
    onError,
  });
  const read = yield* consume(walk, head, (page) => {
    walk.headPage = Math.max(reached, page.number + 1);
    const added = page.listed.some((uuid) => !walk.listed.has(uuid));
    const shifted = reached + Math.ceil((walk.listed.size - known) / PAGE_SIZE);
    caught = !added && page.number >= shifted;
    return caught || page.number + 1 >= HEAD_MAX_PAGES;
  });
  if (read === 'failed') return 'failed';
  return caught || read === 'ended' ? 'caught' : 'capped';
}

/** Без доверенного обхода закрытые не помечаются и висят: это должно быть видно в журнале. */
const UNTRUSTED_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

function noteStaleTrust(store: WalkStore, nowMs: number): void {
  const mark = store.trustMark();
  if (!mark) return store.noteTrust({ atMs: nowMs, walked: false });
  if (nowMs - mark.atMs <= UNTRUSTED_AFTER_MS) return;
  const since = new Date(mark.atMs).toISOString();
  console.warn(
    JSON.stringify({
      event: 'feed_walk_untrusted',
      sourceId: MYCAREERSFUTURE_SOURCE_ID,
      lastTrustedAt: mark.walked ? since : null,
      since,
    }),
  );
}

/**
 * Тот же список порциями: в памяти одна порция и номера. Место пишет `commit` после записи порции,
 * поэтому перезапуск продолжает обход, а не начинает его заново.
 */
export async function* myCareersFutureParts(
  context: JsonAdapterContext,
  options: FeedPartsOptions = {},
): AsyncGenerator<FeedPart, FeedPartsEnd> {
  const { partSize = PART_SIZE, now = Date.now } = options;
  const store = options.store ?? sharedWalkStore;
  noteStaleTrust(store, now());
  const saved = resumed(store, now());
  const walk: Walking = {
    context,
    client: pacedClient(options.client ?? createFeedClient({ retries: 0 }), now),
    store,
    now,
    partSize,
    startedMs: saved.startedMs,
    listed: new Set(saved.listed),
    nextPage: saved.nextPage,
    headPage: saved.headPage,
    total: undefined,
    part: [],
    readMs: saved.savedMs,
  };
  const outcome = yield* traverse(walk);
  let complete = false;
  if (outcome === 'failed') {
    // Место сохранено: следующее чтение продолжит отсюда.
    yield* flush(walk);
  } else {
    if (walk.part.length > 0) yield portion(walk);
    complete =
      outcome === 'caught' &&
      walk.total !== undefined &&
      walk.listed.size >= walk.total * TOTAL_TOLERANCE;
    store.clear();
    if (complete) {
      store.restUntil(now() + WALK_REST_MS);
      store.noteTrust({ atMs: now(), walked: true });
    }
  }
  return {
    complete,
    startedMs: walk.startedMs,
    seen: new Set([...walk.listed].map((uuid) => `${MYCAREERSFUTURE_SOURCE_ID}:${uuid}`)),
  };
}
