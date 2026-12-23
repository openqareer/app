/**
 * Числа текста в общем виде: «2,5 млн», «2.5M» и «2 500 000» — одно значение, «40 %» и «40» — разные.
 * Нужны, чтобы проверить текст на одном языке по источнику на другом.
 */
const NUMBER_SOURCE = String.raw`\d{1,3}(?:[ \u00a0\u202f,]\d{3})+(?!\d)|\d+(?:[.,]\d+)?`;
const QUANTITY = new RegExp(
  String.raw`(${NUMBER_SOURCE})\+?\s*(%|процент\p{L}*|percent\b|(?:тыс\p{L}*|thousand|k)(?!\p{L})|(?:млн|миллион\p{L}*|million|mln|m)(?!\p{L})|(?:млрд|миллиард\p{L}*|billion|bn|b)(?!\p{L}))?`,
  'giu',
);
const PERCENT_WORD = /%|процент|percent/iu;

const WORDS: Readonly<Record<string, number>> = {
  два: 2,
  две: 2,
  двух: 2,
  двумя: 2,
  двум: 2,
  двое: 2,
  оба: 2,
  обе: 2,
  two: 2,
  both: 2,
  second: 2,
  три: 3,
  трех: 3,
  трем: 3,
  тремя: 3,
  трое: 3,
  three: 3,
  четыре: 4,
  четырех: 4,
  четырем: 4,
  четырьмя: 4,
  четверо: 4,
  four: 4,
  пять: 5,
  пяти: 5,
  пятью: 5,
  пятеро: 5,
  five: 5,
  шесть: 6,
  шести: 6,
  шестью: 6,
  шестеро: 6,
  six: 6,
  семь: 7,
  семи: 7,
  семью: 7,
  семеро: 7,
  seven: 7,
  восемь: 8,
  восьми: 8,
  восемью: 8,
  eight: 8,
  девять: 9,
  девяти: 9,
  девятью: 9,
  nine: 9,
  десять: 10,
  десяти: 10,
  десятью: 10,
  ten: 10,
  одиннадцать: 11,
  одиннадцати: 11,
  eleven: 11,
  двенадцать: 12,
  двенадцати: 12,
  twelve: 12,
  dozen: 12,
  тринадцать: 13,
  тринадцати: 13,
  thirteen: 13,
  четырнадцать: 14,
  четырнадцати: 14,
  fourteen: 14,
  пятнадцать: 15,
  пятнадцати: 15,
  fifteen: 15,
  шестнадцать: 16,
  шестнадцати: 16,
  sixteen: 16,
  семнадцать: 17,
  семнадцати: 17,
  seventeen: 17,
  восемнадцать: 18,
  восемнадцати: 18,
  eighteen: 18,
  девятнадцать: 19,
  девятнадцати: 19,
  nineteen: 19,
  двадцать: 20,
  двадцати: 20,
  twenty: 20,
  тридцать: 30,
  тридцати: 30,
  thirty: 30,
  сорок: 40,
  сорока: 40,
  forty: 40,
  пятьдесят: 50,
  пятидесяти: 50,
  fifty: 50,
  шестьдесят: 60,
  шестидесяти: 60,
  sixty: 60,
  семьдесят: 70,
  семидесяти: 70,
  seventy: 70,
  восемьдесят: 80,
  восьмидесяти: 80,
  eighty: 80,
  девяносто: 90,
  девяноста: 90,
  ninety: 90,
  сто: 100,
  ста: 100,
  сотня: 100,
  сотни: 100,
  hundred: 100,
  двести: 200,
  двухсот: 200,
  триста: 300,
  трехсот: 300,
  четыреста: 400,
  пятьсот: 500,
  пятисот: 500,
  вдвое: 2,
  дважды: 2,
  twice: 2,
  doubled: 2,
  втрое: 3,
  трижды: 3,
  tripled: 3,
  вчетверо: 4,
  полгода: 6,
  полтора: 1.5,
  полторы: 1.5,
};

const scaleOf = (unit: string): number => {
  if (/^(?:тыс\p{L}*|thousands?|k)$/iu.test(unit)) return 1e3;
  if (/^(?:млрд|миллиард\p{L}*|billions?|bn|b)$/iu.test(unit)) return 1e9;
  if (/^(?:млн|миллион\p{L}*|millions?|mln|m)$/iu.test(unit)) return 1e6;
  return 1;
};

const round = (value: number): number => Number(value.toPrecision(12));

export interface QuantityFact {
  readonly value: number;
  readonly percent: boolean;
}

function digitFacts(text: string): QuantityFact[] {
  return [...text.matchAll(QUANTITY)].map((match) => {
    const raw = match[1]!;
    const grouped = /^\d{1,3}(?:[ \u00a0\u202f,]\d{3})+$/u.test(raw);
    const value = Number(grouped ? raw.replace(/\D/gu, '') : raw.replace(',', '.'));
    const unit = match[2] ?? '';
    return { value: round(value * scaleOf(unit)), percent: PERCENT_WORD.test(unit) };
  });
}

/** Числа словами; соседние десятки и единицы складываются: «двадцать пять» — 25. */
function wordFacts(text: string): QuantityFact[] {
  const words =
    text
      .toLocaleLowerCase('ru')
      .replace(/ё/gu, 'е')
      .match(/\p{L}+/gu) ?? [];
  const facts: QuantityFact[] = [];
  words.forEach((word, index) => {
    const value = Object.hasOwn(WORDS, word) ? WORDS[word]! : undefined;
    if (value === undefined) return;
    const next = words[index + 1] ?? '';
    const unit = Object.hasOwn(WORDS, next) ? WORDS[next]! : 0;
    const scale = scaleOf(next);
    facts.push({ value: round(value * scale), percent: /^(?:процент|percent)/u.test(next) });
    if (value >= 20 && value < 100 && value % 10 === 0 && unit > 0 && unit < 10) {
      facts.push({ value: value + unit, percent: false });
    }
  });
  return facts;
}

export function quantityFacts(text: string): QuantityFact[] {
  return [...digitFacts(text), ...wordFacts(text)];
}

/** Числа текста, которых источники не называют. Число словом, которое слилось в составное, не считается. */
export function unsourcedQuantities(text: string, sources: readonly string[]): QuantityFact[] {
  const joined = sources.join('\n');
  const known = quantityFacts(joined);
  const percents = PERCENT_WORD.test(joined);
  return [...digitFacts(text), ...wordFacts(text)].filter(
    ({ value, percent }) =>
      !known.some(
        (fact) =>
          fact.value === value &&
          (fact.percent === percent || (percent && percents && !fact.percent)),
      ),
  );
}
