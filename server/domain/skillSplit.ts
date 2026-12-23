/** Аббревиатуры общего смысла: «IT & Operations Management» — одно название, а не два. */
const GENERIC = new Set(['it', 'ит', 'ai', 'ии', 'ml', 'hr']);
/** Обрубок общего названия: сам по себе навыком не читается. */
const COMPLETED: ReadonlyMap<string, string> = new Map([['root cause', 'Root Cause Analysis']]);

const outside = (text: string): string => text.replace(/\([^)]*\)/gu, ' ').trim();
const wordsIn = (text: string): string[] => outside(text).split(/\s+/u).filter(Boolean);

/** Название технологии или стандарта по написанию: «Node.js», «SEO», «152-ФЗ», «SQLite». */
function isShaped(text: string): boolean {
  const words = wordsIn(text);
  return (
    words.length > 0 &&
    !GENERIC.has(outside(text).toLocaleLowerCase('ru')) &&
    words.every((word) => /\p{Lu}.*\p{Lu}|\d|\p{L}\.\p{L}|[+#]/u.test(word))
  );
}

/** «Planning», «Safety», «Research» — обычные слова, даже если стоят в рассказе с заглавной. */
const COMMON_NOUN = /(?:ing|ment|[st]ion|[ae]nce|ty|ics|th|ch|gy|als?)$/u;

/** «Docker» — имя, если кандидат сам так написал. */
const isNamed = (text: string, said: string): boolean => {
  const word = outside(text);
  if (isShaped(text)) return true;
  return /^[A-Z][a-z\d]+$/u.test(word) && !COMMON_NOUN.test(word) && said.includes(word);
};

/** Законченное название из двух и более слов с заглавной: «Acceptance Testing». */
const isPhrase = (text: string): boolean => {
  const words = wordsIn(text);
  return words.length > 1 && words.every((word) => /^\p{Lu}/u.test(word));
};

/** Разделитель вне скобок: «LLM (GPT, Claude)» остаётся целым. */
function cut(text: string, separator: RegExp): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (const { 0: found, index } of text.matchAll(new RegExp(`[()]|${separator.source}`, 'gu'))) {
    if (found === '(') depth += 1;
    else if (found === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      parts.push(text.slice(start, index));
      start = index + found.length;
    }
  }
  return [...parts, text.slice(start)].map((part) => part.trim()).filter(Boolean);
}

const PAIR = /\s+(?:&|and|и)\s+/u;

function splitPair(text: string, said: string): string[] {
  const parts = cut(text, PAIR);
  if (parts.length < 2) return [text];
  const complete = (part: string) => isNamed(part, said) || isPhrase(part);
  return parts.every(complete) ? parts : [text];
}

/** Парные обозначения одного навыка, даже когда вокруг черты стоят пробелы. */
const SLASHED = /^(?:CI\s*\/\s*CD|TCP\s*\/\s*IP|UX\s*\/\s*UI|UI\s*\/\s*UX)$/iu;
/** Продолжение той же фразы, а не новый навык: «…рисками, качеством», «Excel, включая таблицы». */
const CONTINUES =
  /^(?:включая|в том числе|например|including|such as)(?!\p{L})|^[а-яё]+(?:[аяи]ми|ом|ем|ой|ей|ью)(?![а-яё])/u;

/** «Монтаж, наладка и ремонт», «Health, Safety & Environment» — перечень внутри одного названия. */
const isOneName = (listed: readonly string[], said: string): boolean =>
  listed.slice(1).some((part) => CONTINUES.test(part)) ||
  (listed.length > 1 &&
    /\s(?:&|and|и)\s/u.test(listed.at(-1)!) &&
    !listed.some((part) => cut(part, PAIR).some((one) => isNamed(one, said))));

/**
 * Один навык на строку. Модель склеивает перечень («React, Next.js», «SEO & GEO»), а такой навык
 * не совпадает с вакансией. Настоящие названия с «&», «,» и «/» остаются целыми.
 */
export function splitSkill(name: string, said: string): string[] {
  if (SLASHED.test(name)) return [name];
  const listed = cut(name, /\s*[,;]\s+(?:(?:and|и|&)\s+)?|\s+\/\s+/u);
  const parts = isOneName(listed, said) ? [name] : listed.flatMap((part) => splitPair(part, said));
  return parts.length < 2
    ? [name]
    : parts.map((part) => COMPLETED.get(part.toLowerCase()) ?? capital(part));
}

/** «Закупки, логистика» → «Закупки» и «Логистика»; «npm» остаётся как есть. */
const capital = (text: string): string =>
  /^[а-яё]/u.test(text) ? text[0]!.toLocaleUpperCase('ru') + text.slice(1) : text;
