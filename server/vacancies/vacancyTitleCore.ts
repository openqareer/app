/**
 * B873: название без того, что не меняет саму вакансию, — города, пола, графика и суммы.
 * По нему решается, одна ли это вакансия под разными номерами. Лишняя осторожность дешевле:
 * непонятая приписка оставляет названия разными, а понятые убираются только из хвоста и скобок.
 */

const NOISE: readonly RegExp[] = [
  /(?<![\p{L}\p{N}])[mwfdxhv](?:\s*\/\s*[mwfdxhv])+(?![\p{L}\p{N}])/giu,
  /\ball genders?\b/giu,
  /\b(?:full|part)[\s-]?time\b/giu,
  /\b(?:permanent|temporary|seasonal|remote|hybrid|on[\s-]?site)\b/giu,
  /\b(?:night|day|weekend|evening|swing|1st|2nd|3rd|first|second|third)[\s-]shift\b/giu,
  /(?:полный|неполный)(?: рабочий)? день|удал[её]нн?(?:о|ая работа)|удал[её]нка|гибрид(?:ный)?/giu,
  /(?:\b(?:up to|от|до)\s+)?[$€£₽]\s?\d[\d.]*k?\+?(?:\s*\/\s*(?:hr|hour|yr|year|week|wk|month|mo)\b)?/giu,
  /\bsign[\s-]?on(?:\s+bonus)?\b|\bhiring bonus\b/giu,
  // Номер заявки: «E3556», «CBS028», «#12345».
  /(?<![\p{L}\p{N}])\p{Lu}{1,4}-?\d{3,}(?![\p{L}\p{N}])|#\s?\d{3,}/gu,
];

/** «Jardins/SP», «Las Vegas, NV»: место с кодом региона. */
const PLACE_WITH_REGION = /^\p{Lu}[\p{L} .'-]*[/,]\s*\p{Lu}{2}$/u;

/** «(метро Купчино)», «(г. Тверь)». */
const PLACE_BY_WORD = /^(?:метро|м\.|ст\.\s?м\.|г\.|город)\s*\p{L}/iu;

/** Запятая внутри числа («$1,500») не делит название на части. */
const THOUSANDS_COMMA = /(?<=\d),(?=\d{3}(?!\d))/gu;

const SEPARATORS = /\s+[-–—]\s+|\s*[|•·@]\s*|\s*,\s*/u;

const WORDS = /[^\p{L}\p{N}+#]+/u;

/** Слова, которые остаются от суммы: «UP TO $85K + BONUS». */
const PAY_WORDS: ReadonlySet<string> = new Set([
  'up',
  'to',
  '+',
  'bonus',
  'bonuses',
  'tips',
  'pay',
  'от',
  'до',
]);

/** Номер точки в конце названия: «Sally Beauty 3075». */
const STORE_NUMBER = /^\d{3,}$/u;

const wordsOf = (text: string): string[] => text.toLowerCase().split(WORDS).filter(Boolean);

function withoutNoise(text: string): string {
  return NOISE.reduce((rest, pattern) => rest.replace(pattern, ' '), text);
}

/**
 * Приписка, которую можно убрать: пол, график, сумма или место. Часть, где назван город
 * вакансии, — адрес точки целиком («Wilmington N Front St.»).
 */
function isAside(part: string, place: ReadonlySet<string>): boolean {
  const text = part.trim();
  if (PLACE_WITH_REGION.test(text) || PLACE_BY_WORD.test(text)) return true;
  if (wordsOf(text).some((word) => word.length >= 4 && place.has(word))) return true;
  return wordsOf(withoutNoise(text)).every((word) => place.has(word) || PAY_WORDS.has(word));
}

function withoutBrackets(title: string, place: ReadonlySet<string>): string {
  return title.replace(/[([]([^()[\]]*)[)\]]/gu, (_match, inner: string) =>
    isAside(inner, place) ? ' ' : ` ${inner} `,
  );
}

export function titleCore(title: string, location?: string): string {
  const place = new Set(wordsOf(location ?? ''));
  const plain = title.replace(THOUSANDS_COMMA, '');
  const [head = '', ...tail] = withoutBrackets(plain, place).split(SEPARATORS);
  const kept = [head, ...tail.filter((part) => !isAside(part, place))];
  const words = wordsOf(withoutNoise(kept.join(' ')));
  const isTrailing = (word: string) => place.has(word) || STORE_NUMBER.test(word);
  while (words.length > 1 && isTrailing(words[words.length - 1]!)) words.pop();
  return words.join(' ');
}
