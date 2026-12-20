import { cleanText } from './corporateHtmlWidgets';

/**
 * B896: карточка списка вакансий на сайте компании со страницей Teamtailor.
 * Ссылка несёт не одну строку, а три элемента: название (`span.company-link-style`
 * с полным текстом в `title`; видимый может быть обрезан «...»), и блок
 * `div.text-md` с отделом, местом и режимом работы в отдельных `span`.
 * Раньше брался весь текст ссылки: «Team Lead Tech Tech · Lyon, Paris · Hybride».
 */
export type WorkMode = 'remote' | 'hybrid' | 'onsite';

export interface TeamtailorCard {
  readonly title: string;
  readonly department?: string;
  readonly location?: string;
  readonly mode?: WorkMode;
}

const TITLE_SPAN = /<span\b[^>]*\bcompany-link-style\b[^>]*>([\s\S]*?)<\/span>/i;
const META_BLOCK = /<div\b[^>]*\bclass="[^"]*\btext-md\b[^"]*"[^>]*>([\s\S]*?)<\/div>\s*$/i;
const SEPARATOR_SPAN = /<span\b[^>]*\bmx-/i;

const HYBRID = /\b(hybrid|hybride|híbrido|hibrido|hybryd\w*|ibrid\w*)\b/i;
const REMOTE =
  /\b(remote|remoto|fully remote|full remote|home\s?office|fernarbeit|télétravail|teletravail|zdaln\w*)\b|à distance|a distancia|à distância|aus der ferne|удал[её]н\w*/i;
const ONSITE = /\b(on-?site|sur place|vor ort|presencial|stacjonarn\w*|в офисе)\b|\bon site\b/i;

export function workModeOf(label: string): WorkMode | undefined {
  if (HYBRID.test(label)) return 'hybrid';
  if (REMOTE.test(label)) return 'remote';
  if (ONSITE.test(label)) return 'onsite';
  return undefined;
}

function decodeAttribute(value: string): string {
  return cleanText(
    value
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&'),
  );
}

function metaParts(block: string): string[] {
  const parts: string[] = [];
  for (const span of block.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>(?=\s*(?:<span|$))/gi)) {
    if (SEPARATOR_SPAN.test(span[0])) continue;
    const text = cleanText(span[1] ?? '');
    if (text) parts.push(text);
  }
  return parts;
}

/**
 * Карточка из внутренней разметки ссылки или `undefined`, если это не она.
 * Порядок элементов Teamtailor: отдел, место, режим; режим узнаётся по слову,
 * остальное раскладывается по месту в списке. Если слова режима нет и элемент
 * один, это место (так он выглядит у площадок без отделов).
 */
export function readTeamtailorCard(innerHtml: string): TeamtailorCard | undefined {
  const titleSpan = innerHtml.match(TITLE_SPAN);
  if (!titleSpan) return undefined;
  const titleAttribute = titleSpan[0].match(/\btitle="([^"]*)"/i)?.[1];
  const title = decodeAttribute(titleAttribute ?? '') || cleanText(titleSpan[1] ?? '');
  if (!title) return undefined;

  const block =
    innerHtml.slice(titleSpan.index! + titleSpan[0].length).match(META_BLOCK)?.[1] ?? '';
  const parts = metaParts(block);
  const mode = parts.length ? workModeOf(parts[parts.length - 1]!) : undefined;
  const rest = mode ? parts.slice(0, -1) : parts;
  const department = rest.length >= 2 ? rest[0] : mode && rest.length === 1 ? rest[0] : undefined;
  const location = rest.length >= 2 ? rest[1] : mode ? undefined : rest[0];
  return {
    title,
    ...(department ? { department } : {}),
    ...(location ? { location } : {}),
    ...(mode ? { mode } : {}),
  };
}
