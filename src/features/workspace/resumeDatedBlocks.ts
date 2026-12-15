import { ROLE_TITLE_WORDS } from './resumeParserConstants';
import { cleanPeriodDates } from './resumeParserDates';
import type { ParsedResumeExperience } from './resumeParserTypes';

/**
 * B811: a resume whose places open with the period. The period stands on a line of its own (or
 * opens the line), the employer follows, then the role, then the bullets; several roles may hang
 * under one employer. The hh.ru and LinkedIn readers below put the employer before the dates, so
 * this layout got every neighbour's name. Returns `null` when the text is not laid out this way,
 * and the caller reads it as before.
 */

const MONTH = '(?:[A-Za-zА-Яа-яЁё]+\\.?\\s+)?';
const YEAR = '(?:19|20)\\d\\d';
const END = `(?:(?:по\\s+)?(?:настоящее\\s+время|наст\\.?\\s*время)|present|current|${MONTH}${YEAR})`;
const PERIOD = `${MONTH}${YEAR}\\s*[—–-]\\s*${END}`;
const PERIOD_ONLY = new RegExp(`^(${PERIOD})$`, 'iu');
const PERIOD_PREFIX = new RegExp(`^(${PERIOD})\\s+(?![—–-]\\s)(\\S.*)$`, 'iu');

const ROLE_WORDS = new RegExp(
  `${ROLE_TITLE_WORDS.source}|глава|заместител|преподавател|консультант|президент|основател|эксперт|координатор|тренер|ассистент|помощник|стажёр|стажер|intern|president|chief|principal|partner|coordinator|trainer|assistant|expert|teacher`,
  'iu',
);
const ITEM = /^(?:[•●·▪■*+]|-\s)\s*(.*)$/u;
const ACHIEVEMENT =
  /\d+%|\d+x|вырос|увелич|сократ|запуст|достиг|growth|increas|reduc|built|launched|scaled/iu;
/** Inline text past this length is a sentence about the years, not the name of a role. */
const MAX_INLINE_TITLE = 120;

interface Block {
  readonly period: string;
  readonly inline?: string;
  readonly lines: readonly string[];
}

interface Group {
  readonly employer: string;
  readonly from: number;
  readonly to: number;
}

function periodOf(line: string): { period: string; inline?: string } | null {
  const only = line.match(PERIOD_ONLY);
  if (only) return { period: only[1] };
  const prefixed = line.match(PERIOD_PREFIX);
  return prefixed ? { period: prefixed[1], inline: prefixed[2].trim() } : null;
}

function toBlocks(lines: readonly string[]): Block[] {
  const blocks: Array<{ period: string; inline?: string; lines: string[] }> = [];
  for (const line of lines) {
    const found = periodOf(line);
    if (found) blocks.push({ ...found, lines: [] });
    else if (blocks.length > 0) blocks[blocks.length - 1].lines.push(line);
  }
  return blocks;
}

const tidy = (text: string): string =>
  text
    .replace(/\s*[-–—]\s*$/u, '')
    .replace(/\.\s*$/u, '')
    .trim();

/** A line that goes on in lower case, or after a comma or a dash, is one logical line. */
function logicalLines(lines: readonly string[]): string[] {
  return lines.reduce<string[]>((joined, line) => {
    const last = joined[joined.length - 1];
    if (last !== undefined && (/^[a-zа-яё(]/u.test(line) || /[,\-–—(]$/u.test(last))) {
      return [...joined.slice(0, -1), `${last} ${line}`];
    }
    return [...joined, line];
  }, []);
}

const SENIORITY = /^(?:senior|junior|middle|lead|principal|старший|младший|ведущий|главный)\b/iu;

function splitInline(inline: string): { employer?: string; title: string } {
  const match = ROLE_WORDS.exec(inline);
  if (!match || SENIORITY.test(inline)) return { title: tidy(inline) };
  const at = match.index;
  const before = inline.slice(0, at).trim();
  const wordStart = at === 0 || /\s/u.test(inline[at - 1]);
  const continues = /\s\S/u.test(inline.slice(at));
  if (!wordStart || !continues || before === '' || before.length > 70)
    return { title: tidy(inline) };
  return { employer: tidy(before), title: tidy(inline.slice(at)) };
}

/** The title is the last sentence of the header that reads as a role; what precedes is a blurb. */
function splitTitle(lines: readonly string[]): { title: string; blurb: string[] } {
  const sentences = lines.flatMap((line) => line.split(/(?<=[.!?])\s+(?=[A-ZА-ЯЁ])/u));
  let at = sentences.length - 1;
  for (let index = sentences.length - 1; index >= 0; index -= 1) {
    if (ROLE_WORDS.test(sentences[index])) {
      at = index;
      break;
    }
  }
  return { title: tidy(sentences[at]), blurb: sentences.slice(0, at) };
}

function readItems(lines: readonly string[]): { duties: string[]; achievements: string[] } {
  const duties: string[] = [];
  const achievements: string[] = [];
  let achieving = false;
  for (const line of lines) {
    if (/^достижения:?$/iu.test(line)) {
      achieving = true;
      continue;
    }
    const item = line.match(ITEM)?.[1].trim() ?? line;
    const stated = item.match(/^достижения:\s*(.+)$/iu)?.[1];
    if (stated) {
      achievements.push(stated.trim());
    } else if (item) {
      (achieving || ACHIEVEMENT.test(item) ? achievements : duties).push(item);
    }
  }
  return { duties, achievements };
}

interface Span {
  readonly from: number;
  readonly to: number;
}

function years(range: { start?: string; end?: string; current: boolean }): Span {
  const year = (value?: string) => Number(value?.match(/\d{4}/u)?.[0] ?? NaN);
  return { from: year(range.start), to: range.current ? Infinity : year(range.end) };
}

function insideGroup(group: Group | null, span: Span): boolean {
  return group !== null && span.from >= group.from && span.to <= group.to;
}

function headerOf(block: Block): { head: string[]; items: string[] } {
  const firstItem = block.lines.findIndex(
    (line) => ITEM.test(line) || /^достижения:?$/iu.test(line),
  );
  const split = firstItem < 0 ? block.lines.length : firstItem;
  return { head: [...block.lines.slice(0, split)], items: [...block.lines.slice(split)] };
}

interface Head {
  readonly employer: string;
  readonly title: string;
  readonly blurb: string[];
}

/** What the lines between the period and the bullets say: the employer, the role and a blurb. */
function readHead(block: Block, head: readonly string[], group: Group | null, span: Span): Head {
  // A sentence wrapped onto the next line is one sentence, whatever its first line weighs.
  const wraps =
    block.inline !== undefined &&
    head.length > 0 &&
    (/^[a-zа-яё(]/u.test(head[0]) || /[,\-–—(]$/u.test(block.inline));
  const inline = wraps ? `${block.inline} ${head[0]}` : block.inline;
  const logical = logicalLines(wraps ? head.slice(1) : head);
  if (inline === undefined) {
    if (logical.length === 0) return { employer: '', title: '', blurb: [] };
    const named = logical.length > 1 ? splitTitle(logical.slice(1)) : { title: '', blurb: [] };
    return { employer: tidy(logical[0]), ...named };
  }
  if (inline.length > MAX_INLINE_TITLE)
    return { employer: '', title: '', blurb: [inline, ...logical] };
  const split = splitInline(inline);
  if (split.employer === undefined && !ROLE_WORDS.test(inline)) {
    const named = logical.length > 0 ? splitTitle(logical) : { title: '', blurb: [] };
    return { employer: tidy(inline), ...named };
  }
  const employer = split.employer ?? (insideGroup(group, span) ? (group?.employer ?? '') : '');
  return { employer, title: split.title, blurb: logical };
}

/** A line with the employer alone, over roles that follow inside its years, names them all. */
function opensGroup(
  head: Head,
  items: readonly string[],
  span: Span,
  next: Block | undefined,
): boolean {
  if (head.employer === '' || head.title !== '' || items.length > 0 || next?.inline === undefined)
    return false;
  const nextSpan = years(cleanPeriodDates(next.period));
  return ROLE_WORDS.test(next.inline) && nextSpan.from >= span.from && nextSpan.to <= span.to;
}

export function readDatedBlocks(lines: readonly string[]): ParsedResumeExperience[] | null {
  if (!lines[0] || !periodOf(lines[0]) || !lines.some((line) => PERIOD_ONLY.test(line)))
    return null;
  const blocks = toBlocks(lines);
  const results: ParsedResumeExperience[] = [];
  let group: Group | null = null;

  blocks.forEach((block, index) => {
    const range = cleanPeriodDates(block.period);
    const span = years(range);
    const { head, items } = headerOf(block);
    const header = readHead(block, head, group, span);
    if (opensGroup(header, items, span, blocks[index + 1])) {
      group = { employer: header.employer, ...span };
      return;
    }
    if (!insideGroup(group, span)) group = null;
    const { duties, achievements } = readItems(items);
    results.push({
      title: header.title,
      employer: header.employer,
      startDate: range.start,
      endDate: range.end,
      current: range.current,
      responsibilities: [...header.blurb, ...duties],
      achievements,
    });
  });

  return results.length > 0 ? results : null;
}
