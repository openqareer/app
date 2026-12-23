import { quantityFacts } from './quantityFacts';

/** «за пять месяцев», «in 3 years», «в течение полутора лет»: срок, за который получен результат. */
const SPAN =
  /(?<![\p{L}\d])((?:за|в течение|in|over|within|during)\s+(?:последни[ехй]\s+|первы[ехй]\s+|the\s+(?:last|first|past)\s+|(?:менее чем|меньше чем|under|less than)\s+)?)((?:\d+(?:[.,]\d+)?|\p{L}+)[-\s]+(?:(?:с\s+половиной|and\s+a\s+half)\s+)?)?(месяц(?:ев|а)?|мес\.?|months?|год(?:а)?|лет|years?|полгода)(?![\p{L}])/giu;
const MONTHS_IN_YEAR = 12;
/** «За год» у места на 11 месяцев — округление, а не противоречие. */
const TOLERANCE_MONTHS = 2;
/** «Архив за 10 лет», «10 years of records» — о самих данных, а не о сроке работы. */
const DATA_BEFORE =
  /(?:архив|данны|истори|отч[её]т|запис|статистик|документ|анализ|бюджет|прогноз|выгрузк|выборк|показател|свёл|свел|records|data|history|archive|reports|analy[sz]|budget|forecast|figures|statements)\p{L}*(?:\s+(?!(?:и|and)\s)[\p{L}\d-]+){0,3}\s+$/iu;
/** «В течение 5 лет» и «within 3 years» говорят о работе, данные бывают «за» и «over». */
const WORK_SPAN = /^(?:в течение|in|within|during)\s/iu;
/** «Улучшил данные за два года» — уже срок работы: слово о переменах сильнее слова о данных. */
const CHANGE =
  /(?<!\p{L})(?:увелич|вырос|вырас|рост(?!\p{L})|удво|утро|сниз|сократ|улучш|повыс|вывел|ускор|удешев|подня|doubl|tripl|gr[eo]w|increas|reduc|cut(?!\p{L})|improv|rais|boost|lower|scaled)/iu;
const HALF = /с\s+половиной|and\s+a\s+half/iu;
const OF_AFTER = /^\s+of(?![\p{L}])/iu;
/** «За 2025 год» — дата, а не срок. */
const LONGEST_SPAN = 60;

interface Span {
  readonly said: string;
  readonly months: number;
}

export interface PlaceDates {
  readonly startDate?: string | undefined;
  readonly endDate?: string | undefined;
}

function spanMonths(amount: string | undefined, unit: string): number {
  if (/^полгода$/iu.test(unit)) return MONTHS_IN_YEAR / 2;
  const inYear = /^(?:год|лет|year)/iu.test(unit) ? MONTHS_IN_YEAR : 1;
  if (!amount) return inYear;
  const whole = quantityFacts(amount.replace(HALF, ' ').replace(/-/gu, ' '))[0]?.value ?? 0;
  const count = whole > 0 && HALF.test(amount) ? whole + 0.5 : whole;
  return count > LONGEST_SPAN ? 0 : count * inYear;
}

const spansOf = (text: string): Span[] =>
  [...text.matchAll(SPAN)].flatMap(({ 0: said, 2: amount, 3: unit, index }) => {
    const clause = text.slice(0, index).split(/[.,;!?\n]\s/u).at(-1)!;
    const aboutData =
      (!WORK_SPAN.test(said) && DATA_BEFORE.test(clause) && !CHANGE.test(clause)) ||
      OF_AFTER.test(text.slice(index + said.length));
    return aboutData ? [] : [{ said: said.trim(), months: spanMonths(amount, unit!) }];
  });

function monthIndex(date: string, monthless: number): number {
  const [year, month] = date.split('-').map(Number);
  return year! * MONTHS_IN_YEAR + (month ? month - 1 : monthless);
}

/**
 * Срок результата длиннее самого места: «вырос вдвое за два года» у места, которому полгода.
 * Возвращает срок так, как он назван; нет начала места — сравнивать не с чем.
 */
export function longerThanPlace(text: string, place: PlaceDates, today: string): string | null {
  if (!/^\d{4}/u.test(place.startDate ?? '')) return null;
  const end = /^\d{4}/u.test(place.endDate ?? '') ? place.endDate! : today.slice(0, 7);
  const lasted = monthIndex(end, MONTHS_IN_YEAR - 1) - monthIndex(place.startDate!, 0) + 1;
  return spansOf(text).find(({ months }) => months > lasted + TOLERANCE_MONTHS)?.said ?? null;
}
