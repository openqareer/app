import type { ParsedResume } from '../../src/features/workspace/resumeParserTypes';
import { matchKey, saysPhrase, stateDate, type SourceText } from './resumeGroundingText';

/**
 * B811: the sentences of a resume (bullets, «О себе», recommendations) are the candidate's own
 * words. The model may only pass them on: a sentence the text does not say, with a number the text
 * does not have, or from the lines of another place, is not a fact of the profile.
 */

const spanKey = (source: SourceText, span: string): SourceText => ({ ...source, key: matchKey(span) });

/** A bullet the text says (line breaks and signs aside), inside the lines of its place when they are known. */
function saysBullet(source: SourceText, bullet: string, span: string): boolean {
  return saysPhrase(source, bullet) && (span === '' || saysPhrase(spanKey(source, span), bullet));
}

/** The bullets the text says; when none is left, the bullets the rules read. */
export function groundedBullets(
  source: SourceText,
  model: readonly string[],
  rules: readonly string[],
  span: string,
): string[] {
  const kept = model.filter((bullet) => saysBullet(source, bullet, span));
  return kept.length > 0 ? kept : [...rules];
}

/** «О себе»: the lines the text says; nothing of it said — the rules' own. */
export function groundedAbout(source: SourceText, model: string | undefined, rules: string | undefined): string | undefined {
  if (!model) return rules;
  if (saysPhrase(source, model)) return model;
  const lines = model
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && saysPhrase(source, line));
  return lines.length > 0 ? lines.join('\n') : rules;
}

const said = (source: SourceText, value: string | undefined): string | undefined =>
  saysPhrase(source, value) ? value?.trim() : undefined;

export function groundedAdditional(
  source: SourceText,
  model: ParsedResume['additional'],
  rules: ParsedResume['additional'],
): ParsedResume['additional'] {
  if (!model) return rules;
  const pick = (key: 'citizenship' | 'workSchedule' | 'relocation' | 'driversLicense') =>
    said(source, model[key]) ?? rules?.[key];
  return {
    citizenship: pick('citizenship'),
    workSchedule: pick('workSchedule'),
    relocation: pick('relocation'),
    driversLicense: pick('driversLicense'),
  };
}

export function groundedRecommendations(
  source: SourceText,
  model: ParsedResume['recommendations'],
  rules: ParsedResume['recommendations'],
): ParsedResume['recommendations'] {
  const kept = model
    .map((entry) => ({
      ...entry,
      recommender: said(source, entry.recommender),
      organization: said(source, entry.organization),
      position: said(source, entry.position),
      text: said(source, entry.text),
      contact: said(source, entry.contact),
    }))
    .filter((entry) => entry.recommender || entry.organization || entry.text);
  return kept.length >= rules.length ? kept : [...rules];
}

export function groundedTests(
  source: SourceText,
  model: ParsedResume['tests'],
  rules: ParsedResume['tests'],
): ParsedResume['tests'] {
  const kept = model
    .filter((entry) => saysPhrase(source, entry.name))
    .map((entry) => ({
      ...entry,
      provider: said(source, entry.provider),
      score: said(source, entry.score),
      year: stateDate(source, entry.year, { namedMonths: false }),
    }));
  return kept.length >= rules.length ? kept : [...rules];
}
