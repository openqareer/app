/** Короткие сроки прежнего текста: «in under 3 months». Числа до трёх в общей сверке не считаются. */
const VALUES: Readonly<Record<string, number>> = {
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

function spansOf(text: string): Span[] {
  const words = text
    .toLocaleLowerCase('ru')
    .replace(/ё/gu, 'е')
    .matchAll(/(?<![\p{L}\d.,-])(?=(\p{L}+|\d+)[\s-]+(\p{L}+))/gu);
  return [...words].flatMap(([, value, word]) => {
    const unit = UNITS.find(([, form]) => form.test(word!))?.[0];
    const count = VALUES[value!];
    return unit && count ? [{ key: `${count}:${unit}`, said: `${value} ${word}` }] : [];
  });
}

/** Сроки в две-три единицы, которых в новом тексте не осталось. */
export function lostSpans(previous: string, kept: string): string[] {
  const left = new Set(spansOf(kept).map(({ key }) => key));
  return spansOf(previous)
    .filter(({ key }) => !left.has(key))
    .map(({ said }) => said);
}
