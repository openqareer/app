import { createHash } from 'node:crypto';

const normalizeOnce = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * B702 (prod 16.12, 2.4 s of a 20 s profile): the matcher normalizes the candidate's skills again
 * for every vacancy. Short texts are remembered, least recently used out first, so the skills
 * stay while vacancy titles come and go; a description is never kept.
 */
export const NORMALIZED_MEMO_MAX = 2_048;
export const NORMALIZED_MEMO_TEXT_MAX = 120;
const normalizedMemo = new Map<string, string>();

export const normalizedTextMemoSize = (): number => normalizedMemo.size;
export const normalizedTextMemoHolds = (text: string): boolean => normalizedMemo.has(text);

export function normalizeTextForComparison(text: string): string {
  if (text.length >= NORMALIZED_MEMO_TEXT_MAX) return normalizeOnce(text);
  const known = normalizedMemo.get(text);
  if (known !== undefined) {
    normalizedMemo.delete(text);
    normalizedMemo.set(text, known);
    return known;
  }
  const value = normalizeOnce(text);
  if (normalizedMemo.size >= NORMALIZED_MEMO_MAX) {
    normalizedMemo.delete(normalizedMemo.keys().next().value as string);
  }
  normalizedMemo.set(text, value);
  return value;
}

export function calculateVacancyFingerprint(input: {
  title: string;
  company: string;
  description: string;
  location?: string;
  salaryFrom?: number;
  salaryTo?: number;
  currency?: string;
}): string {
  const normTitle = normalizeTextForComparison(input.title);
  const normCompany = normalizeTextForComparison(input.company);
  const normDesc = normalizeTextForComparison(input.description).slice(0, 1000);
  const normLoc = normalizeTextForComparison(input.location ?? '');
  const salaryPart = `${input.salaryFrom ?? ''}-${input.salaryTo ?? ''}-${input.currency ?? ''}`;

  const payload = `${normTitle}|${normCompany}|${normLoc}|${salaryPart}|${normDesc}`;
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}
