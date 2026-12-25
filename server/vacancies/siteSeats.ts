import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { WorkdayDetailResponse } from './detailFetch';
import { detailTextSourceFor } from './detailTextSources';
import { DEFAULT_THROTTLE_PAUSE_MS } from './textFillPacing';
import type { FailureReason } from './textFillFailures';
import type { HostPace } from './textLanes';
import type { SourceAt } from './textAskable';

/** Столько свободных хостов хватает на такт: мест семейству за такт меньше. */
const FREE_HOSTS_WANTED = 8;
/** Столько досок смотрится за такт: у каждой один короткий запрос очереди. */
const BOARDS_PEEKED = 24;

export interface SitePeek {
  readonly vacancy: UnifiedVacancy;
  readonly host: string;
}

export interface SiteRules {
  /** Следующая карточка доски из очереди. */
  readonly next: (sourceId: string) => Promise<UnifiedVacancy | undefined>;
  /** Хост страницы карточки; `undefined` — запроса не будет, и карточку уже закрыли. */
  readonly hostOf: (sourceId: string, vacancy: UnifiedVacancy) => string | undefined;
  /** Очередь доски пуста. */
  readonly empty: (sourceId: string) => void;
  /** Хост занят или на паузе: доска ждёт его, место ей не выдаётся. */
  readonly blocked: (sourceId: string, host: string) => boolean;
}

/** Доски сайтов компаний в порядке очереди: сначала открытые людьми. */
export function siteBoards(
  open: readonly SourceAt[],
  priority: ReadonlySet<string>,
  rank: (sourceId: string) => number,
): string[] {
  return open
    .map(({ sourceId }) => sourceId)
    .filter((sourceId) => detailTextSourceFor(sourceId)?.anySite)
    .sort((a, b) => Number(priority.has(b)) - Number(priority.has(a)) || rank(a) - rank(b));
}

/**
 * Страница чужого сайта закрыта для нас или её нет: вакансия остаётся как была. Адрес там бывает
 * записан с ошибкой, поэтому снятой её называет только 410.
 */
export function siteRefusal(
  hostPace: HostPace,
  nowMs: number,
  url: string,
  response: WorkdayDetailResponse,
): FailureReason | undefined {
  const { status, disallowed, crawlDelayMs } = response;
  const host = new URL(url).hostname;
  if (crawlDelayMs) hostPace.wait(host, nowMs + crawlDelayMs);
  if (disallowed) return 'robots';
  // Отказ касается всего сайта: остальные его страницы ждут, как после 429.
  if (status === 403) hostPace.refused(host, nowMs, DEFAULT_THROTTLE_PAUSE_MS, false);
  return status >= 400 && status < 500 && status !== 410 ? 'http_4xx' : undefined;
}

/**
 * B911: у сайта компании хост известен только по следующей карточке. Она берётся до раздачи мест,
 * иначе место доставалось доске, чей хост занят, и пропадало.
 */
export class SiteSeats {
  private peeked: ReadonlyMap<string, SitePeek> = new Map();

  /** `boards` — в порядке очереди. */
  async fill(boards: readonly string[], rules: SiteRules): Promise<void> {
    const peeked = new Map<string, SitePeek>();
    const hosts = new Set<string>();
    for (const sourceId of boards.slice(0, BOARDS_PEEKED)) {
      if (hosts.size >= FREE_HOSTS_WANTED) break;
      const vacancy = await rules.next(sourceId);
      if (!vacancy) {
        rules.empty(sourceId);
        continue;
      }
      const host = rules.hostOf(sourceId, vacancy);
      if (host === undefined || rules.blocked(sourceId, host)) continue;
      hosts.add(host);
      peeked.set(sourceId, { vacancy, host });
    }
    this.peeked = peeked;
  }

  of(sourceId: string): SitePeek | undefined {
    return this.peeked.get(sourceId);
  }
}
