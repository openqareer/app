import type { PackageRequest } from './profilePackageRequest';
import { quantityFacts } from './quantityFacts';
import { spansOf } from './shortSpans';

/**
 * Число вместе с тем, что им посчитано: «40 человек» и «40 минут» — разные факты. По единице
 * видно, что именно потеряно.
 */
export interface Measure {
  readonly value: number;
  /** Основы слов после числа; пусто — единица не названа. */
  readonly units: readonly string[];
  readonly said: string;
}

const TIME: readonly (readonly [string, RegExp])[] = [
  ['minute', /^(?:minutes?|минут\p{L}*)$/u],
  ['hour', /^(?:hours?|час(?:а|ов|ы)?)$/u],
  ['day', /^(?:days?|день|дн(?:я|ей|и))$/u],
  ['week', /^(?:weeks?|недел\p{L}*)$/u],
  ['month', /^(?:months?|месяц\p{L}*)$/u],
  ['year', /^(?:years?|год(?:а|у)?|лет)$/u],
];
const TOKEN =
  /\d{1,3}(?:[ \u00a0\u202f,]\d{3})+(?!\d)|\d+(?:[.,]\d+)?|\p{L}+|%|[.;:!?()«»"\n]|,(?=\s)/gu;
const SCALE =
  /^(?:%|процент\p{L}*|percent|тыс\p{L}*|thousand|k|млн|миллион\p{L}*|million|mln|m|млрд|миллиард\p{L}*|billion|bn|b)$/u;
/** Служебные слова: ни единицы, ни дела они не называют. */
export const LINK =
  /^(?:\p{L}{1,2}|для|или|под|при|the|and|for|from|than|with|into|over|per|by|более|менее|больше|меньше)$/u;
const MAX_UNITS = 3;
/** Сколько чисел подряд делят одну единицу: «10, 20 и 30 дней». */
const MAX_CHAINED = 3;
/** Словом до трёх без срока — не факт, а оборот речи: «в одном месте». */
const SMALL = 3;

const isNumber = (token: string): boolean => quantityFacts(token).length > 0;
const unitOf = (word: string): string => {
  const time = TIME.find(([, form]) => form.test(word))?.[0];
  return time ? `time:${time}` : word.slice(0, 5);
};

/** Единица стоит после числа; в «с 10 до 3 дней» и «не 64, а 46 тысяч строк» она общая. */
function unitsAfter(
  tokens: readonly string[],
  from: number,
  chained = MAX_CHAINED,
): readonly string[] {
  let start = from;
  while (tokens[start] === ',' || LINK.test(tokens[start] ?? '')) start += 1;
  const first = tokens[start];
  if (first === undefined) return [];
  if (isNumber(first)) {
    const next = tokens[start + 1] ?? '';
    if (/^(?:%|процент|percent)/u.test(next)) return ['%'];
    if (chained === 0) return [];
    return unitsAfter(tokens, start + (SCALE.test(next) ? 2 : 1), chained - 1);
  }
  // «40 of our engineers», «team of 40, and»: чем посчитано, уже не ясно.
  if (start > from) return [];
  const rest = tokens.slice(start, start + MAX_UNITS);
  const end = rest.findIndex(
    (token) => !/\p{L}/u.test(token) || LINK.test(token) || isNumber(token),
  );
  return rest.slice(0, end < 0 ? MAX_UNITS : end).map(unitOf);
}

export function measuresOf(text: string): Measure[] {
  const flat = text.toLocaleLowerCase('ru').replace(/ё/gu, 'е');
  const tokens = flat.match(TOKEN) ?? [];
  const counted = tokens.flatMap((token, index): Measure[] => {
    if (!isNumber(token)) return [];
    const next = tokens[index + 1] ?? '';
    const scaled = SCALE.test(next);
    const facts = quantityFacts(
      scaled || (/\p{L}/u.test(token) && isNumber(next)) ? `${token} ${next}` : token,
    );
    const units = facts[0]!.percent ? ['%'] : unitsAfter(tokens, index + (scaled ? 2 : 1));
    return [{ value: Math.max(...facts.map(({ value }) => value)), units, said: token }];
  });
  const spans = spansOf(text).map(({ key, said }): Measure => {
    const [value, unit] = key.split(':');
    return { value: Number(value), units: [`time:${unit}`], said };
  });
  return [
    ...counted.filter(
      ({ value, units, said }) =>
        value > SMALL || (/\d/u.test(said) && !units.some((unit) => unit.startsWith('time:'))),
    ),
    ...spans,
  ];
}

const sameUnit = (left: string, right: string): boolean => {
  if (left.startsWith('time:') || right.startsWith('time:')) return left === right;
  const enough = Math.max(3, Math.min(left.length, right.length) - 1);
  return left.slice(0, enough) === right.slice(0, enough);
};
const share = (left: readonly string[], right: readonly string[]): boolean =>
  left.some((unit) => right.some((other) => sameUnit(unit, other)));
/** Назван ли факт: то же число о том же; без единицы хватает числа. */
export const named = ({ value, units }: Measure, among: readonly Measure[]): boolean =>
  among.some(
    (other) =>
      other.value === value &&
      (units.length === 0 || other.units.length === 0 || share(units, other.units)),
  );

/** «Не 64, а 46 тысяч»: тысячи сказаны один раз. */
const scaledTo = (value: number, said: number): boolean =>
  [1, 1e3, 1e6].some((scale) => said * scale === value || value * scale === said);

/**
 * Числа рассказа, о которых спрашивать модель незачем: сказанное до карточки сверяет она сама, а к
 * названному раньше кандидат в дополнении вернулся: «не 64, а 46 тысяч».
 */
export function toldBefore(
  request: PackageRequest,
): (key: string, text: string) => (value: number) => boolean {
  if (!request.card) return () => () => false;
  const added = new Set(request.added);
  const before = request.sentences
    .filter((item) => !added.has(item.key))
    .flatMap((item) => measuresOf(item.text));
  return (key, text) => {
    if (!added.has(key)) return () => true;
    const again = measuresOf(text).filter(({ value, units }) =>
      before.some((old) => scaledTo(old.value, value) && share(units, old.units)),
    );
    return (value) => again.some((measure) => measure.value === value);
  };
}
