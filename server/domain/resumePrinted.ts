import { sheetFromDocument } from '../../shared/resumeBuilder/documentSheet';
import { resumeHolds } from './resumeFacts';
import type { ResumeDocument } from './resumeStudioTypes';
import { documentLang } from './resumeTranslation';

/** Разделы, которые резюме печатает списком: каждая запись сверяется сама по себе. Навыки сверяет `resumeHolds`. */
const LISTS = ['education', 'languages', 'certifications', 'courses'] as const;
type List = (typeof LISTS)[number];

/** Строка раздела такой, какой она стоит в файле. */
function printedItems(document: ResumeDocument, list: List): string[] {
  const alone: ResumeDocument = {
    ...document,
    experience: [],
    skills: [],
    education: [],
    languages: [],
    certifications: [],
    courses: [],
    projects: [],
  };
  return (document[list] ?? []).map((item) => {
    const { skills, education, languages, extra } = sheetFromDocument({ ...alone, [list]: [item] });
    return JSON.stringify([skills, education, languages, extra?.flatMap(({ lines }) => lines)]);
  });
}

const headerOf = (document: ResumeDocument): string => {
  const { fullName, title, phone, email, link } = sheetFromDocument(document);
  return JSON.stringify([fullName, title, phone, email, link, documentLang(document)]);
};

/** Город места стоит в файле: стёртый в профиле, он из файла тоже должен уйти. */
const citiesKept = (approved: ResumeDocument, current: ResumeDocument): boolean =>
  approved.experience.every(
    ({ location, title, employer }) =>
      !location?.value ||
      current.experience.some(
        (place) =>
          place.location?.value === location.value &&
          place.title?.value === title?.value &&
          place.employer?.value === employer?.value,
      ),
  );

export interface PrintedProfile {
  /** Всё, что профиль даёт этому резюме до отбора: на языке файла и как записано. */
  readonly documents: readonly [ResumeDocument, ...ResumeDocument[]];
  /** Факты, которые не исправляли с тех пор, как резюме собрали. */
  readonly unchangedFacts: ReadonlySet<string>;
}

/**
 * B990: всё напечатанное в одобренном резюме в профиле осталось прежним: имя, контакты, заголовок,
 * даты, должности, пункты и списки. Новое в профиле и то, чего в файле нет, одобрения не снимает.
 */
export function stillPrinted(approved: ResumeDocument, profile: PrintedProfile): boolean {
  const [current] = profile.documents;
  if (headerOf(approved) !== headerOf(current)) return false;
  const listsKept = LISTS.every((list) => {
    const known = new Set(printedItems(current, list));
    return printedItems(approved, list).every((item) => known.has(item));
  });
  return listsKept && citiesKept(approved, current) && resumeHolds(approved, profile);
}
