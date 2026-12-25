import type {
  ParsedResume,
  ParsedResumeCourse,
  ParsedResumeEducation,
  ParsedResumeExperience,
  ParsedResumeLanguage,
} from '../../src/features/workspace/resumeParserTypes';
import {
  insideText,
  sameName,
  matchKey,
  placeSpan,
  saysLevelCode,
  saysPhrase,
  saysRange,
  saysSkill,
  saysWords,
  sharedStems,
  sourceText,
  stateDate,
  withoutTexts,
  yearOf,
  type SourceText,
} from './resumeGroundingText';
import { isEmptyPlace, isPlaceFragment } from './resumeGroundingPlaces';
import {
  groundedAbout,
  groundedAdditional,
  groundedPlaceBullets,
  groundedRecommendations,
  groundedTests,
} from './resumeGroundingProse';

/**
 * B811: the model answer is merged with the rules' reading, record by record, and nothing
 * enters the profile that the text of the resume does not say. A value the text does not say is
 * replaced by what the rules read, and when the rules read nothing the field stays empty. A
 * record the rules read is never lost to a shorter model answer.
 */

/** «Школа «Ривер».» — the full stop that ends the sentence of the line is not part of the name. */
const unpunctuated = (value: string): string => value.replace(/[\s.;,]+$/u, (tail) => (/^\s*\.$/u.test(tail) && /\b\p{L}\.$/u.test(value) ? tail : ''));

const clean = (value: string | undefined): string | undefined => value?.trim() || undefined;

function pairUp<M, R>(
  models: readonly M[],
  rules: readonly R[],
  matches: (model: M, rule: R) => number,
): { pairs: Array<{ model: M; rule?: R }>; unmatchedRules: R[] } {
  const used = new Set<number>();
  const pairs = models.map((model) => {
    let best = -1;
    let bestScore = 0;
    rules.forEach((rule, index) => {
      const score = used.has(index) ? 0 : matches(model, rule);
      if (score > bestScore) {
        best = index;
        bestScore = score;
      }
    });
    if (best >= 0) used.add(best);
    return best >= 0 ? { model, rule: rules[best] } : { model };
  });
  return { pairs, unmatchedRules: rules.filter((_rule, index) => !used.has(index)) };
}

/** Records in the order of the document: the rules' order, model-only records last. */
function inDocumentOrder<R, T>(
  rules: readonly R[],
  merged: Array<{ rule?: R; value: T }>,
  rulesOnly: (rule: R) => T | undefined,
  sameRecord: (a: T, b: T) => boolean = () => false,
): T[] {
  const placed = new Set<unknown>();
  const result: T[] = [];
  for (const rule of rules) {
    const hit = merged.find((entry) => entry.rule === rule);
    if (hit) {
      placed.add(hit);
      result.push(hit.value);
      continue;
    }
    const alone = rulesOnly(rule);
    if (alone !== undefined) result.push(alone);
  }
  // A model record the rules do not have is added unless it repeats one already there.
  for (const entry of merged) {
    if (!placed.has(entry) && !result.some((kept) => sameRecord(kept, entry.value))) result.push(entry.value);
  }
  return result;
}

// ── experience ────────────────────────────────────────────────────────────────

function placeScore(
  source: SourceText,
  model: ParsedResumeExperience,
  rule: ParsedResumeExperience,
): number {
  const from = yearOf(stateDate(source, model.startDate));
  const sameStart = from !== undefined && from === yearOf(rule.startDate);
  const titles = sharedStems(model.title, rule.title);
  if (sameStart) return 10 + titles + (yearOf(model.endDate) === yearOf(rule.endDate) ? 5 : 0);
  return from === undefined && titles >= 2 ? titles : 0;
}

/** A title the text says. The model cut a long title short: the whole line the rules read is the title. */
function groundedTitle(source: SourceText, model: string, rule: string | undefined): string {
  if (!saysWords(source, model)) return rule ?? '';
  const cut = rule && matchKey(rule).startsWith(matchKey(model).trimEnd()) && rule.length > model.length;
  return cut ? rule : model;
}

/**
 * The employer is written in the lines of this place, not in a title or a bullet (a client, a
 * project) and not in the lines of another place. The rules' own employer is always acceptable.
 */
function namedEmployer(
  source: SourceText,
  model: ParsedResumeExperience,
  rule: ParsedResumeExperience | undefined,
  everyText: ReadonlyArray<string | undefined>,
): boolean {
  if (!saysPhrase(source, model.employer) || insideText(model.employer, `${model.title} ${rule?.title ?? ''}`)) {
    return false;
  }
  // «Финтех Платформа» for «ООО «Финтех Платформа»»: the same name written shorter or longer.
  if (rule && (insideText(model.employer, rule.employer) || insideText(rule.employer, model.employer))) return true;
  const prose = everyText.filter((text) => text !== model.employer && text !== rule?.employer);
  const span = placeSpan(source, yearOf(stateDate(source, model.startDate)), yearOf(stateDate(source, model.endDate)));
  const own: SourceText = { ...source, key: matchKey(span || source.raw) };
  return saysPhrase({ ...own, key: withoutTexts(own, prose) }, model.employer);
}

function groundedPlace(
  source: SourceText,
  model: ParsedResumeExperience,
  rule: ParsedResumeExperience | undefined,
  everyText: ReadonlyArray<string | undefined>,
): ParsedResumeExperience {
  const title = groundedTitle(source, model.title, rule?.title);
  const employer = namedEmployer(source, model, rule, everyText) ? model.employer : (rule?.employer ?? '');
  const span = placeSpan(source, yearOf(stateDate(source, model.startDate)), yearOf(stateDate(source, model.endDate)));
  const aloneText = withoutTexts(source, everyText);
  const location = saysPhrase({ ...source, key: aloneText }, model.location)
    ? clean(model.location)
    : clean(rule?.location);
  return {
    ...model,
    title: unpunctuated(title),
    employer: unpunctuated(employer),
    location,
    startDate: stateDate(source, model.startDate) ?? rule?.startDate,
    endDate: stateDate(source, model.endDate) ?? rule?.endDate,
    ...groundedPlaceBullets(
      source,
      model,
      { responsibilities: rule?.responsibilities ?? [], achievements: rule?.achievements ?? [] },
      span,
    ),
  };
}

/** A place the model alone found must name itself in the lines of its own period. */
function isOwnPlace(source: SourceText, place: ParsedResumeExperience): boolean {
  if (!place.title.trim() && !place.employer.trim()) return false;
  const span = placeSpan(source, yearOf(place.startDate), yearOf(place.endDate));
  if (span === '') return true;
  const own = { ...source, key: matchKey(span) };
  return saysWords(own, place.title) || saysPhrase(own, place.employer);
}

/** The same period and the same name: the model repeating a place the rules read. Unknown years never match. */
function repeatsRulesPlace(rules: readonly ParsedResumeExperience[], place: ParsedResumeExperience): boolean {
  const from = yearOf(place.startDate);
  if (from === undefined) return false;
  return rules.some(
    (rule) =>
      yearOf(rule.startDate) === from &&
      yearOf(rule.endDate) === yearOf(place.endDate) &&
      (sharedStems(rule.title, place.title) > 0 ||
        (rule.employer.trim() !== '' && matchKey(rule.employer) === matchKey(place.employer))),
  );
}

const textsOf = (place: ParsedResumeExperience): string[] => [
  place.title,
  place.employer,
  ...place.responsibilities,
  ...place.achievements,
];

function mergeExperience(
  source: SourceText,
  model: ParsedResume['experience'],
  rules: ParsedResume['experience'],
  everyText: ReadonlyArray<string | undefined>,
): ParsedResume['experience'] {
  if (model.length === 0) return [...rules];
  const { pairs } = pairUp(model, rules, (m, r) => placeScore(source, m, r));
  const merged = pairs
    .map(({ model: place, rule }) => ({ rule, value: groundedPlace(source, place, rule, everyText) }))
    .filter(
      (entry) =>
        entry.rule ||
        (isOwnPlace(source, entry.value) && !repeatsRulesPlace(rules, entry.value) && !isEmptyPlace(entry.value)),
    );
  // A rules place without a name is a leftover of the layout, not a place the model missed.
  return inDocumentOrder(rules, merged, (rule) => (rule.title.trim() || rule.employer.trim() ? rule : undefined));
}

// ── education, courses ────────────────────────────────────────────────────────

function educationScore(
  source: SourceText,
  model: ParsedResumeEducation,
  rule: ParsedResumeEducation,
): number {
  const year = yearOf(stateDate(source, model.endDate));
  const names = sharedStems(model.institution, rule.institution);
  if (year !== undefined && year === yearOf(rule.endDate)) return 10 + names;
  return names >= 2 ? names : 0;
}

function groundedEducation(
  source: SourceText,
  model: ParsedResumeEducation,
  rule: ParsedResumeEducation | undefined,
): ParsedResumeEducation {
  return {
    ...model,
    institution: saysPhrase(source, model.institution) ? model.institution : (rule?.institution ?? ''),
    qualification: saysPhrase(source, model.qualification) ? clean(model.qualification) : clean(rule?.qualification),
    ...educationDates(source, model, rule),
  };
}

const monthsOfNumbers = { namedMonths: false } as const;

/** A school year alone is the year of graduation: the start is stated only as a range or by the rules. */
function educationDates(
  source: SourceText,
  model: ParsedResumeEducation,
  rule: ParsedResumeEducation | undefined,
): Pick<ParsedResumeEducation, 'startDate' | 'endDate'> {
  const endDate = stateDate(source, model.endDate, monthsOfNumbers) ?? rule?.endDate;
  const from = stateDate(source, model.startDate, monthsOfNumbers);
  const stated = from && yearOf(endDate) && saysRange(source, yearOf(from)!, yearOf(endDate)!);
  return { startDate: stated ? from : rule?.startDate, endDate };
}

const compatible = (a: string | undefined, b: string | undefined): boolean =>
  a === undefined || b === undefined || a === b;

const compatibleName = (a: string | undefined, b: string | undefined): boolean =>
  !a?.trim() || !b?.trim() || sameName(a, b) || sharedStems(a, b) > 0;

function mergeEducation(
  source: SourceText,
  model: ParsedResume['education'],
  rules: ParsedResume['education'],
): ParsedResume['education'] {
  const { pairs } = pairUp(model, rules, (m, r) => educationScore(source, m, r));
  const merged = pairs
    .map(({ model: entry, rule }) => ({ rule, value: groundedEducation(source, entry, rule) }))
    .filter((entry) => entry.value.institution.trim() || entry.value.qualification);
  // One diploma: the same school, and neither the year nor the qualification says otherwise
  // (a bachelor's of 2005 and a master's of 2007 at one university are two records).
  const same = (a: ParsedResumeEducation, b: ParsedResumeEducation) =>
    (sharedStems(a.institution, b.institution) >= 2 || sameName(a.institution, b.institution)) &&
    compatible(yearOf(a.endDate), yearOf(b.endDate)) &&
    compatible(yearOf(a.startDate), yearOf(b.startDate)) &&
    compatibleName(a.qualification, b.qualification);
  return inDocumentOrder(rules, merged, (rule) => rule, same);
}

function courseScore(source: SourceText, model: ParsedResumeCourse, rule: ParsedResumeCourse): number {
  const names = sharedStems(model.name, rule.name);
  const year = yearOf(stateDate(source, model.year, monthsOfNumbers));
  if (year !== undefined && year === yearOf(rule.year)) return names >= 1 ? 10 + names : 0;
  return names >= 2 ? names : 0;
}

function groundedCourse(
  source: SourceText,
  model: ParsedResumeCourse,
  rule: ParsedResumeCourse | undefined,
): ParsedResumeCourse {
  return {
    ...model,
    name: saysPhrase(source, model.name) ? model.name : (rule?.name ?? ''),
    institution: saysPhrase(source, model.institution) ? clean(model.institution) : clean(rule?.institution),
    year: courseYear(stateDate(source, model.year, monthsOfNumbers), rule?.year),
  };
}

/** The year on the line of the course wins over a different year of the model; a month of the same year stays. */
function courseYear(model: string | undefined, rule: string | undefined): string | undefined {
  if (!model) return rule;
  return rule && yearOf(rule) !== yearOf(model) ? rule : model;
}

function mergeCourses(
  source: SourceText,
  model: ParsedResume['courses'],
  rules: ParsedResume['courses'],
  education: ReadonlyArray<string | undefined>,
): ParsedResume['courses'] {
  const { pairs } = pairUp(model, rules, (m, r) => courseScore(source, m, r));
  const grounded = pairs.map(({ model: entry, rule }) => ({ rule, value: groundedCourse(source, entry, rule) }));
  const lines = [...grounded.flatMap(({ value }) => [value.name, value.institution]), ...rules.flatMap((rule) => [rule.name, rule.institution]), ...education];
  const merged = grounded
    .filter((entry) => entry.value.name.trim() !== '')
    .filter((entry) => entry.rule || !isPlaceFragment(source, entry.value.name, lines));
  const same = (a: ParsedResumeCourse, b: ParsedResumeCourse) =>
    sharedStems(a.name, b.name) >= 2 && yearOf(a.year) === yearOf(b.year);
  return inDocumentOrder(rules, merged, (rule) => rule, same);
}

// ── languages, skills, contact ────────────────────────────────────────────────

function mergeLanguages(
  source: SourceText,
  model: ParsedResume['languages'],
  rules: ParsedResume['languages'],
): ParsedResume['languages'] {
  const { pairs } = pairUp(model, rules, (m, r) => (sharedStems(m.name, r.name) > 0 ? 1 : 0));
  const merged = pairs.map(({ model: entry, rule }) => {
    const stated = entry.cefr && saysLevelCode(source, entry.cefr) ? entry.cefr : undefined;
    const value: ParsedResumeLanguage = { ...entry, cefr: stated ?? rule?.cefr };
    if (rule?.sourceLabel && !value.sourceLabel) value.sourceLabel = rule.sourceLabel;
    return { rule, value };
  });
  return inDocumentOrder(rules, merged, (rule) => rule);
}

function mergeSkills(source: SourceText, model: readonly string[], rules: readonly string[]): string[] {
  const seen = new Set<string>();
  return [...model.filter((skill) => saysSkill(source, skill)), ...rules].filter((skill) => {
    const key = skill.trim().toLowerCase();
    if (key === '' || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function digits(value: string): string {
  return value.replace(/\D/gu, '');
}

function groundedContact(
  source: SourceText,
  model: ParsedResume['contact'],
  rules: ParsedResume['contact'],
  everyText: ReadonlyArray<string | undefined>,
): ParsedResume['contact'] {
  const lower = source.raw.toLowerCase();
  const said = (value: string | undefined) => (value && lower.includes(value.toLowerCase()) ? value : undefined);
  const phone = model.phone && digits(model.phone).length >= 7 && digits(source.raw).includes(digits(model.phone));
  const alone = { ...source, key: withoutTexts(source, everyText) };
  const links = model.links.filter((link) => lower.includes(link.toLowerCase().replace(/^https?:\/\//u, '')));
  return {
    ...model,
    email: said(model.email) ?? rules.email,
    phone: phone ? model.phone : rules.phone,
    telegram: said(model.telegram) ?? rules.telegram,
    location: saysPhrase(alone, model.location) ? clean(model.location) : rules.location,
    links: links.length > 0 ? links : rules.links,
  };
}

/** The model answer merged with the rules' reading and held to the text of the resume. */
export function groundedMerge(model: ParsedResume, rules: ParsedResume): ParsedResume {
  const source = sourceText(rules.rawText);
  const everyText = [...model.experience, ...rules.experience].flatMap(textsOf);
  return {
    ...model,
    fullName: saysPhrase(source, model.fullName) ? model.fullName : rules.fullName,
    targetRole: saysWords(source, model.targetRole) ? model.targetRole : rules.targetRole,
    contact: groundedContact(source, model.contact, rules.contact, everyText),
    experience: mergeExperience(source, model.experience, rules.experience, everyText),
    education: mergeEducation(source, model.education, rules.education),
    courses: mergeCourses(source, model.courses, rules.courses, [...model.education, ...rules.education].map((item) => item.institution)),
    languages: mergeLanguages(source, model.languages, rules.languages),
    skills: mergeSkills(source, model.skills, rules.skills),
    about: groundedAbout(source, model.about, rules.about),
    additional: groundedAdditional(source, model.additional, rules.additional),
    recommendations: groundedRecommendations(source, model.recommendations, rules.recommendations),
    tests: groundedTests(source, model.tests, rules.tests),
  };
}
