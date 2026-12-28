import {
  hhPlacesSingle,
  type HhResumeContent,
  type HhResumeSnapshot,
} from '../../shared/hhCandidateSession';

/** B868: копии резюме hh.ru с двумя версиями одного места — ими не откликаются. */

const REPLACED_MAX = 100;

function contentsOf(snapshot: HhResumeSnapshot): readonly HhResumeContent[] {
  return [...(snapshot.selected ? [snapshot.selected] : []), ...(snapshot.contents ?? [])];
}

/** Разделы резюме, как их в последний раз прочитали на hh.ru. */
export function hhSectionsAsRead(snapshot: HhResumeSnapshot, resumeId: string) {
  return hhContentAsRead(snapshot, resumeId)?.sections;
}

export function hhContentAsRead(snapshot: HhResumeSnapshot, resumeId: string): HhResumeContent | undefined {
  return contentsOf(snapshot).find((content) => content.id === resumeId && content.sections?.places.length);
}

/**
 * Копии из записей, где по последнему чтению две версии места, и копии, вместо которых уже
 * сделана чистая. Оригиналы кандидата сюда не попадают.
 */
export function hhSpoiledCopyIds(snapshot: HhResumeSnapshot): ReadonlySet<string> {
  const twice = Object.values(snapshot.copies ?? {}).flatMap((copy) => {
    const read = copy.copyId ? hhSectionsAsRead(snapshot, copy.copyId) : undefined;
    return read && !hhPlacesSingle(read.places) ? [copy.copyId!] : [];
  });
  return new Set([...(snapshot.replaced ?? []), ...twice]);
}

/** Запоминает заменённую копию: запись о ней дальше занимает чистая. */
export function withReplaced(
  snapshot: HhResumeSnapshot,
  resumeId: string | undefined,
): HhResumeSnapshot {
  if (!resumeId) return snapshot;
  const replaced = [...new Set([...(snapshot.replaced ?? []), resumeId])].slice(-REPLACED_MAX);
  return { ...snapshot, replaced };
}

function sourceOf(snapshot: HhResumeSnapshot, resumeId: string): string | undefined {
  return Object.values(snapshot.copies ?? {}).find(
    (copy) => copy.copyId === resumeId || copy.replaces === resumeId,
  )?.sourceId;
}

/** Из чего выбирать резюме: копий с двумя версиями нет, выбранная заменена своим исходным. */
export function hhWithoutSpoiled(snapshot: HhResumeSnapshot): HhResumeSnapshot {
  const spoiled = hhSpoiledCopyIds(snapshot);
  if (spoiled.size === 0) return snapshot;
  const instead = (resumeId: string) =>
    spoiled.has(resumeId) ? sourceOf(snapshot, resumeId) : resumeId;
  const selectedId = snapshot.selected ? instead(snapshot.selected.id) : undefined;
  const selected =
    selectedId === snapshot.selected?.id
      ? snapshot.selected
      : (contentsOf(snapshot).find((content) => content.id === selectedId) ?? null);
  const choices = Object.entries(snapshot.choices ?? {}).flatMap(([vacancyId, resumeId]) => {
    const kept = instead(resumeId);
    return kept ? [[vacancyId, kept] as const] : [];
  });
  return {
    ...snapshot,
    resumes: snapshot.resumes.filter((item) => !spoiled.has(item.id)),
    selected,
    ...(snapshot.choices ? { choices: Object.fromEntries(choices) } : {}),
  };
}
