import type {
  ResumeComposition,
  ResumeCompositionState,
  ResumeItem,
  ResumeItemRef,
  ResumeItemSection,
  ResumeLang,
  ResumeProjectName,
} from '../../shared/resumeVacancyEdits';
import { projectPlaceName } from './resumeProjectEmployer';
import { relevanceScore, type ResumeRelevance } from './resumeRelevance';
import { fitsSheet, rankOf, sheetVolume, type SheetCheck } from './resumeSheetVolume';
import type { ResumeDocument, ResumeProject, TargetedResumeSlice } from './resumeStudioTypes';
import type { TargetedResumeVolume } from './resumeTargetedVolume';

type ProjectNames = Readonly<Record<string, ResumeProjectName>>;

const bulletId = (placeId: string, memoryId: string) => `bullet:${placeId}:${memoryId}`;
const sectionId = (section: ResumeItemSection, id: string) => `${section}:${id}`;

/** Всё, что в резюме можно убрать или вернуть, в порядке листа. */
function itemsOf(document: ResumeDocument): ResumeItem[] {
  const named = (section: ResumeItemSection, items: ReadonlyArray<{ id: string; name: string }>) =>
    items.map(({ id, name }): ResumeItem => ({ id: sectionId(section, id), section, text: name }));
  return [
    ...document.experience.flatMap((place) =>
      place.bullets.map((bullet): ResumeItem => ({
        id: bulletId(place.id, bullet.memoryId),
        section: 'experience',
        place: { id: place.id, name: place.employer?.value ?? place.title?.value ?? '' },
        text: bullet.value,
      })),
    ),
    ...named(
      'projects',
      (document.projects ?? []).map(({ id, name }) => ({ id, name: name.value })),
    ),
    ...named('skills', document.skills ?? []),
    ...named('certifications', document.certifications ?? []),
    ...named('courses', document.courses ?? []),
  ];
}

function inOrderOf<T extends { readonly id: string }>(ids: ReadonlySet<string>, items: T[]): T[] {
  const order = [...ids];
  const at = ({ id }: T) => order.indexOf(sectionId('certifications', id));
  return items.sort((left, right) => at(left) - at(right));
}

function onlyItems(document: ResumeDocument, ids: ReadonlySet<string>): ResumeDocument {
  const kept = <T extends { readonly id: string }>(
    section: ResumeItemSection,
    items: readonly T[],
  ) => items.filter(({ id }) => ids.has(sectionId(section, id)));
  return {
    ...document,
    experience: document.experience.map((place) => ({
      ...place,
      bullets: place.bullets.filter(({ memoryId }) => ids.has(bulletId(place.id, memoryId))),
    })),
    ...(document.projects ? { projects: kept('projects', document.projects) } : {}),
    ...(document.skills ? { skills: kept('skills', document.skills) } : {}),
    // Отбор ставит сертификаты по важности: порядок показанного листа сохраняется.
    ...(document.certifications
      ? { certifications: inOrderOf(ids, kept('certifications', document.certifications)) }
      : {}),
    ...(document.courses ? { courses: kept('courses', document.courses) } : {}),
  };
}

const sectionOf = (id: string) => id.slice(0, id.indexOf(':'));
const refOf = ({ id, text }: ResumeItem): ResumeItemRef => ({ id, text });

/** Правка профиля может сменить номер строки: тогда она узнаётся по тексту. Удалённой нет ни там, ни там. */
function present(
  items: readonly ResumeItem[],
  refs: readonly ResumeItemRef[],
  /** Убранное кандидатом: по одному тексту его не возвращаем. */
  removed: ReadonlySet<string> = new Set(),
): Set<string> {
  const ids = new Set(items.map(({ id }) => id));
  // Строку, у которой есть своя ссылка, ссылка с тем же текстом не занимает.
  const taken = new Set([...removed, ...refs.map(({ id }) => id).filter((id) => ids.has(id))]);
  return new Set(
    refs.flatMap((ref) => {
      if (ids.has(ref.id)) return [ref.id];
      const same = items.find(
        ({ id, text }) =>
          !taken.has(id) && sectionOf(id) === sectionOf(ref.id) && text === ref.text,
      );
      if (!same) return [];
      taken.add(same.id);
      return [same.id];
    }),
  );
}

/** Что уступит место: сначала разделы без связи с вакансией, затем самый слабый пункт опыта. */
function weakestFree(
  document: ResumeDocument,
  pinned: ReadonlySet<string>,
  relevance: ResumeRelevance,
): string | null {
  const free = itemsOf(document).filter(({ id }) => !pinned.has(id));
  for (const section of ['courses', 'projects', 'skills'] as const) {
    const idle = free
      .filter((item) => item.section === section && relevanceScore(relevance, item.text) === 0)
      .at(-1);
    if (idle) return idle.id;
  }
  const bullets = document.experience.flatMap((place) =>
    place.bullets.map((bullet) => ({
      id: bulletId(place.id, bullet.memoryId),
      only: place.bullets.length === 1,
      rank: rankOf(bullet, relevance),
    })),
  );
  const weakest = bullets
    .filter(({ id, only }) => !only && !pinned.has(id))
    .reduce<(typeof bullets)[number] | null>(
      (found, item) => (!found || item.rank <= found.rank ? item : found),
      null,
    );
  return weakest?.id ?? free.at(-1)?.id ?? null;
}

interface Fitted {
  readonly document: ResumeDocument;
  readonly fits: boolean;
}

function fitted(
  source: ResumeDocument,
  kept: ReadonlySet<string>,
  pinned: ReadonlySet<string>,
  relevance: ResumeRelevance,
  fits: SheetCheck,
): Fitted {
  let ids = kept;
  let document = onlyItems(source, ids);
  while (!fits(document)) {
    const weak = weakestFree(document, pinned, relevance);
    if (!weak) return { document, fits: false };
    ids = new Set([...ids].filter((id) => id !== weak));
    document = onlyItems(source, ids);
  }
  return { document, fits: true };
}

/** Резюме в составе, который выбрал кандидат: разбор вакансии его больше не меняет. */
export function composedResume(
  slice: TargetedResumeSlice,
  composition: ResumeComposition,
  relevance: ResumeRelevance,
  fits: SheetCheck = fitsSheet,
): TargetedResumeVolume {
  const items = itemsOf(slice.document);
  const removed = present(items, composition.removed);
  const kept = present(items, composition.kept, removed);
  const pinned = present(items, composition.pinned, removed);
  const { document } = fitted(slice.document, kept, pinned, relevance, fits);
  return sheetVolume(slice, document, fits);
}

export type CompositionRefusal = 'stale' | 'full';

/**
 * Состав после решения кандидата. Первое решение закрепляет показанный лист целиком; возвращённому
 * уступает то, что кандидат сам не возвращал. Уступить нечему — `full`, прежний состав остаётся.
 */
export function decideComposition(
  source: ResumeDocument,
  shown: ResumeDocument,
  current: ResumeComposition | undefined,
  decision: { readonly action: 'remove' | 'return'; readonly id: string },
  relevance: ResumeRelevance,
  fitsOn: SheetCheck = fitsSheet,
): ResumeComposition | CompositionRefusal {
  const items = itemsOf(source);
  const { id } = decision;
  if (!items.some((item) => item.id === id)) return 'stale';
  const others = (ids: ReadonlySet<string>) => [...ids].filter((item) => item !== id);
  const before = present(items, itemsOf(shown).map(refOf));
  const removed = present(items, current?.removed ?? []);
  const displaced = present(items, current?.displaced ?? [], removed);
  const lost = [...present(items, current?.kept ?? [], removed)].filter(
    (item) => !before.has(item),
  );
  const back = decision.action === 'return' ? [id] : [];
  const pinned = new Set([...others(present(items, current?.pinned ?? [], removed)), ...back]);
  const { document, fits } = fitted(
    source,
    new Set([...others(before), ...back]),
    pinned,
    relevance,
    fitsOn,
  );
  if (!fits && back.length > 0) return 'full';
  const after = new Set(itemsOf(document).map((item) => item.id));
  const gone = new Set(
    [...displaced, ...lost, ...before].filter((item) => item !== id && !after.has(item)),
  );
  const out = new Set([...others(removed), ...(decision.action === 'remove' ? [id] : [])]);
  const refs = (ids: ReadonlySet<string>) =>
    [...ids].flatMap((item) => items.filter((known) => known.id === item).map(refOf));
  return { kept: refs(after), pinned: refs(pinned), displaced: refs(gone), removed: refs(out) };
}

/** Два названия проекта: из профиля и как у места работы; выбирать не из чего — нет. */
function namesOf(
  project: ResumeProject,
  source: ResumeDocument,
  shown: ResumeDocument,
  lang: ResumeLang,
  chosen: ResumeProjectName | undefined,
): ResumeItem['names'] {
  const profile = project.employer?.value;
  const place = projectPlaceName(project, source, lang);
  if (!profile || !place || profile === place) return undefined;
  const now = shown.projects?.find(({ id }) => id === project.id)?.employer?.value;
  if (now !== place && chosen !== 'profile') return undefined;
  return { profile, place, chosen: chosen ?? 'place' };
}

/** Что вошло в показанный лист и что из профиля в него не вошло. */
export function compositionState(
  source: ResumeDocument,
  shown: ResumeDocument,
  lang: ResumeLang,
  composition: ResumeComposition | undefined,
  projectNames: ProjectNames = {},
): ResumeCompositionState {
  const items = itemsOf(source).map((item): ResumeItem => {
    const project = source.projects?.find(({ id }) => sectionId('projects', id) === item.id);
    const names = project && namesOf(project, source, shown, lang, projectNames[project.id]);
    return names ? { ...item, names } : item;
  });
  const inside = present(items, itemsOf(shown).map(refOf));
  const out = items.filter(({ id }) => !inside.has(id));
  const removed = present(items, composition?.removed ?? []);
  const known = [...(composition?.displaced ?? []), ...(composition?.kept ?? [])];
  const gone = present(items, known, removed);
  return {
    changed: Boolean(composition) || Object.keys(projectNames).length > 0,
    included: [...inside].flatMap((id) => items.filter((item) => item.id === id)),
    // Вытесненное — первым: человек сразу видит, чего не стало.
    left: [
      ...out.flatMap((item) => (gone.has(item.id) ? [{ ...item, displaced: true as const }] : [])),
      ...out.filter(({ id }) => !gone.has(id)),
    ],
  };
}

/** Выбранное кандидатом название места проекта; остальные — как собраны. */
export function withProjectNames(
  document: ResumeDocument,
  source: ResumeDocument,
  names: ProjectNames = {},
): ResumeDocument {
  if (!document.projects || !Object.values(names).includes('profile')) return document;
  return {
    ...document,
    projects: document.projects.map((project) => {
      const own = source.projects?.find(({ id }) => id === project.id)?.employer;
      return own && names[project.id] === 'profile' ? { ...project, employer: own } : project;
    }),
  };
}

/** Номер проекта из номера строки. */
export const projectIdOf = (itemId: string): string => itemId.slice(itemId.indexOf(':') + 1);
