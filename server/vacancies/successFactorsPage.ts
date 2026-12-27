/**
 * B911: закрытая вакансия SuccessFactors отвечает 200, а на месте описания стоит одна короткая
 * строка — своя у каждой компании и на любом языке. Поэтому закрытие узнаётся по строению
 * страницы, а не по словам. Правило только для адресов SuccessFactors.
 */
export type SuccessFactorsPage =
  { readonly kind: 'open' } | { readonly kind: 'closed'; readonly text: string } | UnclearPage;

interface UnclearPage {
  readonly kind: 'unclear';
}

/** Стили сайта бывают на сотни КБ впереди блока (27.12: caixabank — 700 КБ страницы). */
export const SUCCESSFACTORS_PAGE_LIMIT = 1024 * 1024;

const TEXT_LIMIT = 400;
/** В блоке закрытой — одна строка; больше разбирать незачем (и не за квадратичное время). */
const BLOCK_LIMIT = 8 * 1024;
const DESCRIPTION = /class=["'][^"']*\b(?:jobdescription|joblayouttoken)\b|JobPosting/iu;
const JOB_BLOCK = /<div\s[^<>]{0,200}?\bclass=["']job["'][^<>]{0,200}>/iu;
/** Сбой, а не закрытие: спросить позже. */
const TEMPORARY =
  /try (?:again|later)|temporar|maintenance|session|error|vorübergehend|versuchen Sie|réessayer|inténtelo|tente novamente|riprova/iu;
const UNCLEAR: UnclearPage = { kind: 'unclear' };

/** Содержимое блока вакансии; `undefined` — конца блока в прочитанном нет. */
function jobBlock(html: string): string | undefined {
  const start = JOB_BLOCK.exec(html);
  if (!start) return undefined;
  const from = start.index + start[0].length;
  const tags = /<(\/?)div\b/giu;
  tags.lastIndex = from;
  let depth = 1;
  for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return html.slice(from, tag.index);
  }
  return undefined;
}

const ENTITIES: Readonly<Record<string, string>> = { '&nbsp;': ' ', '&amp;': '&', '&#39;': "'" };

const textOf = (html: string): string =>
  html
    .replace(/<[^<>]*>/gu, ' ')
    .replace(/&nbsp;|&amp;|&#39;/gu, (entity) => ENTITIES[entity]!)
    .replace(/\s+/gu, ' ')
    .trim();

/** Единственный абзац блока; кроме него допустимы только пустые `div`. */
function onlyParagraph(block: string): string | undefined {
  if (block.length > BLOCK_LIMIT) return undefined;
  let rest = block.replace(/<!--[\s\S]*?-->/gu, '');
  for (let before = ''; before !== rest;) {
    before = rest;
    rest = rest.replace(/<div\b[^<>]*>(?:\s|&nbsp;)*<\/div>/giu, '');
  }
  const match = /^\s*<p\b[^<>]*>([\s\S]*)<\/p>\s*$/iu.exec(rest);
  const inner = match?.[1];
  if (inner === undefined || /<(?:p|div|ul|ol|table|h\d|form|iframe|script)\b/iu.test(inner)) {
    return undefined;
  }
  return textOf(inner);
}

export function readSuccessFactorsPage(html: string): SuccessFactorsPage {
  if (DESCRIPTION.test(html)) return { kind: 'open' };
  const block = jobBlock(html);
  const text = block === undefined ? undefined : onlyParagraph(block);
  if (!text || text.length > TEXT_LIMIT || TEMPORARY.test(text)) return UNCLEAR;
  return { kind: 'closed', text };
}
