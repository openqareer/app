/**
 * B977, владелец 25.12: карточки вакансий в IndexNow (и Яндекс) не отправляются, пока поисковики
 * не обошли основные страницы. Возврат — только с его «да»: `OPENQAREER_INDEXNOW_CARDS=on`.
 */
import type { SitemapUrl } from './sitemapXml';

const CARD_PATH_PREFIX = '/vacancies/job/';

interface HeldCardsLog {
  info(details: Record<string, unknown>, message: string): void;
}

/**
 * Набор для IndexNow. Записи придержанных карточек в `catalog_indexnow_sent` отправитель забудет сам,
 * поэтому после включения весь набор карточек уйдёт один раз.
 */
export function holdVacancyCards(
  urls: readonly SitemapUrl[],
  log: HeldCardsLog,
  env: Readonly<Record<string, string | undefined>> = process.env,
): readonly SitemapUrl[] {
  const kept =
    env.OPENQAREER_INDEXNOW_CARDS === 'on'
      ? urls
      : urls.filter((url) => !url.path.startsWith(CARD_PATH_PREFIX));
  log.info({ heldCards: urls.length - kept.length }, 'indexnow-cards-held');
  return kept;
}
