import { heldFactIds, type DetachedFact } from './detachedProfileFacts';
import type { PackageLine } from './profilePackage';
import type { PackageUndo } from './profilePackageApply';
import type { ResumeDraft, ResumeExperienceInput } from './resumeDraft';

const placeOf = (value: string): Partial<ResumeExperienceInput> =>
  value ? (JSON.parse(value) as Partial<ResumeExperienceInput>) : {};

/**
 * Записи мест, которые кандидат удалил после внесения пакета. Отмена пакета место не возвращает,
 * поэтому и его прежние строки, и слова о нём в память не возвращаются: они ждут само место.
 */
export function goneWithPlace(
  before: ResumeDraft,
  undone: ResumeDraft,
  undo: PackageUndo,
  lines: readonly PackageLine[],
): DetachedFact[] {
  const present = new Set(before.experience.map((place) => place.id));
  const held = heldFactIds(undone);
  return undo.changes
    .filter(({ section, itemId }) => section === 'experience' && itemId && !present.has(itemId))
    .flatMap(({ itemId, previous, applied }) => {
      const was = placeOf(previous);
      // Новое место строки знают по работодателю: его id появился только при внесении.
      const { employer } = placeOf(applied);
      const about = lines.filter(
        (line) =>
          line.experienceId === itemId ||
          (!previous && line.dependsOn !== undefined && line.group === employer) ||
          (!previous && line.kind === 'place' && line.group === employer),
      );
      const facts = [
        ...[was.chronologyMemoryId, was.descriptionMemoryId, was.employerNameMemoryId],
        ...(was.bulletMemoryIds ?? []),
        ...about.flatMap((line) => [...line.sourceFactIds, ...(line.replacesMemoryIds ?? [])]),
      ];
      return facts
        .filter((id): id is string => Boolean(id) && !held.has(id!))
        .map((memoryId) => ({ memoryId, experienceId: itemId! }));
    });
}
