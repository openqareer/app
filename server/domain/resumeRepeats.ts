import { monthIndex } from './resumeMonth';
import type { ResumeAssertion, ResumeDocument, ResumeExperience } from './resumeStudioTypes';

/** Короче этого два пункта совпадают словами случайно. */
const MIN_WORDS = 6;
/** Доля слов более короткого пункта, которые есть и в другом. */
const SAME_SHARE = 0.7;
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
  const shorter = Math.min(left.words.size, right.words.size);
  if (left.numbers !== right.numbers || shorter < MIN_WORDS) return false;
  const shared = [...left.words].filter((word) => right.words.has(word)).length;
  return shared / shorter >= SAME_SHARE;
}

function monthsOf(place: ResumeExperience): readonly [number, number] | null {
  const from = monthIndex(place.startDate?.value);
  const to = place.current?.value ? Infinity : monthIndex(place.endDate?.value);
  return from === null || to === null ? null : [from, to];
}

/** Один факт у двух мест бывает, только когда человек работал там одновременно. */
function atOnce(left: ResumeExperience, right: ResumeExperience): boolean {
  const [one, two] = [monthsOf(left), monthsOf(right)];
  return Boolean(one && two && one[0] <= two[1] && two[0] <= one[1]);
}

export interface RepeatsLeft {
  readonly document: ResumeDocument;
  /** Пункты, чей повтор у более раннего места убран. */
  readonly kept: readonly ResumeAssertion[];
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
      .slice(0, order)
      .filter((fresher) => atOnce(fresher, place))
      .flatMap((fresher) => fresher.bullets)
      .find((item) => sameFact(told.get(item)!, told.get(bullet)!));
  const repeats = new Map(
    document.experience.flatMap((place, order) =>
      place.bullets.flatMap((bullet) => {
        const kept = original(place, order, bullet);
        return kept ? [[bullet, kept] as const] : [];
      }),
    ),
  );
  if (repeats.size === 0) return { document, kept: [] };
  const experience = document.experience.map((place) => ({
    ...place,
    bullets: place.bullets.filter((bullet) => !repeats.has(bullet)),
  }));
  return {
    document: { ...document, experience },
    kept: [...new Set(repeats.values())].filter((bullet) => !repeats.has(bullet)),
  };
}
