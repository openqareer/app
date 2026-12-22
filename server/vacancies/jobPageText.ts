import { decodeFeedEntities, htmlToFeedText } from '../connectors/feedText';
import { readJsonLdPostings } from './freehire/jsonLdPosting';
import { elementInnerHtml } from './htmlElement';

/** Короче этого — подпись карточки из списка («название — город»), а не описание вакансии. */
export const MIN_JOB_TEXT_CHARS = 200;

/** Теги внутри строки: редакторы сайтов режут ими слова (`<span>Cate</span><span>gory</span>`). */
const INLINE_TAGS = /<\/?(?:span|font|b|strong|em|i|u)\b[^>]*>/gi;

const DESCRIPTION = /<([a-z][a-z0-9:-]*)\b(?=[^>]*\bitemprop\s*=\s*["']description["'])[^>]*>/gi;

/** HTML каждого поля описания; `meta` с подписью для поиска и незакрытые теги не в счёт. */
function descriptionFields(html: string): string[] {
  return [...html.matchAll(DESCRIPTION)]
    .filter((opening) => !/^(?:meta|link)$/i.test(opening[1] ?? ''))
    .map((opening) => elementInnerHtml(html, opening[1] ?? '', opening)?.content ?? '');
}

function plain(html: string): string {
  const text = htmlToFeedText(decodeFeedEntities(html).replace(INLINE_TAGS, '')).trim();
  return text.length >= MIN_JOB_TEXT_CHARS ? text : '';
}

/**
 * B886: текст вакансии со страницы сайта компании — `JobPosting` в JSON-LD или поле
 * `itemprop="description"`. Несколько вакансий на странице значат список: чей текст взять,
 * неизвестно, и страница остаётся без текста.
 */
export function readJobPageText(html: string): string {
  const postings = readJsonLdPostings(html);
  if (postings.length > 1) return '';
  const fromJson = plain(postings[0]?.description ?? '');
  if (fromJson) return fromJson;
  // SuccessFactors повторяет описание для узкого и широкого экрана: одинаковые поля — одно.
  const fields = new Set(descriptionFields(html).map(plain).filter(Boolean));
  return fields.size === 1 ? [...fields][0]! : '';
}
