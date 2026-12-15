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

export interface PlaceBullets {
  responsibilities: string[];
  achievements: string[];
}

const keyOf = (bullet: string): string => matchKey(bullet).trim();

/** Where the bullet stands in the document; one the text does not hold goes last. */
const positionIn = (source: SourceText, bullet: string): number => {
  const at = source.key.indexOf(keyOf(bullet));
  return at < 0 ? Number.MAX_SAFE_INTEGER : at;
};

/** The same list with the bullets in the order of the document. */
const inDocumentOrder = (source: SourceText, bullets: readonly string[]): string[] =>
  bullets
    .map((bullet, index) => ({ bullet, index, at: positionIn(source, bullet) }))
    .sort((a, b) => a.at - b.at || a.index - b.index)
    .map((entry) => entry.bullet);

/**
 * One list of the place: the bullets the text says, plus every bullet the rules read that the model
 * left out. A bullet the model glued into a longer one, or moved to the other list, is not left out.
 */
function withMissingRules(
  source: SourceText,
  kept: readonly string[],
  rules: readonly string[],
  everyKept: readonly string[],
  ruleLines: readonly string[],
): string[] {
  const keptText = ` ${everyKept.map(keyOf).join(' ')} `;
  const keptKeys = new Set(everyKept.map(keyOf));
  const result = [...kept];
  for (const rule of rules) {
    const key = keyOf(rule);
    // A short line the rules read on its own, which also stands inside a longer line, is covered
    // only by a bullet of its own: inside the longer one it would be a bullet lost.
    const inside = keptText.includes(` ${key} `) && !standsInsideAnother(key, ruleLines);
    if (key === '' || keptKeys.has(key) || inside) continue;
    result.push(rule);
  }
  return inDocumentOrder(source, result);
}

/**
 * The model cut a label off a line («Результат: …») or split its last sentence off as a bullet of
 * its own: a piece of a line the rules read gives way to the whole line.
 */
function isPieceOf(bullet: string, lines: readonly string[]): boolean {
  const key = keyOf(bullet);
  // A line the rules read on its own is a bullet, whatever stands inside it.
  return !lines.some((line) => keyOf(line) === key) && standsInsideAnother(key, lines);
}

const standsInsideAnother = (key: string, lines: readonly string[]): boolean =>
  key !== '' && lines.some((line) => keyOf(line) !== key && ` ${keyOf(line)} `.includes(` ${key} `));

/**
 * The bullets of a place: what the text says of the model's, then what the rules read and the model
 * dropped. The model may glue lines together, never lose one; when nothing of it is said, the rules' own.
 */
export function groundedPlaceBullets(
  source: SourceText,
  model: PlaceBullets,
  rules: PlaceBullets,
  span: string,
): PlaceBullets {
  const ruleLines = [...rules.responsibilities, ...rules.achievements];
  const said = (bullets: readonly string[]) =>
    bullets.filter((bullet) => saysBullet(source, bullet, span) && !isPieceOf(bullet, ruleLines));
  const responsibilities = said(model.responsibilities);
  const achievements = said(model.achievements);
  const everyKept = [...responsibilities, ...achievements];
  return {
    responsibilities: withMissingRules(source, responsibilities, rules.responsibilities, everyKept, ruleLines),
    achievements: withMissingRules(source, achievements, rules.achievements, everyKept, ruleLines),
  };
}

/** The title of the section, with its colon or line break: not a line of the candidate's text. */
const ABOUT_HEADING = /^\s*(?:краткое описание резюме|о себе|обо мне|about me|executive summary|summary|about)\s*(?::|\n)\s*/iu;

/** «О себе»: the lines the text says, without the section title; nothing of it said — the rules' own. */
export function groundedAbout(source: SourceText, model: string | undefined, rules: string | undefined): string | undefined {
  const said = model?.replace(ABOUT_HEADING, '').trim();
  if (!said) return rules;
  // The same words as the rules read: the lines of the file, not the model's one paragraph.
  if (rules && matchKey(said) === matchKey(rules)) return rules;
  if (saysPhrase(source, said)) return said;
  const lines = said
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
