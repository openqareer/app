import { htmlToFeedText } from '../connectors/feedText';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { createFeedClient, FeedHttpError, type FeedClient } from './freehire/feedClient';
import { readJsonLdPostings, type JsonLdPosting } from './freehire/jsonLdPosting';
import { readSitemap } from './freehire/sitemapJsonLdFeed';
import { buildJsonVacancy, fromIso, UNKNOWN_PUBLISHED_AT, UNREADABLE } from './jsonVacancyRecord';
import type { SourceReading } from './multiSourceVacancyEngine';
import { createPlatformPacer } from './pacedPlatforms';
import { HOST_RATE_LIMIT_PAUSE_MS } from './syncWave';

/**
 * B910: доски ApplicantPro и isolved Hire (обе площадки isolved). Карта сайта в XML называет
 * страницы вакансий `/jobs/<номер>.html`, страница несёт разметку JobPosting. Замер 22.12: 40 досок
 * из 40 отдают карту, описание, дата и место есть на всех открытых вакансиях.
 *
 * Досок 5,5 тысяч, поэтому тексты между опросами в памяти не держатся: уже сохранённая вакансия
 * берётся из пула, читаются только новые страницы.
 */
export const ISOLVED_PROVIDERS = ['applicantpro', 'isolvedhire'] as const;
export type IsolvedProvider = (typeof ISOLVED_PROVIDERS)[number];

export function isIsolvedProvider(provider: string | undefined): provider is IsolvedProvider {
  return ISOLVED_PROVIDERS.includes(provider as IsolvedProvider);
}

const MAX_NEW_PAGES_PER_SYNC = 25;
const BOARD_NAME = /^[a-z0-9][a-z0-9-]*$/i;
const paceRequest = createPlatformPacer();
/** Страницы без разметки (вакансия закрыта, а из карты не убрана): до перезапуска не перечитываются. */
const closedPages = new Set<string>();
/**
 * До какого времени площадка не спрашивается после 429. Движок останавливает только узел, а узел
 * здесь у каждой доски свой.
 */
const platformPauses = new Map<IsolvedProvider, number>();

export interface IsolvedDeps {
  readonly getKnownVacancy?: (id: string) => UnifiedVacancy | undefined;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
  readonly client?: FeedClient;
  /** Очередь площадки: один запрос в секунду на все доски сразу. */
  readonly pace?: (url: string) => Promise<void>;
  readonly pauses?: Map<IsolvedProvider, number>;
}

/** Запрос к площадке: своя очередь на все доски и общая пауза после 429. */
function platformGet(provider: IsolvedProvider, deps: IsolvedDeps): (url: string) => Promise<string> {
  // Без повторов: каждый запрос стоит в очереди площадки, несчитанная страница ждёт следующий опрос.
  const client = deps.client ?? createFeedClient({ retries: 0 });
  const pace = deps.pace ?? ((url: string) => paceRequest(url, deps));
  const pauses = deps.pauses ?? platformPauses;
  const now = deps.now ?? Date.now;
  return async (url) => {
    await pace(url);
    // После очереди: пока запрос ждал, площадка могла попросить перестать.
    if ((pauses.get(provider) ?? 0) > now()) throw new FeedHttpError(429, url);
    try {
      return await client.getText(url);
    } catch (error: unknown) {
      if ((error as { statusCode?: number }).statusCode === 429)
        pauses.set(provider, now() + HOST_RATE_LIMIT_PAUSE_MS);
      throw error;
    }
  };
}

interface Posting {
  readonly id: string;
  readonly url: string;
}

function listedPostings(xml: string, host: string): Posting[] {
  if (!/<urlset[\s>]/i.test(xml)) throw new Error(UNREADABLE);
  const { locs } = readSitemap(xml);
  const root = `https://${host}/jobs/`;
  const own = locs.filter((loc) => loc.toLowerCase().startsWith(root));
  // Своя карта всегда называет страницу списка: без неё «вакансий нет» не доказано.
  if (own.length === 0) throw new Error(UNREADABLE);
  const byId = new Map<string, Posting>();
  for (const url of own) {
    const id = /\/jobs\/(\d+)\.html$/i.exec(url)?.[1];
    if (id) byId.set(id, { id, url });
  }
  // Номера есть, а вид ссылок незнаком: площадка сменила адреса, это не «вакансий нет».
  if (byId.size === 0 && own.some((url) => /\/jobs\/[^?#]*\d/.test(url.slice(root.length - 6))))
    throw new Error(UNREADABLE);
  return [...byId.values()];
}

function hasStoredText(vacancy: UnifiedVacancy): boolean {
  const body = vacancy.fullDescription?.trim() || vacancy.description.trim();
  return body !== vacancy.title.trim();
}

function seenAgain(vacancy: UnifiedVacancy, observedAt: string): UnifiedVacancy {
  return { ...vacancy, status: 'active', provenance: { ...vacancy.provenance, observedAt } };
}

function toVacancy(
  source: VacancySourceConfig,
  listed: Posting,
  posting: JsonLdPosting,
  observedAt: string,
): UnifiedVacancy {
  const body = htmlToFeedText(posting.description).trim();
  const day = /^\d{4}-\d{2}-\d{2}/.exec(posting.datePosted)?.[0];
  return buildJsonVacancy({
    sourceId: source.id,
    context: { observedAt, sourceName: source.name },
    externalId: listed.id,
    title: posting.title,
    company: source.name,
    location: posting.location || undefined,
    isRemote: posting.remote || /remote/i.test(posting.location),
    description: posting.description || posting.title,
    fullDescription: body && body !== posting.title ? posting.description : undefined,
    skills: [],
    url: listed.url,
    publishedAt: day ? fromIso(day) : UNKNOWN_PUBLISHED_AT,
  });
}

/** Площадка просит перестать: остальные страницы доски в этот опрос не запрашиваются. */
function refused(error: unknown): boolean {
  const code = (error as { statusCode?: number }).statusCode;
  return code === 403 || code === 429;
}

function shuffled<T>(items: readonly T[]): T[] {
  return items
    .map((item) => ({ item, order: Math.random() }))
    .sort((left, right) => left.order - right.order)
    .map((entry) => entry.item);
}

async function readNewPostings(
  source: VacancySourceConfig,
  fresh: readonly Posting[],
  get: (url: string) => Promise<string>,
  observedAt: string,
): Promise<{ vacancies: UnifiedVacancy[]; unread: number; error?: unknown }> {
  const vacancies: UnifiedVacancy[] = [];
  // Случайный порядок: закрытая или нечитаемая страница не занимает место каждый раз.
  const batch = shuffled(fresh).slice(0, MAX_NEW_PAGES_PER_SYNC);
  let done = 0;
  let lastError: unknown;
  for (const listed of batch) {
    try {
      const posting = readJsonLdPostings(await get(listed.url))[0];
      done += 1;
      if (posting?.title) vacancies.push(toVacancy(source, listed, posting, observedAt));
      else closedPages.add(`${source.id}:${listed.id}`);
    } catch (error: unknown) {
      lastError = error;
      if (refused(error)) break;
    }
  }
  return {
    vacancies,
    unread: fresh.length - done,
    ...(done === 0 && lastError ? { error: lastError } : {}),
  };
}

export async function fetchIsolvedBoard(
  source: VacancySourceConfig,
  provider: IsolvedProvider,
  board: string,
  deps: IsolvedDeps = {},
): Promise<SourceReading> {
  if (!BOARD_NAME.test(board)) throw new Error(`${provider}: invalid board name`);
  const host = `${board}.${provider}.com`.toLowerCase();
  const get = platformGet(provider, deps);
  const observedAt = new Date().toISOString();
  const listed = listedPostings(await get(`https://${host}/sitemap.xml`), host);
  const known: UnifiedVacancy[] = [];
  const fresh: Posting[] = [];
  for (const posting of listed) {
    const stored = deps.getKnownVacancy?.(`${source.id}:${posting.id}`);
    if (stored && hasStoredText(stored)) known.push(seenAgain(stored, observedAt));
    else if (!closedPages.has(`${source.id}:${posting.id}`)) fresh.push(posting);
  }
  const read = await readNewPostings(source, fresh, get, observedAt);
  if (read.error && known.length === 0) throw read.error;
  return { vacancies: [...known, ...read.vacancies], partial: read.unread > 0 };
}
