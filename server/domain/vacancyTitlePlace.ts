import { areaNamed, areasIn } from '../vacancies/placeNames';

/**
 * B922: откуда нанимают по названию удалённой вакансии: «AI Solutions Director - Canada»,
 * «Practice Director - Remote US Only». Страна внутри должности («US Market Expansion») — не место.
 */
const SEGMENTS = /[,;:|()[\]–—]|\s-+|-+\s/u;
const LIST = /[/&+]|(?<!\p{L})(?:and|or|и|или)(?!\p{L})/iu;
/** Рядом с этим словом страна — условие, даже когда в куске есть что-то ещё. */
const CONDITION = /(?<!\p{L})(?:remote(?:ly)?|only|based|удал[её]нн?\p{L}*|только)(?!\p{L})/iu;
const FILLER =
  /(?<!\p{L})(?:remote(?:ly)?|only|based|full-time|part-time|contract|the|residents?|candidates?|удал[её]нн?\p{L}*|только)(?!\p{L})/giu;

const CYRILLIC = /\p{Script=Cyrillic}/u;

function segmentAreas(segment: string, isPlainName: boolean): readonly string[] {
  if (CONDITION.test(segment)) return areasIn(` ${segment} `);
  if (!isPlainName) return [];
  const names = segment.split(LIST).map((part) => areaNamed(part.replace(FILLER, ' ').trim()));
  return names.every((name) => name !== null) ? names : [];
}

/**
 * Страны из названия; подходит любая из названных. Пусто — название о месте не говорит. В русском
 * названии голая страна — рынок («Менеджер по ВЭД (Китай)»): нужно слово «удалённо» или «только».
 */
export function titleAreas(title: string): readonly string[] {
  const isPlainName = !CYRILLIC.test(title) || CONDITION.test(title);
  const parts = title.split(SEGMENTS).filter((part) => part.trim());
  return [...new Set(parts.flatMap((part) => segmentAreas(part, isPlainName)))];
}
