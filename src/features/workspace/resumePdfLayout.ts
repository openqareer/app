/**
 * B811: repairs of the line layout a PDF reader hands over. pdf.js puts a list marker on a line of
 * its own, wraps a long item onto the next lines and breaks a word in two; the heuristics below
 * this step read one line as one fact. Only layout is repaired: no word is added, dropped or
 * reordered.
 */

const LONE_MARKER = /^[•●·▪■]$/u;
/** A year, a «месяц год» or a period: the line opens a dated block and never continues an item. */
const OPENS_PERIOD = /^(?:[A-Za-zА-Яа-яЁё]+\s+)?(?:19|20)\d\d\s*(?:[—–-]|$)/u;
const OPENS_ITEM = /^(?:[•●·▪■*+]|-\s)/u;
/** A line that ends with a colon on its own is a label («Достижения:»), not a part of an item. */
const LABEL_LINE = /^[A-Za-zА-Яа-яЁё ]{3,40}:$/u;
const MAX_WRAPPED_LINES = 6;

function endsItem(line: string, next: string | undefined): boolean {
  if (next === undefined) return true;
  return (
    LONE_MARKER.test(next) ||
    OPENS_ITEM.test(next) ||
    OPENS_PERIOD.test(next) ||
    LABEL_LINE.test(next) ||
    isHeadingLine(next)
  );
}

/** A heading of a section: capital letters, a colon at the end, no sentence. */
function isHeadingLine(line: string): boolean {
  return /^[A-ZА-ЯЁ][A-ZА-ЯЁ\s,.\-—]{2,60}\s?:?$/u.test(line) && line === line.toUpperCase();
}

/**
 * «•» alone on a line, then the item over one or more lines, becomes «- item» on one line. A line
 * is the end of the item when the next one is another marker, a period, a label or a heading.
 */
export function joinLoneMarkerItems(text: string): string {
  const lines = text.split('\n');
  if (!lines.some((line) => LONE_MARKER.test(line.trim()))) return text;
  const out: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!LONE_MARKER.test(line)) {
      out.push(lines[index]);
      continue;
    }
    const item: string[] = [];
    let cursor = index + 1;
    while (cursor < lines.length && item.length < MAX_WRAPPED_LINES) {
      const current = lines[cursor].trim();
      if (!current) break;
      item.push(current);
      cursor += 1;
      if (endsItem(current, lines[cursor]?.trim())) break;
    }
    if (item.length > 0) out.push(`- ${item.join(' ')}`);
    index = cursor - 1;
  }
  return out.join('\n');
}

/**
 * A comma at the end of a line goes on in the next one: «London,» + «UK, Jan». A line that opens a
 * list item, a period or a heading is never joined, nor is a line that follows a bullet list item
 * of its own (the item may be one more bullet).
 */
export function joinCommaWraps(text: string): string {
  const lines = text.split('\n');
  const out: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    let line = lines[index];
    while (
      /[A-Za-zА-Яа-яЁё]\s*,$/u.test(line.trim()) &&
      index + 1 < lines.length &&
      lines[index + 1].trim() &&
      !OPENS_ITEM.test(lines[index + 1].trim()) &&
      !OPENS_PERIOD.test(lines[index + 1].trim()) &&
      !isHeadingLine(lines[index + 1].trim())
    ) {
      line = `${line.trimEnd()} ${lines[index + 1].trim()}`;
      index += 1;
    }
    out.push(line);
  }
  return out.join('\n');
}

/**
 * pdf.js sometimes cuts the last letter of a long Latin word into a token of its own:
 * «Corporat e». Joined only for a lower-case single letter after a Latin word of six letters or
 * more, and never for «a» or «i», which are words. In Spanish, Portuguese and Italian
 * text «e», «o», «u» and «y» are words too: «multas e juros» stays as written (B919).
 */
const ROMANCE_TEXT =
  /\p{L}(?:ção|ções|ción|ciones|zione)(?!\p{L})|(?<![\p{L}.@])(?:para|não|com|los|las|della)(?!\p{L})/u;

export function joinCutLetters(text: string): string {
  const conjunctions = ROMANCE_TEXT.test(text) ? 'eouy' : '';
  return text.replace(
    /(?<![\p{L}])([A-Za-z]{6,})[^\S\n]([bcdefghjklmnpqrstuvwxyz])(?![\p{L}\d'’-])/gu,
    (match, word: string, letter: string) =>
      conjunctions.includes(letter) ? match : `${word}${letter}`,
  );
}

export function repairPdfLayout(text: string): string {
  return joinCutLetters(joinCommaWraps(joinLoneMarkerItems(text)));
}
