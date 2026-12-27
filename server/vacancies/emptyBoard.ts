import { EMPTY_READING, emptySinceMs } from './emptyReading';
import { followsPosting, saysGone } from './goneRedirects';
import { judgeLinkOutcome, type LinkProbe } from './linkLivenessProbe';
import type { VacancyLink } from './vacancyPoolStore';

/** B985: второе пустое чтение принимается не раньше чем через столько после первого. */
export const EMPTY_BOARD_CONFIRM_AFTER_MS = 24 * 60 * 60 * 1000;
/** До стольких вакансий спрашиваются все страницы доски, на большей — столько случайных разных. */
export const EMPTY_BOARD_PAGES = 20;
/** Столько переходов проходится в поисках самой страницы вакансии. */
const REDIRECT_HOPS = 3;

/** Прошлое полное чтение тоже было пустым, и с первого такого прошли сутки. */
export const emptyBoardDue = (message: string | undefined, nowMs: number): boolean =>
  nowMs - emptySinceMs(message) >= EMPTY_BOARD_CONFIRM_AFTER_MS;

/** Отметка в сообщении состояния: переживает перезапуск и стирается первым непустым чтением. */
const PAGES_GONE = ' pages_gone';

export const pagesConfirmedGone = (message: string | undefined): boolean =>
  message?.startsWith(EMPTY_READING) === true && message.endsWith(PAGES_GONE);

/** Отмечает только идущую серию пустых чтений; иначе сообщение не меняется. */
export const markPagesGone = (message: string | undefined): string | undefined =>
  message?.startsWith(EMPTY_READING) && !pagesConfirmedGone(message)
    ? `${message}${PAGES_GONE}`
    : message;

/**
 * Проверки пустых досок идут по одной и вне чтения: до двадцати страниц с темпом на хост не
 * должны держать ни место чтения, ни запись других источников.
 */
export class EmptyBoardChecks {
  private readonly ordered = new Set<string>();
  private tail: Promise<void> = Promise.resolve();

  order(sourceId: string, check: () => Promise<void>): void {
    if (this.ordered.has(sourceId)) return;
    this.ordered.add(sourceId);
    this.tail = this.tail
      .then(check)
      .catch((error: unknown) => {
        const reason = error instanceof Error ? error.message : String(error);
        console.warn(JSON.stringify({ event: 'empty_board_check_failed', sourceId, reason }));
      })
      .finally(() => void this.ordered.delete(sourceId));
  }

  idle(): Promise<void> {
    return this.tail;
  }
}

/**
 * `true` — площадка подтвердила, что вакансии по этому адресу нет: 404 или 410, явное «закрыто»
 * на странице или переход, которым она уводит только с закрытых. Живая страница и всё, что ничего
 * не говорит (отказ, обрыв, проверка браузера, пустая страница на скриптах), доску удерживают.
 */
async function showsNoVacancy(link: VacancyLink, probe: LinkProbe): Promise<boolean> {
  let url = link.url;
  for (let hop = 0; hop <= REDIRECT_HOPS; hop += 1) {
    const outcome = await probe(url);
    // Страницы нет, но официальная лента площадки вакансию держит или не прочлась (B891).
    if (outcome.pageSignal === 'feed_keeps') return false;
    const { status = 0, location } = outcome;
    if (status < 300 || status >= 400 || !location) {
      return judgeLinkOutcome(outcome, url).verdict === 'gone';
    }
    const next = new URL(location, url);
    if (saysGone(new URL(link.url), next)) return true;
    if (!followsPosting(new URL(link.url), next)) return false;
    url = next.href;
  }
  return false;
}

/** Все страницы небольшой доски, на большой — случайные разные. */
function askedPages(links: readonly VacancyLink[], random: () => number): VacancyLink[] {
  const rest = [...links];
  return Array.from(
    { length: Math.min(EMPTY_BOARD_PAGES, links.length) },
    () => rest.splice(Math.floor(random() * rest.length), 1)[0]!,
  );
}

/**
 * `true` — каждая спрошенная страница ответила, что вакансии нет. Первая живая или не ответившая
 * страница останавливает проверку и оставляет доску до следующего чтения.
 */
export async function noPageAlive(
  links: readonly VacancyLink[],
  probe: LinkProbe,
  random: () => number = Math.random,
): Promise<boolean> {
  if (links.length === 0) return false;
  for (const link of askedPages(links, random)) {
    if (!(await showsNoVacancy(link, probe))) return false;
  }
  return true;
}
