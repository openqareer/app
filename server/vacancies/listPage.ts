import { readJsonLdPostings } from './freehire/jsonLdPosting';

/**
 * B974: страница-список сайта компании (рубрика, «страница 2», «показать ещё»), записанная
 * вакансией. Судим по содержимому, а не по адресу: нет разметки одной вакансии и поля описания,
 * зато много ссылок на разные вакансии.
 */
export const LIST_PAGE_MIN_LINKS = 10;

const ANCHOR = /<a\b[^<>]{0,2000}?\bhref\s*=\s*["']([^"'<>]{1,500})["']/gi;
const DESCRIPTION_FIELD = /\sitemprop\s*=\s*["']description["']/gi;
const VACANCY_PATH = /\/(?:job|jobs|vacancy|vacancies|position|positions|opening|openings)\//i;
/** Номер или код вакансии в конце адреса: у рубрик и страниц списка его нет. */
const CARD_ID = /\d{3,}|[0-9a-f]{16,}/i;

/** Путь вакансии по ссылке; ссылка на саму страницу и на список — пусто. */
function cardPath(href: string, page: URL): string {
  try {
    const url = new URL(href.replace(/&amp;/g, '&'), page);
    const path = url.pathname.replace(/\/+$/, '');
    if (path === page.pathname.replace(/\/+$/, '') || !VACANCY_PATH.test(path)) return '';
    return CARD_ID.test(path.slice(path.lastIndexOf('/') + 1)) ? path.toLowerCase() : '';
  } catch {
    return '';
  }
}

export function isListPage(html: string, pageUrl: string): boolean {
  if (!URL.canParse(pageUrl) || readJsonLdPostings(html).length === 1) return false;
  if ([...html.matchAll(DESCRIPTION_FIELD)].length === 1) return false;
  const page = new URL(pageUrl);
  const cards = new Set<string>();
  for (const match of html.matchAll(ANCHOR)) {
    const path = cardPath(match[1] ?? '', page);
    if (path) cards.add(path);
    if (cards.size >= LIST_PAGE_MIN_LINKS) return true;
  }
  return false;
}
