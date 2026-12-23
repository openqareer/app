import { isStructuredRecordStatement } from '../../shared/profileRecord';
import { isImportedMemoryId } from './resumeImport';
import type { ResumeDraft, ResumeExperienceInput } from './resumeDraft';
import { linkedMemoryIds } from './experienceFactRewrite';

/** Факт, который держался за профиль и больше не держится. */
export interface DetachedFact {
  readonly memoryId: string;
  /** Место, вместе с которым ушёл факт; `null` — запись заменена новой редакцией. */
  readonly experienceId: string | null;
}

const IMPORTED_RECORD = /-(?:exp|edu|lang|proj)-\d+$/u;

/**
 * Копия полей профиля, а не слова кандидата: «Место работы\nДолжность: …» от ручной правки или
 * строка «Должность — Компания (период)», которую записал импорт.
 */
export function isProfileRecord(fact: {
  readonly id: string;
  readonly statement: string;
}): boolean {
  return (
    isStructuredRecordStatement(fact.statement) ||
    (isImportedMemoryId(fact.id) && IMPORTED_RECORD.test(fact.id))
  );
}

/** Записи «Место работы», «Образование», «Язык», «Проект»: копия полей профиля. */
export function profileRecordIds(draft: ResumeDraft): Set<string> {
  const records = [...draft.education, ...draft.languages, ...(draft.projects ?? [])];
  return new Set(
    [
      ...draft.experience.map((place) => place.chronologyMemoryId),
      ...records.map((record) => record.evidenceMemoryId),
    ].filter((id): id is string => Boolean(id)),
  );
}

function placeFactIds(draft: ResumeDraft, place: ResumeExperienceInput): string[] {
  // Слова кандидата, из которых консультант написал строки этого места.
  const told = (draft.factRewrites ?? []).flatMap((rewrite) =>
    rewrite.bullets
      .filter((bullet) => bullet.experienceId === place.id)
      .flatMap((bullet) => bullet.sourceFactIds),
  );
  return [
    place.chronologyMemoryId,
    place.descriptionMemoryId,
    place.employerNameMemoryId,
    ...place.bulletMemoryIds,
    ...told,
  ].filter((id): id is string => Boolean(id));
}

/** Всё, на чём профиль стоит сейчас: сами записи и слова, из которых собраны строки его мест. */
export function heldFactIds(draft: ResumeDraft): Set<string> {
  return new Set([
    ...linkedMemoryIds(draft),
    ...draft.experience.flatMap((place) => placeFactIds(draft, place)),
  ]);
}

/**
 * Что ушло из профиля при сохранении: факты удалённых мест и прежние копии изменённых записей.
 * Строка, которую убрали из оставшегося места, сюда не входит: её судьбу решает своя правка.
 */
export function detachedFacts(
  previous: ResumeDraft | undefined,
  next: ResumeDraft,
): DetachedFact[] {
  if (!previous) return [];
  const held = heldFactIds(next);
  const places = new Set(next.experience.map((place) => place.id));
  const removed = previous.experience
    .filter((place) => !places.has(place.id))
    .flatMap((place) =>
      placeFactIds(previous, place).map((memoryId) => ({ memoryId, experienceId: place.id })),
    );
  const gone = new Set(removed.map((fact) => fact.memoryId));
  const replaced = [...profileRecordIds(previous)]
    .filter((memoryId) => !gone.has(memoryId))
    .map((memoryId) => ({ memoryId, experienceId: null }));
  return [...removed, ...replaced].filter((fact) => !held.has(fact.memoryId));
}
