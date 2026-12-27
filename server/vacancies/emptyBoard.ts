import { emptySinceMs } from './emptyReading';
import {
  judgeLinkOutcome,
  keepsPostingId,
  type LinkProbe,
  type LinkProbeOutcome,
} from './linkLivenessProbe';
import type { VacancyLink } from './vacancyPoolStore';

/** B985: второе пустое чтение принимается не раньше чем через столько после первого. */
export const EMPTY_BOARD_CONFIRM_AFTER_MS = 24 * 60 * 60 * 1000;
/** Сколько страниц доски спрашивается перед тем, как поверить пустому списку. */
export const EMPTY_BOARD_PAGES = 3;
/** Столько переходов проходится в поисках самой страницы вакансии. */
const REDIRECT_HOPS = 3;

/** Прошлое полное чтение тоже было пустым, и с первого такого прошли сутки. */
export const emptyBoardDue = (message: string | undefined, nowMs: number): boolean =>
  nowMs - emptySinceMs(message) >= EMPTY_BOARD_CONFIRM_AFTER_MS;

/** Отказ, обрыв, 5xx и проверка браузера о вакансии ничего не говорят: страница не спрошена. */
const unanswered = ({ status, pageSignal }: LinkProbeOutcome): boolean =>
  !status || pageSignal === 'challenge' || (status >= 400 && status !== 404 && status !== 410);

/**
 * `true` — площадка ответила, что вакансии по этому адресу нет. Живую показывает только
 * открывшаяся страница с текстом. Переход сам по себе ничего не показывает: идём по нему, пока
 * адрес держит номер объявления (27.12: закрытые уводят на «не найдено» и на сайт площадки).
 */
async function showsNoVacancy(link: VacancyLink, probe: LinkProbe): Promise<boolean> {
  let url = link.url;
  for (let hop = 0; hop <= REDIRECT_HOPS; hop += 1) {
    const outcome = await probe(url);
    // Страницы нет, но официальная лента площадки вакансию держит или не прочлась (B891).
    if (outcome.pageSignal === 'feed_keeps' || unanswered(outcome)) return false;
    const { status = 0, location } = outcome;
    if (status < 300) {
      return outcome.bare === true || judgeLinkOutcome(outcome, url).verdict !== 'open';
    }
    if (status >= 400 || !location) return true;
    const next = new URL(location, url);
    if (!keepsPostingId(new URL(link.url), next)) return true;
    url = next.href;
  }
  return false;
}

/**
 * `true` — каждая спрошенная страница ответила, что вакансии нет. Одна живая или не ответившая
 * страница оставляет доску до следующего чтения.
 */
export async function noPageAlive(
  links: readonly VacancyLink[],
  probe: LinkProbe,
  random: () => number = Math.random,
): Promise<boolean> {
  if (links.length === 0) return false;
  const start = Math.floor(random() * links.length);
  const count = Math.min(EMPTY_BOARD_PAGES, links.length);
  for (let step = 0; step < count; step += 1) {
    if (!(await showsNoVacancy(links[(start + step) % links.length]!, probe))) return false;
  }
  return true;
}
