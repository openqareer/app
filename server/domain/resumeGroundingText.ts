/**
 * B811: what the model returns is held to the text of the resume. A value is accepted only when
 * the document says it; the helpers here answer «does the text say this».
 */

import { isShortSkill } from '../../shared/shortSkills';

const TWINS_FROM = 'аеорсухвкмнт';
const TWINS_TO = 'aeopcyxbkmht';

/** A placeholder is never a value: «Языковой центр (не указан)». */
const STUB = /не\s+указан|не\s+определ|not\s+specified|n\/a|unknown/iu;

const MONTH_WORDS: ReadonlyArray<readonly [RegExp, number]> = [
  [/^(?:январ|янв|jan)/u, 1],
  [/^(?:феврал|фев|feb)/u, 2],
  [/^(?:март|мар|mar)/u, 3],
  [/^(?:апрел|апр|apr)/u, 4],
  [/^(?:ма[йя]|may)$/u, 5],
  [/^(?:июн|jun)/u, 6],
  [/^(?:июл|jul)/u, 7],
  [/^(?:август|авг|aug)/u, 8],
  [/^(?:сентябр|сен|sep)/u, 9],
  [/^(?:октябр|окт|oct)/u, 10],
  [/^(?:ноябр|ноя|nov)/u, 11],
  [/^(?:декабр|дек|dec)/u, 12],
];

/** The words of a text, lower case, one space between them, a space at both ends. */
export function matchKey(value: string): string {
  const twinned = [...value.normalize('NFKC').toLowerCase()]
    .map((letter) => {
      const at = TWINS_FROM.indexOf(letter);
      return at >= 0 ? TWINS_TO[at] : letter;
    })
    .join('');
  const words = twinned
    .replace(/ё/gu, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  return ` ${words} `;
}

/** «++» и «#» сразу после буквы: «C++», «F#». Плюс в «30+ проектов» и «CompTIA A+» названия не меняет. */
const NAME_SIGNS = /(?<=\p{L})(?:\+\+|#)(?![\p{L}\p{N}])/gu;

/** Ключ названия: «C», «C++» и «C#» — разные, хотя слова в них одни. */
export function nameKey(value: string): string {
  return `${matchKey(value)}${(value.match(NAME_SIGNS) ?? []).join('')}`;
}

/** Тот же текст факта. Знаки решают, только когда одна из сторон — короткий навык. */
export function sameFactText(left: string, right: string): boolean {
  const key = isShortSkill(left) || isShortSkill(right) ? nameKey : matchKey;
  return key(left) === key(right);
}

export interface SourceText {
  readonly raw: string;
  readonly key: string;
  readonly stems: ReadonlySet<string>;
}

export function sourceText(raw: string): SourceText {
  const key = matchKey(raw);
  return { raw, key, stems: new Set(key.trim().split(' ').map((word) => word.slice(0, 5))) };
}

/** The value stands in the text as whole words, in this order. */
export function saysPhrase(source: SourceText, value: string | undefined | null): boolean {
  if (!value || STUB.test(value)) return false;
  const key = matchKey(value);
  return key.trim() !== '' && source.key.includes(key);
}

/** Короткий навык стоит в тексте сам: «C++» не говорит о «C» и «C#». */
export function saysSkill(source: SourceText, skill: string): boolean {
  if (!isShortSkill(skill)) return saysPhrase(source, skill);
  return source.raw.split(/[^\p{L}\p{N}+#]+/u).some((word) => nameKey(word) === nameKey(skill));
}

/** Every word of the value starts like a word of the text: a title may stand in another case. */
export function saysWords(source: SourceText, value: string | undefined | null): boolean {
  if (!value || STUB.test(value)) return false;
  const words = matchKey(value)
    .trim()
    .split(' ')
    .filter((word) => word.length >= 3);
  return words.length > 0 && words.every((word) => source.stems.has(word.slice(0, 5)));
}

export function yearOf(value: string | undefined | null): string | undefined {
  return /^\d{4}/u.exec(value ?? '')?.[0];
}

function saysYear(source: SourceText, year: string): boolean {
  return new RegExp(`(?<!\\d)${year}(?!\\d)`, 'u').test(source.raw);
}

function monthOfWord(word: string): number | undefined {
  const lower = word.toLowerCase().replace(/\.$/u, '');
  return MONTH_WORDS.find(([pattern]) => pattern.test(lower))?.[1];
}

/** The months the text names for this year: «Март 2015», «03.2015», «2015-03». */
function statedMonths(source: SourceText, year: string, namedMonths: boolean): Set<number> {
  const months = new Set<number>();
  const numeric = [
    new RegExp(`(?<!\\d)${year}[-./](0?[1-9]|1[0-2])(?!\\d)`, 'gu'),
    new RegExp(`(?<![\\d./])(0?[1-9]|1[0-2])[-./]${year}(?!\\d)`, 'gu'),
  ];
  for (const pattern of numeric) {
    for (const match of source.raw.matchAll(pattern)) months.add(Number(match[1]));
  }
  if (!namedMonths) return months;
  const named = new RegExp(`(?<!\\p{L})(\\p{L}{3,10})\\.?[\\s,]*${year}(?!\\d)`, 'gu');
  for (const match of source.raw.matchAll(named)) {
    const month = monthOfWord(match[1]);
    if (month) months.add(month);
  }
  return months;
}

/**
 * A date the text supports: the year must be written in it, the month only when the text names
 * that month for that year. A month without support is dropped, the year stays.
 */
export function stateDate(
  source: SourceText,
  value: string | undefined | null,
  options: { readonly namedMonths?: boolean } = {},
): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  const parsed = /^(\d{4})(?:-(\d{2}))?$/u.exec(text);
  // Anything that is not a year or a month of a year («по наст. время») is not a date.
  if (!parsed) return undefined;
  const [, year, month] = parsed;
  if (!saysYear(source, year)) return undefined;
  if (month && statedMonths(source, year, options.namedMonths ?? true).has(Number(month))) return text;
  return year;
}

/** The text with these strings taken out: what is said about a place outside its own title and bullets. */
export function withoutTexts(source: SourceText, texts: ReadonlyArray<string | undefined>): string {
  return texts.reduce<string>((rest, text) => {
    const key = text ? matchKey(text).trim() : '';
    return key === '' ? rest : rest.split(key).join(' ');
  }, source.key);
}

/** A word that identifies a record: a name, a title. */
export function significantStems(value: string | undefined): Set<string> {
  return new Set(
    matchKey(value ?? '')
      .trim()
      .split(' ')
      .filter((word) => word.length >= 4)
      .map((word) => word.slice(0, 5)),
  );
}

export function sharedStems(a: string | undefined, b: string | undefined): number {
  const left = significantStems(a);
  let shared = 0;
  for (const stem of significantStems(b)) if (left.has(stem)) shared += 1;
  return shared;
}

/**
 * The same name written in full or shorter: one is inside the other, or every identifying word of
 * the shorter one is in the longer one («МГУ им. Ломоносова» and «МГУ им. Ломоносова, факультет …»).
 */
export function sameName(a: string | undefined, b: string | undefined): boolean {
  if (matchKey(a ?? '').trim() === '' || matchKey(b ?? '').trim() === '') return false;
  if (insideText(a, b) || insideText(b, a)) return true;
  const left = significantStems(a);
  const right = significantStems(b);
  const [small, large] = left.size <= right.size ? [left, right] : [right, left];
  return small.size > 0 && [...small].every((stem) => large.has(stem));
}

/** The level code stands in the text as a word: «C1», «B2». */
export function saysLevelCode(source: SourceText, code: string): boolean {
  return new RegExp(`(?<![A-Za-z0-9])${code}(?![A-Za-z0-9])`, 'u').test(source.raw);
}

/** The text writes the years as a range «1988–1993»: the start of a study is stated only so. */
export function saysRange(source: SourceText, from: string, to: string): boolean {
  return new RegExp(`(?<!\\d)${from}\\s*[-–—]\\s*${to}(?!\\d)`, 'u').test(source.raw);
}

/** The key of a text lies inside the key of another: «проект по …» inside a title. */
export function insideText(inner: string | undefined, outer: string | undefined): boolean {
  const key = matchKey(inner ?? '');
  return key.trim() !== '' && matchKey(outer ?? '').includes(key);
}

const PERIOD_LINE = /\n[ \t]*(?:19|20)\d\d[ \t]*[-–—]/gu;

/**
 * The lines of the text that belong to the place with this period: from its period line to the
 * next period line. Empty when the text does not write the period as a range.
 */
export function placeSpan(source: SourceText, from: string | undefined, to: string | undefined): string {
  if (!from) return '';
  const end = to ?? '(?:по|наст|н\\.|present|now|текущ)';
  const start = new RegExp(`(?<!\\d)${from}[ \\t]*[-–—][ \\t]*${end}`, 'iu').exec(source.raw);
  if (!start) return '';
  const rest = source.raw.slice(start.index + start[0].length);
  PERIOD_LINE.lastIndex = 0;
  const next = PERIOD_LINE.exec(rest);
  return source.raw.slice(start.index, start.index + start[0].length + (next ? next.index : rest.length));
}
