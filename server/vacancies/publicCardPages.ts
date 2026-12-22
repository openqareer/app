import { htmlToFeedText } from '../connectors/feedText';
import { elementInnerHtml } from './htmlElement';

/** Как читать страницу карточки, если одной разметки вакансии мало. */
export interface CardPage {
  /** Текст вакансии; `markup` — то, что дала разметка JobPosting, возможно пусто. */
  readonly text: (html: string, markup: string) => string;
  /** Площадка сама говорит, что вакансия снята: ответ при этом 200. */
  readonly isGone?: (html: string) => boolean;
}

/**
 * Страница не похожа на карточку вакансии. Это сбой чтения, а не «описания нет»: карточка остаётся в
 * очереди, отметки «без текста» на две недели нет. Имя ошибки даёт причину `bad_body`.
 */
export function notACard(): Error {
  return Object.assign(new Error('page is not a vacancy card'), { name: 'SyntaxError' });
}

const join = (parts: readonly string[]): string => parts.filter(Boolean).join('\n\n');

function inner(html: string, tag: string, opening: RegExpExecArray | null): string {
  return opening ? htmlToFeedText(elementInnerHtml(html, tag, opening)?.content ?? '').trim() : '';
}

/** Замер 22.12: у одной из 26 страниц Breezy разметки нет, описание стоит в `div.description`. */
export const BREEZY_PAGE: CardPage = {
  text: (html, markup) => markup || inner(html, 'div', /<div class="description">/.exec(html)),
};

interface Section {
  readonly title: string;
  readonly text: string;
}

/** Разделы страницы Paylocity: заголовок и следующий за ним блок. */
function paylocitySections(html: string): Section[] {
  const headers = html.matchAll(/<div class="job-listing-header">([^<]*)<\/div>\s*(<div\b[^>]*>)/g);
  return [...headers].flatMap((header) => {
    // Совпадение кончается открывающим тегом блока: с него и читается содержимое.
    const text = inner(html, 'div', header);
    return text ? [{ title: (header[1] ?? '').trim(), text }] : [];
  });
}

const PAYLOCITY_BODY = /^(?:Description|Requirements)$/i;
const paylocityGone = (html: string): boolean => html.includes('class="badjob"');

/**
 * Замер 22.12: у одной из 14 случайных страниц Paylocity разметки нет, хотя описание на странице
 * стоит; оклад и тип занятости в разметку не входят никогда.
 */
export const PAYLOCITY_PAGE: CardPage = {
  isGone: paylocityGone,
  text: (html, markup) => {
    if (paylocityGone(html)) return '';
    const sections = paylocitySections(html);
    if (!markup && sections.length === 0) throw notACard();
    const titled = ({ title, text }: Section) => `${title}\n${text}`;
    const body = sections.filter(({ title }) => PAYLOCITY_BODY.test(title)).map(titled);
    if (!markup && body.length === 0) return '';
    const rest = sections.filter(({ title }) => !PAYLOCITY_BODY.test(title)).map(titled);
    return join([...(markup ? [markup] : body), ...rest]);
  },
};

/** Адрес снятой вакансии HireClick ведёт на общий список вакансий компании. */
const hireclickGone = (html: string): boolean =>
  html.includes('id="jobBoardJobList"') && !html.includes('class="opening-details"');

/** Оклад HireClick стоит под описанием отдельным блоком, в разметке вакансии его нет. */
export const HIRECLICK_PAGE: CardPage = {
  isGone: hireclickGone,
  text: (html, markup) => {
    if (hireclickGone(html)) return '';
    if (!markup) {
      if (!html.includes('class="opening-details"')) throw notACard();
      return '';
    }
    const pay = inner(html, 'span', /<span id="plcLeft_lblJobCompensation">/.exec(html));
    return join([markup, pay && `Compensation\n${pay}`]);
  },
};
