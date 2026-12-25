import { monthIndex } from './resumeMonth';
import type { ResumeAssertion, ResumeDocument, ResumeExperience } from './resumeStudioTypes';

/** Короче этого два пункта совпадают словами случайно. */
const MIN_WORDS = 10;
/** Доля слов более длинного пункта, которые есть и в другом. */
const SAME_SHARE = 0.8;
/** Общее число узнаёт факт, только когда оно редкое: «900», а не «3». */
const MARK_DIGITS = 3;
/** Начало слова: «designer» и «design», «руководил» и «руководила» — одно и то же. */
const STEM_CHARS = 5;
const MIN_WORD_CHARS = 4;

interface Told {
  readonly words: ReadonlySet<string>;
  readonly numbers: string;
}

function toldIn(text: string): Told {
  const parts =
    text
      .normalize('NFKC')
      .toLowerCase()
      .match(/\p{L}+|\d+(?:[.,]\d+)*/gu) ?? [];
  const numbers = parts.filter((part) => /^\d/u.test(part));
  const words = parts.filter((part) => !/^\d/u.test(part) && part.length >= MIN_WORD_CHARS);
  return {
    words: new Set(words.map((word) => word.slice(0, STEM_CHARS))),
    numbers: [...new Set(numbers)].sort().join(' '),
  };
}

function sameFact(left: Told, right: Told): boolean {
  const longer = Math.max(left.words.size, right.words.size);
  const isMarked = left.numbers.split(' ').some((number) => number.length >= MARK_DIGITS);
  if (!isMarked || left.numbers !== right.numbers || longer < MIN_WORDS) return false;
  const shared = [...left.words].filter((word) => right.words.has(word)).length;
  return shared / longer >= SAME_SHARE;
}

function monthsOf(place: ResumeExperience): readonly [number, number] | null {
  const from = monthIndex(place.startDate?.value);
  const to = place.current?.value ? Infinity : monthIndex(place.endDate?.value);
  return from === null || to === null ? null : [from, to];
}

/** Один факт у двух мест бывает, только когда человек работал там одновременно. */
function atOnce(left: ResumeExperience, right: ResumeExperience): boolean {
  const [one, two] = [monthsOf(left), monthsOf(right)];
  return Boolean(one && two && one[0] < two[1] && two[0] < one[1]);
}

/** Начато позже; начаты вместе — то, что стоит в профиле выше. */
function isFresher(one: ResumeExperience, two: ResumeExperience, isAbove: boolean): boolean {
  const [from, other] = [monthIndex(one.startDate?.value), monthIndex(two.startDate?.value)];
  if (from === null || other === null) return false;
  return from === other ? isAbove : from > other;
}

export interface Repeat {
  readonly gone: ResumeAssertion;
  readonly kept: ResumeAssertion;
}

export interface RepeatsLeft {
  readonly document: ResumeDocument;
  readonly repeats: readonly Repeat[];
}

/** B964: факт, записанный у двух параллельных мест, остаётся один раз, у более свежего места. */
export function withoutRepeats(document: ResumeDocument): RepeatsLeft {
  const told = new Map(
    document.experience.flatMap((place) =>
      place.bullets.map((bullet) => [bullet, toldIn(bullet.value)] as const),
    ),
  );
  const original = (place: ResumeExperience, order: number, bullet: ResumeAssertion) =>
    document.experience
      .filter((other, at) => atOnce(other, place) && isFresher(other, place, at < order))
      .flatMap((fresher) => fresher.bullets)
      .find((item) => sameFact(told.get(item)!, told.get(bullet)!));
  const found = new Map(
    document.experience.flatMap((place, order) =>
      place.bullets.flatMap((bullet) => {
        const kept = original(place, order, bullet);
        return kept ? [[bullet, kept] as const] : [];
      }),
    ),
  );
  const last = (bullet: ResumeAssertion): ResumeAssertion => {
    const kept = found.get(bullet);
    return kept ? last(kept) : bullet;
  };
  if (found.size === 0) return { document, repeats: [] };
  const experience = document.experience.map((place) => ({
    ...place,
    bullets: place.bullets.filter((bullet) => !found.has(bullet)),
  }));
  return {
    document: { ...document, experience },
    repeats: [...found].map(([gone, kept]) => ({ gone, kept: last(kept) })),
  };
}
