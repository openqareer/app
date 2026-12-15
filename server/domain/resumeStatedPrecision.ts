/**
 * The model answer is held to the precision of the document (B811): it was seen to turn
 * «2009 – 2012» into January 2009 – December 2012 and to drop «(свободно)» after a language.
 */

// A month name or a month number right before the year. It looks only at a short tail: the source is long.
const MONTH_BEFORE =
  /(?:(?<!\p{L})(?:январ|янв|феврал|фев|март|мар|апрел|апр|ма[йя]|июн|июл|август|авг|сентябр|сен|октябр|окт|ноябр|ноя|декабр|дек|january|february|march|april|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[ьяае]?\.?\s*|(?<!\d)\d{1,2}[./])$/iu;
const TAIL = 16;

function monthBefore(source: string, index: number): boolean {
  return MONTH_BEFORE.test(source.slice(Math.max(0, index - TAIL), index));
}

/** «Январь 2009», «01.2009» or «2009-01» anywhere in the document. */
function statesMonthOf(source: string, year: string): boolean {
  if (new RegExp(`(?<!\\d)${year}-(?:0[1-9]|1[0-2])(?!\\d)`, 'u').test(source)) return true;
  return [...source.matchAll(new RegExp(`(?<!\\d)${year}(?!\\d)`, 'gu'))].some((match) =>
    monthBefore(source, match.index),
  );
}

/** The document gives these years as a bare range and never names a month for either. */
function statesBareYears(source: string, from: string, to: string): boolean {
  const range = new RegExp(`(?<![\\d./])${from}\\s*[-–—]\\s*${to}(?![\\d./])`, 'u');
  return range.test(source) && !statesMonthOf(source, from) && !statesMonthOf(source, to);
}

export function statedDates<T extends { startDate?: string; endDate?: string }>(dates: T, source: string): T {
  const from = dates.startDate?.slice(0, 4);
  const to = dates.endDate?.slice(0, 4);
  if (!from || !/^\d{4}$/u.test(from) || !to || !/^\d{4}$/u.test(to)) return dates;
  return statesBareYears(source, from, to) ? { ...dates, startDate: from, endDate: to } : dates;
}

/** «английский» read from «английский (свободно)» keeps the level the document states. */
export function statedLevel(name: string, source: string): string {
  if (name.includes('(') || !/^[\p{L}\s-]+$/u.test(name)) return name;
  const level = new RegExp(`(?<!\\p{L})${name}\\s*\\(([^()\\n]{2,40})\\)`, 'iu').exec(source)?.[1];
  return level ? `${name} (${level.trim()})` : name;
}
