import {
  hhSectionsRead,
  type HhResumeContent,
  type HhResumeCopy,
  type HhResumeSnapshot,
} from '../../shared/hhCandidateSession';
import type { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { hiddenHhResumeIds, reviewHhResumes, type HhTitleRank } from '../domain/hhResumeReview';
import { hhSpoiledCopyIds, hhWithoutSpoiled, withReplaced } from '../domain/hhSpoiledCopies';
import { candidateRoleFunctionCodes } from '../vacancies/titleParse/candidateRoleFunctions';
import { resolvePoolVacancyCluster } from '../vacancies/poolVacancyCluster';
import { evaluateTitleRole } from '../vacancies/vacancyMatcher';
import type { RouteDeps } from './deps';

/**
 * Резюме hh.ru для вакансии: выбранное кандидатом под неё, а пока не выбрал — подходящее по роли.
 * Общий выбор из «Профиля» остаётся запасным, когда сравнить не с чем.
 */
const CHOICES_MAX = 500;
const ROLE_RANK = { none: 0, partial: 1, target: 2 } as const;

const words = (title: string): ReadonlySet<string> =>
  new Set(title.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);

export function titleRank(vacancyTitle: string): (resumeTitle: string) => HhTitleRank {
  const wanted = words(vacancyTitle);
  return (resumeTitle) => ({
    role: ROLE_RANK[
      evaluateTitleRole(vacancyTitle, [resumeTitle], candidateRoleFunctionCodes([resumeTitle]))
    ],
    words: [...words(resumeTitle)].filter((word) => wanted.has(word)).length,
  });
}

/** B868: неполное чтение (места свёрнуты) не заменяет полное или более длинное. */
export function fullerContent(
  read: HhResumeContent,
  before: HhResumeContent | undefined,
): HhResumeContent {
  if (read.sections?.placesComplete !== false || !before?.sections) return read;
  const { placesComplete, places } = before.sections;
  return placesComplete === true || places.length > read.sections.places.length ? before : read;
}

/** Прочитанное заново заменяет прежнее, остальное остаётся, пока резюме в списке. */
export function mergedContents(
  previous: HhResumeSnapshot | null,
  listed: ReadonlySet<string>,
  read: readonly HhResumeContent[],
): Pick<HhResumeSnapshot, 'contents'> {
  const before = (previous?.contents ?? []).filter((content) => listed.has(content.id));
  const good = new Map(
    before
      .filter((content) => hhSectionsRead(content.sections))
      .map((content) => [content.id, content]),
  );
  // Чтение без опыта или не целиком прочитанное прежде не портит.
  const usable = read.filter((content) => {
    const earlier = good.get(content.id);
    return (
      !earlier || (hhSectionsRead(content.sections) && fullerContent(content, earlier) === content)
    );
  });
  const fresh = new Set(usable.map((content) => content.id));
  const contents = [...usable, ...before.filter((content) => !fresh.has(content.id))];
  return contents.length > 0 ? { contents } : {};
}

export function chooseHhResume(
  snapshot: HhResumeSnapshot,
  vacancyId: string,
  resumeId: string,
): HhResumeSnapshot {
  const { [vacancyId]: _previous, ...others } = snapshot.choices ?? {};
  const kept = Object.entries(others).slice(-(CHOICES_MAX - 1));
  return { ...snapshot, choices: { ...Object.fromEntries(kept), [vacancyId]: resumeId } };
}

/** B787: копию под другую вакансию к этой не предлагаем. */
export function withoutOtherCopies(snapshot: HhResumeSnapshot, vacancyId: string): HhResumeSnapshot {
  const others = new Set(
    Object.entries(snapshot.copies ?? {}).flatMap(([id, copy]) => (id !== vacancyId && copy.copyId ? [copy.copyId] : [])),
  );
  return others.size > 0 ? { ...snapshot, resumes: snapshot.resumes.filter((item) => !others.has(item.id)) } : snapshot;
}

/**
 * B787: незавершённая копия того же исходного резюме с другой вакансии (закрылась, ушла) —
 * её берём вместо нового дубля на hh.ru. Копию, с которой уже ушёл отклик, не берём.
 */
export function reusableCopy(
  snapshot: HhResumeSnapshot,
  vacancyId: string,
  sentResumeIds: ReadonlySet<string>,
): HhResumeCopy | null {
  const sourceId = snapshot.selected?.id;
  if (!sourceId || snapshot.copies?.[vacancyId]) return null;
  const spoiled = hhSpoiledCopyIds(snapshot);
  const found = Object.entries(snapshot.copies ?? {}).find(
    ([id, copy]) =>
      id !== vacancyId &&
      copy.sourceId === sourceId &&
      copy.copyId !== undefined &&
      !spoiled.has(copy.copyId) &&
      !sentResumeIds.has(copy.copyId),
  );
  return found?.[1] ?? null;
}

/** B868: запись в копию не подтвердилась — она не готова, пока заполнение её не перечитает. */
export function unsettleHhCopy(snapshot: HhResumeSnapshot, resumeId: string): HhResumeSnapshot {
  if (!snapshot.copies) return snapshot;
  const copies = Object.fromEntries(
    Object.entries(snapshot.copies).map(([vacancyId, copy]) => [
      vacancyId,
      copy.copyId === resumeId && copy.stage === 'ready'
        ? { ...copy, stage: 'hidden' as const }
        : copy,
    ]),
  );
  return { ...snapshot, copies };
}

/**
 * Сохранённая под вакансией копия у прежней вакансии больше не числится (перепривязка).
 * B868: и выбор её там снимается — иначе прежняя вакансия отправила бы чужой текст.
 */
export function saveHhCopy(snapshot: HhResumeSnapshot, vacancyId: string, copy: HhResumeCopy | null): HhResumeSnapshot {
  const { [vacancyId]: _previous, ...others } = snapshot.copies ?? {};
  const moved = copy?.copyId;
  const kept = Object.fromEntries(
    Object.entries(others)
      .filter(([, other]) => !moved || other.copyId !== moved)
      .slice(-(CHOICES_MAX - 1)),
  );
  const choices = Object.entries(snapshot.choices ?? {}).filter(
    ([id, chosen]) => id === vacancyId || chosen !== moved,
  );
  return {
    ...withReplaced(snapshot, copy?.replaces),
    copies: copy ? { ...kept, [vacancyId]: copy } : kept,
    ...(snapshot.choices ? { choices: Object.fromEntries(choices) } : {}),
  };
}

function contentOf(snapshot: HhResumeSnapshot, resumeId: string): HhResumeContent | null {
  const found = [
    ...(snapshot.selected ? [snapshot.selected] : []),
    ...(snapshot.contents ?? []),
  ].filter((content) => content.id === resumeId);
  const content = found.find((item) => hhSectionsRead(item.sections)) ?? found[0];
  const title = snapshot.resumes.find((item) => item.id === resumeId)?.title;
  // Ещё не читали: известны только номер и заголовок.
  return content ?? (title ? { id: resumeId, title, text: '' } : null);
}

/**
 * B982: снимок для ручного отклика кандидата. Отклик уже отправляли этим резюме — оно остаётся,
 * даже если скрыто: начатое не меняем.
 */
export function candidateResumesFor(
  deps: Pick<RouteDeps, 'multiSourceEngine'>,
  hh: Pick<SqliteHhSessionRepository, 'attemptedResumeIds'>,
  candidateId: string,
  snapshot: HhResumeSnapshot,
  vacancyId: string,
): HhResumeSnapshot {
  const started = hh.attemptedResumeIds(candidateId, vacancyId);
  const hidden = new Set([...hiddenHhResumeIds(snapshot)].filter((id) => !started.has(id)));
  return resumesForVacancy(deps, snapshot, vacancyId, hidden);
}

/** Снимок, где `selected` — резюме этой вакансии. */
export function resumesForVacancy(
  deps: Pick<RouteDeps, 'multiSourceEngine'>,
  read: HhResumeSnapshot,
  vacancyId: string,
  /** B982: скрытое само не берётся; автоотклик выбирает из подтверждённых, там скрытое годится. */
  hidden: ReadonlySet<string> = hiddenHhResumeIds(read),
): HhResumeSnapshot {
  const snapshot = hhWithoutSpoiled(read);
  const chosen = snapshot.choices?.[vacancyId];
  const listed = chosen && snapshot.resumes.some((item) => item.id === chosen) ? chosen : null;
  const cluster = listed ? undefined : resolvePoolVacancyCluster(deps.multiSourceEngine, vacancyId);
  const fitting = cluster
    ? reviewHhResumes(withoutOtherCopies(snapshot, vacancyId), cluster.skills, titleRank(cluster.canonicalTitle), hidden).recommendedId
    : null;
  // B868: общий выбор — копия, переписанная под другую вакансию: здесь берётся её исходное.
  const common = snapshot.selected?.id;
  const elsewhere = Object.entries(snapshot.copies ?? {}).find(
    ([other, copy]) => other !== vacancyId && copy.copyId === common,
  )?.[1].sourceId;
  // B982: скрытое уходит, только когда кандидат сам выбрал его под эту вакансию.
  // Копия под другую вакансию не берётся и тогда, когда скрыто её исходное.
  const usual = elsewhere ?? common;
  const fallback = usual !== undefined && !hidden.has(usual) ? usual : undefined;
  const id = listed ?? fitting ?? fallback;
  // Список — как на hh.ru: копии с двумя версиями в нём остаются, выбрать их нельзя.
  return { ...read, selected: id ? contentOf(snapshot, id) : null };
}
