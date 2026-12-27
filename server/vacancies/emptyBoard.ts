import { emptySinceMs } from './emptyReading';
import { judgeLinkOutcome, keepsPostingId, type LinkProbe } from './linkLivenessProbe';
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

/**
 * Живая — только открывшаяся страница. Переход сам по себе вакансию не показывает: идём по нему,
 * пока адрес держит номер объявления (27.12: закрытые уводят на «не найдено» и на сайт площадки).
 */
async function isAlive(link: VacancyLink, probe: LinkProbe): Promise<boolean> {
  let url = link.url;
  for (let hop = 0; hop <= REDIRECT_HOPS; hop += 1) {
    const outcome = await probe(url);
    // Страницы нет, но официальная лента площадки вакансию держит или не прочлась (B891).
    if (outcome.pageSignal === 'feed_keeps') return true;
    const { status = 0, location } = outcome;
    if (status < 300) {
      return !outcome.bare && judgeLinkOutcome(outcome, url).verdict === 'open';
    }
    if (status >= 400 || !location) return false;
    const next = new URL(location, url);
    if (!keepsPostingId(new URL(link.url), next)) return false;
    url = next.href;
  }
  return false;
}

/** `true` — ни одна из спрошенных страниц не показала живую вакансию. */
export async function noPageAlive(
  links: readonly VacancyLink[],
  probe: LinkProbe,
  random: () => number = Math.random,
): Promise<boolean> {
  if (links.length === 0) return false;
  const start = Math.floor(random() * links.length);
  const count = Math.min(EMPTY_BOARD_PAGES, links.length);
  for (let step = 0; step < count; step += 1) {
    if (await isAlive(links[(start + step) % links.length]!, probe)) return false;
  }
  return true;
}
