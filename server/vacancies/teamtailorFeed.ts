import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { atsBoardSourceId, normalizeAtsBoard } from './atsBoardAdapters';
import type { ExtractedRawJob } from './corporateHtmlWidgets';
import type { RobotsPolicy } from './robotsPolicyLoader';

/**
 * B886: сайт компании на Teamtailor. Страница списка показывает первые 20 вакансий
 * без текста и кнопку «Показать ещё», а лента `jobs.rss` рядом с ней отдаёт все
 * вакансии с полным текстом и датой, по 100 за запрос.
 */
const PAGE_SIZE = 100;
const MAX_PAGES = 20;
const PAGE_DELAY_MS = 1_000;
/** Площадка просит ждать дольше — следующие страницы не читаются, чтение неполное. */
const MAX_CRAWL_DELAY_MS = 30_000;
const VACANCY_PATH = /^(.*)\/jobs\/\d{5,9}-[^/]+\/?$/;

export interface TeamtailorFeedIo {
  /** Тело ответа; пустая строка, если адрес закрыт проверкой или не ответил. */
  readonly get: (url: string) => Promise<string>;
  readonly robots: (url: string) => Promise<RobotsPolicy>;
  readonly sleep: (ms: number) => Promise<void>;
}

export interface TeamtailorFeed {
  readonly vacancies: readonly UnifiedVacancy[];
  /** Лента оборвалась или длиннее предела: «нет в ленте» не значит «снята». */
  readonly partial: boolean;
}

/** Адрес ленты того же раздела, что и найденные вакансии: у `/pt/jobs/…` это `/pt/jobs.rss`. */
export function teamtailorFeedUrl(html: string, jobs: readonly ExtractedRawJob[]): string | null {
  if (!/teamtailor/i.test(html)) return null;
  for (const job of jobs) {
    const url = URL.parse(job.url);
    const prefix = url?.pathname.match(VACANCY_PATH)?.[1];
    if (url && prefix !== undefined) return `${url.origin}${prefix}/jobs.rss`;
  }
  return null;
}

/** Страница того же раздела, который лента уже отдала целиком. */
export function coveredByFeed(pageUrl: string, feedUrls: Iterable<string>): boolean {
  const page = URL.parse(pageUrl);
  if (!page) return false;
  return [...feedUrls].some((feedUrl) => {
    const feed = new URL(feedUrl);
    const list = feed.pathname.replace(/\.rss$/, '');
    return page.origin === feed.origin && `${page.pathname}/`.startsWith(`${list}/`);
  });
}

export async function readTeamtailorFeed(
  feedUrl: string,
  source: Pick<VacancySourceConfig, 'id' | 'name'>,
  observedAt: string,
  idOf: (url: string) => string,
  io: TeamtailorFeedIo,
): Promise<TeamtailorFeed | null> {
  const policy = await io.robots(feedUrl);
  if (policy.verdict === 'disallowed') return null;
  const delayMs = Math.max(PAGE_DELAY_MS, (policy.crawlDelaySeconds ?? 0) * 1_000);
  const listPrefix = feedUrl.replace(/\.rss$/, '/');
  const found = new Map<string, UnifiedVacancy>();
  const done = (partial: boolean): TeamtailorFeed | null =>
    found.size > 0
      ? { vacancies: withSiteIds([...found.values()], source.id, idOf), partial }
      : null;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    if (page > 0) {
      if (delayMs > MAX_CRAWL_DELAY_MS) return done(true);
      await io.sleep(delayMs);
    }
    const xml = await io.get(page === 0 ? feedUrl : `${feedUrl}?offset=${page * PAGE_SIZE}`);
    if (!/<rss\b/i.test(xml)) return done(true);
    const before = found.size;
    for (const vacancy of parsePage(xml, feedUrl, source, observedAt)) {
      // Ссылки ленты на другом адресе дали бы новые номера, то есть дубли.
      if (!vacancy.url.startsWith(listPrefix)) return null;
      found.set(vacancy.url, vacancy);
    }
    if (!/<\/rss>\s*$/i.test(xml)) return done(true);
    const items = xml.match(/<item\b/gi)?.length ?? 0;
    if (items < PAGE_SIZE) return done(false);
    // Полная страница без новых вакансий: сайт не понял `offset`, остальное осталось непрочитанным.
    if (found.size === before) return done(true);
  }
  return done(true);
}

/** Разбор тот же, что у самой доски; происхождение — сайт компании. */
function parsePage(
  xml: string,
  feedUrl: string,
  source: Pick<VacancySourceConfig, 'id' | 'name'>,
  observedAt: string,
): UnifiedVacancy[] {
  const sourceId = atsBoardSourceId('teamtailor', new URL(feedUrl).hostname);
  const parsed = normalizeAtsBoard(sourceId, xml, { observedAt, sourceName: source.name });
  return parsed.map((vacancy) => ({
    ...vacancy,
    company: source.name,
    provenance: {
      ...vacancy.provenance,
      sourceId: source.id,
      sourceName: `${source.name} Careers`,
    },
  }));
}

const numberOf = (url: string): number => Number(url.match(/\/jobs\/(\d+)/)?.[1] ?? 0);

/**
 * Номер — тот же, что у вакансии, найденной на странице сайта: конец её адреса.
 * У длинных одинаковых названий концы совпадают, и разные вакансии затирали друг
 * друга; прежний номер остаётся у самой старой, остальным добавлен номер площадки.
 */
function withSiteIds(
  vacancies: readonly UnifiedVacancy[],
  sourceId: string,
  idOf: (url: string) => string,
): UnifiedVacancy[] {
  const taken = new Set<string>();
  return [...vacancies]
    .sort((a, b) => numberOf(a.url) - numberOf(b.url))
    .map((vacancy) => {
      const short = idOf(vacancy.url);
      const externalId = taken.has(short) ? `${numberOf(vacancy.url)}_${short}` : short;
      taken.add(externalId);
      const id = `${sourceId}:${externalId}`;
      return {
        ...vacancy,
        id,
        fingerprint: id,
        provenance: { ...vacancy.provenance, externalId },
      };
    });
}
