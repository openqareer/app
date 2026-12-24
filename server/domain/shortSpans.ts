/** Короткие сроки прежнего текста: «in under 3 months», «за неделю». Числа до трёх в общей сверке не считаются. */
const VALUES: Readonly<Record<string, number>> = {
  ...{ '1': 1, one: 1, один: 1, одна: 1, одну: 1, одной: 1, одного: 1 },
  ...{ '2': 2, two: 2, два: 2, две: 2, двух: 2 },
  ...{ '3': 3, three: 3, три: 3, трех: 3 },
};
const UNITS: readonly (readonly [string, RegExp])[] = [
  ['day', /^(?:days?|день|дн(?:я|ей))$/u],
  ['week', /^(?:weeks?|недел\p{L}*)$/u],
  ['month', /^(?:months?|месяц\p{L}*)$/u],
  ['year', /^(?:years?|год(?:а|у)?|лет)$/u],
];

interface Span {
  readonly key: string;
  readonly said: string;
}

/** «За неделю», «within a week», «a week after»; «three a day» и «раз в неделю» — это частота. */
const SINGLE_UNIT =
  /(?<!\p{L})(?:(?:within|in|under)\s+an?\s+(\p{L}+)|(?:за|через|спустя)\s+(\p{L}+)|an?\s+(\p{L}+)\s+(?:after|later))(?!\p{L})/gu;
const PLURAL = /(?:days|weeks|months|years|дни|недели|месяцы|годы)$/u;

function singleSpans(flat: string): Span[] {
  return [...flat.matchAll(SINGLE_UNIT)].flatMap(([said, ...words]) => {
    const word = words.find(Boolean)!;
    const unit = UNITS.find(([, form]) => form.test(word))?.[0];
    return unit && !PLURAL.test(word) ? [{ key: `1:${unit}`, said }] : [];
  });
}

export function spansOf(text: string): Span[] {
  const flat = text.toLocaleLowerCase('ru').replace(/ё/gu, 'е');
  const words = flat.matchAll(/(?<![\p{L}\d.,-])(?=(\p{L}+|\d+)[\s-]+(\p{L}+))/gu);
  const counted = [...words].flatMap(([, value, word]) => {
    const unit = UNITS.find(([, form]) => form.test(word!))?.[0];
    const count = VALUES[value!];
    return unit && count ? [{ key: `${count}:${unit}`, said: `${value} ${word}` }] : [];
  });
  return [...counted, ...singleSpans(flat)];
}

/** «500 заявок за месяц» и «500 заявок в месяц» — одно и то же. */
const RATE = /(?<!\p{L})(?:в|per|an?|each|every|кажд\p{L}+)\s+(\p{L}+)/gu;

const ratesOf = (text: string): string[] =>
  [...text.toLocaleLowerCase('ru').matchAll(RATE)].flatMap(([, word]) =>
    UNITS.filter(([, form]) => form.test(word!)).map(([unit]) => `1:${unit}`),
  );

/** Сроки в одну-три единицы, которых в новом тексте не осталось. */
export function lostSpans(previous: string, kept: string): string[] {
  const left = new Set([...spansOf(kept).map(({ key }) => key), ...ratesOf(kept)]);
  return spansOf(previous)
    .filter(({ key }) => !left.has(key))
    .map(({ said }) => said);
}
