import type { PackageLine } from './profilePackage';
import { sourceMark } from './profilePackageContinuity';
import { nameTokens, sameName } from './profilePackageNames';
import type { PackageRequest } from './profilePackageRequest';
import { sentencesOf } from './profilePackageSources';
import { quantityFacts } from './quantityFacts';
import { spansOf } from './shortSpans';
import { stems } from './textStems';

/**
 * Число вместе с тем, что им посчитано: «40 человек» и «40 минут» — разные факты. По единице и делу
 * видно и потерю, и обновление: «релиз за 3 дня» → «релиз за 2 дня».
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
const LINK =
  /^(?:\p{L}{1,2}|для|или|под|при|the|and|for|from|than|with|into|over|per|by|более|менее|больше|меньше)$/u;
const MAX_UNITS = 3;
/** Сколько чисел подряд делят одну единицу: «10, 20 и 30 дней». */
const MAX_CHAINED = 3;
/** Какой доли слов новой строки хватает, чтобы узнать прежнее дело. */
const SAME_DEAL = 0.8;
/** То же, когда названо и прежнее число: одного числа мало, «12 инженеров» бывают в разных делах. */
const SAME_DEAL_BY_NUMBER = 0.34;
/** Числа до трёх без срока — не факт, а оборот речи. */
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
  return [...counted.filter(({ value }) => value > SMALL), ...spans];
}

const sameUnit = (left: string, right: string): boolean => {
  if (left.startsWith('time:') || right.startsWith('time:')) return left === right;
  const enough = Math.max(3, Math.min(left.length, right.length) - 1);
  return left.slice(0, enough) === right.slice(0, enough);
};
const share = (left: readonly string[], right: readonly string[], same = sameUnit): boolean =>
  left.some((unit) => right.some((other) => same(unit, other)));
/** Срок могли назвать и в днях, и в неделях. */
const sameSort = (left: string, right: string): boolean =>
  sameUnit(left.replace(/^time:.*/u, 'time'), right.replace(/^time:.*/u, 'time'));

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

const addedOf = ({ sentences, added = [] }: PackageRequest, own = true) =>
  sentences.filter(({ key }) => added.includes(key) === own).map(({ text }) => text);

/**
 * Числа рассказа, о которых спрашивать модель незачем: сказанное до карточки сверяет она сама, а к
 * названному раньше кандидат в дополнении вернулся: «не 64, а 46 тысяч».
 */
export function toldBefore(
  request: PackageRequest,
): (key: string, text: string) => (value: number) => boolean {
  if (!request.card) return () => () => false;
  const added = new Set(request.added);
  const before = addedOf(request, false).flatMap(measuresOf);
  return (key, text) => {
    if (!added.has(key)) return () => true;
    const again = measuresOf(text).filter(({ value, units }) =>
      before.some((old) => scaledTo(old.value, value) && share(units, old.units)),
    );
    return (value) => again.some((measure) => measure.value === value);
  };
}

const wordsOf = (text: string): string[] => stems(text).filter((stem) => !/\d/u.test(stem));

/** Слова с заглавной внутри фразы: город, магазин, продукт. */
const properNames = (text: string): string[] =>
  [...text.matchAll(/(?<=[\p{L}\d,;:»)"]\s+[«"(]?)\p{Lu}[\p{L}\d&+#-]*/gu)].map(([word]) => word);

/** В Казани и в Перми — разные дела, какими бы словами о них ни сказали. */
function otherNames(left: string, right: string): boolean {
  const [a, b] = [properNames(left), properNames(right)];
  const extra = (own: readonly string[], other: readonly string[]) =>
    own.some((name) => !other.some((known) => sameName(known, name)));
  return extra(a, b) && extra(b, a);
}

/** Новое предложение говорит о том же деле, что и прежнее. */
function sameDeal(
  next: string,
  old: string,
  oldMeasure: Measure,
  told: readonly number[],
): boolean {
  if (otherNames(next, old)) return false;
  const [now, before] = [measuresOf(next), measuresOf(old)];
  const counted = now.flatMap(({ units }) => units);
  const known = wordsOf(old);
  const words = wordsOf(next).filter((word) => !share([unitOf(word)], counted));
  const same = words.filter((word) => known.includes(word)).length;
  if (same === 0) return false;
  const byNumber =
    told.some((said) => scaledTo(oldMeasure.value, said)) ||
    now.some((measure) => measure.units.length > 0 && named(measure, before));
  return same / words.length >= (byNumber ? SAME_DEAL_BY_NUMBER : SAME_DEAL);
}

/**
 * Обновлён ли факт прежнего предложения: новая строка стоит на дополнении, говорит о том же деле и
 * называет для той же единицы другое число.
 */
export function updated(
  request: PackageRequest,
  old: string,
  measure: Measure,
  lines: readonly PackageLine[],
): PackageLine | undefined {
  const added = addedOf(request);
  if (measure.units.length === 0) return undefined;
  return lines.find((line) => {
    const cited = added.filter((text) => line.source?.includes(sourceMark(text)));
    if (cited.length === 0) return false;
    const told = cited.flatMap((text) => quantityFacts(text).map(({ value }) => value));
    return sentencesOf(line.text).some((next) => {
      const now = measuresOf(next);
      return (
        !named(measure, now) &&
        now.some(({ units }) => share(units, measure.units, sameSort)) &&
        sameDeal(next, old, measure, told)
      );
    });
  });
}

/** Навык и «О себе» ссылаются и на саму отмену, новым фактом она от этого не становится. */
const FACT: ReadonlySet<string> = new Set(['result', 'project', 'place', 'teamSize', 'wish']);

/** «Обучение» и «обучил» — одна тема: длинные слова сравниваются по четырём буквам. */
const topicsOf = (text: string): string[] =>
  wordsOf(text)
    .filter((stem) => stem.length >= 5)
    .map((stem) => stem.slice(0, 4));

/**
 * «Забудь про сокращение релиза»: прежней строки в ответе уже нет, а реплика о том же деле не дала ни
 * одной правки и нового числа не назвала.
 */
export function withdrawn(
  request: PackageRequest,
  old: PackageLine,
  lines: readonly PackageLine[],
): boolean {
  const told = addedOf(request, false).filter((text) => old.source?.includes(sourceMark(text)));
  const before = told.flatMap(measuresOf);
  const topics = told.flatMap(topicsOf);
  // Прежняя строка слово в слово новостью не стала, даже если модель сослалась в ней на реплику.
  const known = new Set(request.card?.map(({ line }) => line.text));
  const fresh = lines.filter(({ kind, text }) => FACT.has(kind) && !known.has(text));
  return addedOf(request).some(
    (said) =>
      !fresh.some((line) => line.source?.includes(sourceMark(said))) &&
      measuresOf(said).every((measure) => named(measure, before)) &&
      topicsOf(said).some((topic) => topics.includes(topic)),
  );
}

/** Предложения с числом или названием из дополнения, которых в прежнем тексте нет. */
export function newsIn(request: PackageRequest, text: string, old: string): string[] {
  const added = addedOf(request).join('\n');
  const [told, names] = [quantityFacts(added).map(({ value }) => value), nameTokens(added)];
  const [known, knownNames] = [measuresOf(old), nameTokens(old)];
  const has = (list: readonly string[], name: string) => list.some((one) => sameName(one, name));
  return sentencesOf(text).filter(
    (said) =>
      !old.includes(said) &&
      (measuresOf(said).some(
        (one) => !named(one, known) && told.some((value) => scaledTo(one.value, value)),
      ) ||
        nameTokens(said).some((name) => has(names, name) && !has(knownNames, name))),
  );
}
