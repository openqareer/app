import { monthIndex } from './resumeMonth';
import type { ResumeAssertion, ResumeDocument, ResumeExperience, ResumeProject } from './resumeStudioTypes';
import { documentLang } from './resumeTranslation';

/** Профиль, с которым сверяется одобренное резюме (B955). */
export interface ResumeProfile {
  /** Текущее резюме целиком: как в профиле и на языке одобренного. */
  readonly documents: readonly ResumeDocument[];
  /** Факты, которые не менялись с того дня, когда резюме собрали. */
  readonly unchangedFacts: ReadonlySet<string>;
}

type Text = string | null | undefined;

const linesOf = (text: Text): string[] =>
  (text ?? '')
    .split('\n')
    .map((line) => line.replace(/^- /u, '').trim())
    .filter(Boolean);

const valueOf = (item: ResumeAssertion<string> | null | undefined): string => item?.value.trim() ?? '';

/** Один месяц в разной записи — та же дата; год без месяца остаётся годом. */
const dateOf = (item: ResumeAssertion<string> | null | undefined): string => {
  const value = valueOf(item);
  return /^\d{4}$/u.test(value) ? value : String(monthIndex(value) ?? value);
};

/** Пункты и описание места: текст из фактов профиля. */
const claimsOf = ({ description, bullets }: ResumeExperience): ResumeAssertion[] =>
  description ? [description, ...bullets] : [...bullets];

/** Город места в `placeParts`. */
const CITY = 0;

/** Где, кем и когда: в профиле это поля одной строки. */
const placeParts = (place: ResumeExperience): string[] => [
  valueOf(place.location),
  valueOf(place.title),
  valueOf(place.employer),
  dateOf(place.startDate),
  place.current.value ? 'current' : dateOf(place.endDate),
];

const projectParts = (project: ResumeProject): string[] => [
  valueOf(project.name),
  valueOf(project.employer),
  dateOf(project.startDate),
  project.current?.value ? 'current' : dateOf(project.endDate),
  valueOf(project.url),
];

/**
 * Одна и та же запись на разных языках: каждое поле совпадает хотя бы с одним её видом.
 * Поля, которого в резюме нет, резюме не утверждает: заполнить его в профиле можно.
 * Поле `optional`, пустое в профиле, само по себе резюме не останавливает.
 */
function isKept(parts: readonly string[], records: readonly (readonly string[][])[], optional?: number): boolean {
  return records.some((forms) =>
    parts.every(
      (part, index) => !part || forms.some((form) => form[index] === part || (index === optional && !form[index])),
    ),
  );
}

function recordsOf<T extends { readonly id: string }>(
  documents: readonly ResumeDocument[],
  pick: (document: ResumeDocument) => readonly T[],
  parts: (item: T) => string[],
): string[][][] {
  const ids = new Set(documents.flatMap((document) => pick(document).map(({ id }) => id)));
  return [...ids].map((id) =>
    documents.flatMap((document) => pick(document).filter((item) => item.id === id).map(parts)),
  );
}

const projectsOf = ({ projects }: ResumeDocument): readonly ResumeProject[] => projects ?? [];

/** Регистр и пробелы навык не меняют; «C», «C++» и «C#» — разные навыки. */
const skillName = (name: string): string => name.trim().replace(/\s+/gu, ' ').toLocaleLowerCase('ru-RU');

/**
 * B953: каждый навык резюме в профиле есть. У резюме на другом языке перевод мог не сохраниться:
 * такой навык узнаётся по своей записи.
 */
function skillsKept(resume: ResumeDocument, documents: readonly ResumeDocument[]): boolean {
  const known = documents.flatMap(({ skills }) => skills ?? []);
  const names = new Set(known.map(({ name }) => skillName(name)));
  const missing = (resume.skills ?? []).filter(({ name }) => !names.has(skillName(name)));
  if (missing.length === 0) return true;
  const lang = documentLang(resume);
  if (documents.every((document) => documentLang(document) === lang)) return false;
  const ids = new Set(known.map(({ id }) => id));
  return missing.every(({ id }) => ids.has(id));
}

/**
 * B955: всё, что резюме говорит об опыте, проектах, навыках и «О себе», в профиле есть и не исправлено.
 * Новые строки и навыки в профиле его не портят.
 */
export function resumeHolds(resume: ResumeDocument, { documents, unchangedFacts }: ResumeProfile): boolean {
  const claims = documents.flatMap(({ experience }) => experience.flatMap(claimsOf));
  const facts = new Set(claims.map(({ memoryId }) => memoryId));
  const texts = new Set(claims.flatMap(({ value }) => linesOf(value)));
  const about = new Set(documents.flatMap((document) => linesOf(document.about)));
  const projectTexts = new Set(
    documents.flatMap((document) => projectsOf(document).flatMap(({ description }) => linesOf(description?.value))),
  );
  const places = recordsOf(documents, ({ experience }) => experience, placeParts);
  const projects = recordsOf(documents, projectsOf, projectParts);
  // Пункт, который кандидат переписал под вакансию, узнаётся по своему факту.
  const holds = ({ memoryId, value }: ResumeAssertion) =>
    linesOf(value).every((line) => texts.has(line)) || (facts.has(memoryId) && unchangedFacts.has(memoryId));
  return (
    linesOf(resume.about).every((line) => about.has(line)) &&
    skillsKept(resume, documents) &&
    resume.experience.every((place) => isKept(placeParts(place), places, CITY) && claimsOf(place).every(holds)) &&
    projectsOf(resume).every(
      (project) =>
        isKept(projectParts(project), projects) &&
        linesOf(project.description?.value).every((line) => projectTexts.has(line)),
    )
  );
}
