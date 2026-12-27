import type { CandidateEdits, ItemEdits, ProfileItem } from './candidateProfileEdits';
import { sameItem } from './candidateProfileEdits';
import { LIST_SECTIONS } from './profileChangeDiff';
import type { ResumeDraft } from './resumeDraft';
import { matchKey } from './resumeGroundingText';

interface StandingContext {
  readonly previous: ResumeDraft;
  readonly edits: CandidateEdits;
  /** Факты импорта, которые снял кандидат. */
  readonly deletedFactIds: ReadonlySet<string>;
}

type Section = (typeof LIST_SECTIONS)[number];

const listOf = (draft: ResumeDraft, section: Section) =>
  (draft[section] ?? []) as unknown as readonly ProfileItem[];
export const recordId = (item: ProfileItem) =>
  (item.chronologyMemoryId ?? item.evidenceMemoryId) as string | undefined;

/**
 * B949: факты плана, чья запись стоит в профиле сейчас или уведена прежним импортом. Снятый
 * когда-то факт с тем же текстом их не отсекает: последнее слово — сама запись. Не держится
 * только запись, у которой кандидат снял её собственный факт и сам её после этого не вернул.
 */
export function standingFactIds(draft: ResumeDraft, context: StandingContext): ReadonlySet<string> {
  const held = new Set<string>();
  for (const section of LIST_SECTIONS) {
    for (const item of listOf(draft, section)) {
      const id = recordId(item);
      if (id && stands(section, item, context)) held.add(id);
    }
  }
  const { about, aboutMemoryId } = draft.candidate;
  const own = standingAbout(context);
  if (about && aboutMemoryId && own && matchKey(about) === matchKey(own)) held.add(aboutMemoryId);
  return held;
}

function stands(section: Section, item: ProfileItem, context: StandingContext): boolean {
  const { previous, edits, deletedFactIds } = context;
  const history = edits.items.get(section);
  const inProfile = listOf(previous, section).find((old) =>
    [old, ...(history?.get(old.id)?.versions ?? [])].some((version) => sameItem(section, item, version)),
  );
  // Место не уходит из профиля вместе с одной записью о должности.
  if (inProfile && section === 'experience') return true;
  if (inProfile && history?.get(inProfile.id)?.createdByCandidate) return true;
  const last = inProfile ?? lastLost([...(history?.values() ?? [])], section, item);
  return last !== undefined && !deletedFactIds.has(recordId(last) ?? '');
}

/** Последняя редакция записи, которую увёл импорт: по более ранней вернулось бы снятое позже. */
function lastLost(history: readonly ItemEdits[], section: Section, item: ProfileItem): ProfileItem | undefined {
  return history
    .filter((edits) => edits.lostToImport)
    .sort((a, b) => b.lostAt - a.lostAt)
    .map((edits) => edits.versions.at(-1))
    .find((version) => version !== undefined && sameItem(section, item, version));
}

/** «О себе» профиля, если кандидат не снимал сам его факт. */
export function standingAbout({ previous, deletedFactIds }: StandingContext): string | undefined {
  const { about, aboutMemoryId } = previous.candidate;
  return deletedFactIds.has(aboutMemoryId ?? '') ? undefined : about;
}

/** Текст источника отклонён снятым фактом — в профиле остаётся то «О себе», которое в нём стоит. */
export function withStandingAbout(planned: ResumeDraft, decided: ResumeDraft, context: StandingContext): ResumeDraft {
  if (!planned.candidate.about || decided.candidate.about || !standingAbout(context)) return decided;
  const { about, aboutMemoryId, aboutOrigin } = context.previous.candidate;
  return {
    ...decided,
    candidate: {
      ...decided.candidate,
      about,
      ...(aboutMemoryId ? { aboutMemoryId } : {}),
      ...(aboutOrigin ? { aboutOrigin } : {}),
    },
  };
}
