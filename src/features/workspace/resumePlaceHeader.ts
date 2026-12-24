import { ROLE_WORDS } from './resumeDatedBlocks';

/**
 * B936: when a line can be trusted to be a whole place header. Unmarked bullets look like header
 * lines, so the reader may only stop collecting them when the header proves itself.
 */

export interface PlaceHeader {
  readonly employer: string;
  readonly title: string;
  readonly location?: string;
}

/** The text before a period that closes the line: «Компания — Должность, март 2018 — …». */
const HEADER_BEFORE_SEPARATOR = /^(.*?)\s*[,|·]$/u;
const NOTHING_BUT_BRACKETS = /^\s*(?:\([^()]*\))?\s*$/u;
const LEGAL_FORM_END = /(?<!\p{L})(?:inc|ltd|llc|co|corp|plc|gmbh|s\.a|s\.l)\.$/iu;

/** A unit before the dash is part of the title: the company stands on the line above. */
const UNIT =
  /(?<!\p{L})(?:отдел|департамент|управление|служба|дирекция|цех|сектор|department|division|team|unit)(?!\p{L})/iu;
const LEGAL_ENTITY = /(?<!\p{L})(?:ООО|АО|ПАО|ЗАО|ОАО|ИП|ФГУП|МУП|LLC|Ltd|GmbH|Inc)(?!\p{L})/u;
const QUOTED_NAME = /[«“"][^«»“”"]+[»”"]/u;
const LETTER = /\p{L}/u;

/** ROLE_WORDS with Latin words taken whole: «cto» is not a role inside «Victory». */
function readsAsRole(line: string): boolean {
  return [...line.matchAll(new RegExp(ROLE_WORDS.source, 'giu'))].some(
    ({ 0: word, index }) =>
      /\p{Script=Cyrillic}/u.test(word) ||
      (!LETTER.test(line[index - 1] ?? '') && !LETTER.test(line[index + word.length] ?? '')),
  );
}

/**
 * «Должность» over «Компания»: the top line reads as a role and the bottom one is plainly a company
 * (a legal form or a quoted name). «Молочные Продукты» over «Бухгалтер» keeps the usual order.
 */
export function isTitleOverEmployer(top: string, bottom: string): boolean {
  const isCompany = LEGAL_ENTITY.test(bottom) || QUOTED_NAME.test(bottom);
  return isCompany && !LEGAL_ENTITY.test(top) && readsAsRole(top) && !readsAsRole(bottom);
}

/** «Компания[, город] — Должность»: the employer does not read as a role, the title or city agrees. */
export function namesWholePlace(header: PlaceHeader | null): boolean {
  if (!header || !/^\p{Lu}/u.test(header.title)) return false;
  if (ROLE_WORDS.test(header.employer) || UNIT.test(header.employer)) return false;
  return ROLE_WORDS.test(header.title) || header.location !== undefined;
}

/** A finished sentence belongs to the description of a place, never to the next header. */
export function readsAsSentence(line: string): boolean {
  return /[.;!?]$/u.test(line) && line.split(/\s+/u).length >= 3 && !LEGAL_FORM_END.test(line);
}

/** What precedes the period on its own line, when a dash joins two parts there. */
export function headerBeforePeriod(line: string, period: RegExp): string | undefined {
  const found = /^[•\-*●]/u.test(line) ? null : line.match(period);
  if (!found || !NOTHING_BUT_BRACKETS.test(line.slice(found.index! + found[0].length))) return;
  const head = line.slice(0, found.index).trim().match(HEADER_BEFORE_SEPARATOR)?.[1];
  return head && /\s[—–]\s/u.test(head) ? head : undefined;
}

/**
 * The order is trusted only as «Компания[, город] — Должность»: exactly one dash, a role on the
 * right and none on the left. «Должность — Компания», two roles or no known role stay unread,
 * because «Head of Product — Payments» names no company at all.
 */
export function orderedPlace(
  head: string,
  split: (line: string) => PlaceHeader | null,
): PlaceHeader | null {
  const [left, right, ...more] = head.split(/\s+[—–]\s+/u);
  if (more.length > 0 || !right || ROLE_WORDS.test(left.split(',')[0]) || UNIT.test(left))
    return null;
  if (!ROLE_WORDS.test(right)) return null;
  const header = split(head);
  return header && header.title === right.trim() ? header : null;
}
