/** B811: период учёбы уходит из названия вуза в даты. */

const MONTH =
  '(?:(?:янв|фев|мар|апр|ма[йя]|июн|июл|авг|сен|окт|ноя|дек|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\\p{L}*\\.?\\s+|(?:0?[1-9]|1[0-2])[./])?';
const YEAR = '((?:19|20)\\d\\d)(?:\\s*г\\.)?';
const NOW = '(?:по\\s+)?(?:настоящее\\s+время|н\\.\\s?в\\.|present|now|current)';
const RANGE = new RegExp(
  `\\(?(?:с\\s+)?${MONTH}${YEAR}\\s*(?:[—–-]|по)\\s*(?:${MONTH}${YEAR}|${NOW})\\)?`,
  'iu',
);
/** Один год, отделённый от названия запятой, тире или скобкой: «…, 2026», «2022 — …». */
const YEAR_AFTER = new RegExp(`\\s*[,(—–-]\\s*${MONTH}${YEAR}\\)?$`, 'iu');
const YEAR_BEFORE = new RegExp(`^${MONTH}${YEAR}\\s*[,—–-]\\s*`, 'iu');
const EDGES = /^[\s,;:·|—–-]+|[\s,;:·|—–-]+$/gu;
/** Строка об учёбе короче; на длинной строке из файла поиск периода растёт квадратично. */
const MAX_LINE = 300;

export interface EducationPeriod {
  /** Строка без периода и повисших запятых и тире. */
  readonly text: string;
  readonly found: boolean;
  readonly startDate?: string;
  /** Пусто, когда учёба идёт («по настоящее время»). */
  readonly endDate?: string;
}

export function splitPeriod(value: string): EducationPeriod {
  if (value.length > MAX_LINE) return { text: value, found: false };
  const range = RANGE.exec(value);
  const single = range ? null : (YEAR_AFTER.exec(value) ?? YEAR_BEFORE.exec(value));
  const match = range ?? single;
  if (!match) return { text: value, found: false };
  const text = value.replace(match[0], ' ').replace(/\s+/gu, ' ').replace(EDGES, '');
  return range
    ? { text, found: true, startDate: range[1], endDate: range[2] }
    : { text, found: true, endDate: match[1] };
}
