import { elementInnerHtml } from './htmlElement';
import { htmlToFeedText } from '../connectors/feedText';

/** Прежняя вёрстка держала текст в колонке `col-lg-8`; с 12.2026 он лежит в блоке редактора `fr-view`. */
const TEXT_BLOCKS = [
  /<div\b(?=[^>]*\bclass=["'](?:[^"']*\s)?fr-view(?:\s[^"']*)?["'])[^>]*>/gi,
  /<div\b(?=[^>]*\bclass=["'][^"']*\b(?:tw-)?col-lg-8\b[^"']*["'])[^>]*>/gi,
] as const;

/** Разметка текста вакансии PeopleForce; пустая строка, если блока нет. */
export function peopleforceDescription(html: string): string {
  for (const block of TEXT_BLOCKS) {
    for (const opening of html.matchAll(block)) {
      const content = elementInnerHtml(html, 'div', opening)?.content ?? '';
      if (htmlToFeedText(content)) return content;
    }
  }
  return '';
}
