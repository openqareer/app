import {
  HH_RESUME_FRESH_MS,
  HH_REVIEW_TEXT_MAX_LENGTH,
  hhPlacesUnchecked,
  hhSectionsRead,
  type HhResumeContent,
  type HhResumeSections,
  type HhResumeSnapshot,
  type HhResumeSummary,
  type HhResumeVisibility,
} from '../../shared/hhCandidateSession';
import { hhContentAsRead } from './hhSpoiledCopies';

/** B982: чтение резюме hh.ru для автооткликов — текст целиком и видимость, со своей датой у каждого. */

function isWhole(sections: HhResumeSections | undefined): sections is HhResumeSections {
  return hhSectionsRead(sections) && sections.placesComplete !== false && !hhPlacesUnchecked(sections);
}

/** Резюме прочитано целиком и видимость известна: только такое можно показать и подтвердить. */
export function hhWholeRead(snapshot: HhResumeSnapshot, resumeId: string): { readonly sections: HhResumeSections; readonly isHidden: boolean } | null {
  const content = hhContentAsRead(snapshot, resumeId);
  if (!content?.visibility || !isWhole(content.sections)) return null;
  return { sections: content.sections, isHidden: content.visibility === 'hidden' };
}

/** Без даты прочитанное считается старым; дата из будущего — тоже. */
export function isHhResumeFresh(snapshot: HhResumeSnapshot, resumeId: string, now: Date): boolean {
  const age = now.getTime() - Date.parse(hhContentAsRead(snapshot, resumeId)?.checkedAt ?? '');
  return age >= 0 && age < HH_RESUME_FRESH_MS;
}

export interface HhResumeReading {
  /** Список резюме, если его читали вместе с текстом. */
  readonly resumes?: readonly HhResumeSummary[];
  readonly resume: HhResumeContent;
  readonly visibility: HhResumeVisibility;
}

/** Снимок с этим чтением; `null` — прочитано не целиком или такого резюме в списке нет: прежнее остаётся. */
export function withHhReading(previous: HhResumeSnapshot | null, { resumes, resume, visibility }: HhResumeReading, now: Date): HhResumeSnapshot | null {
  const listed = resumes ?? previous?.resumes ?? [];
  const ids = new Set(listed.map(({ id }) => id));
  if (!ids.has(resume.id) || !isWhole(resume.sections)) return null;
  const read: HhResumeContent = { ...resume, visibility, checkedAt: now.toISOString() };
  const selected = previous?.selected && ids.has(previous.selected.id) ? previous.selected : null;
  // Страница видимости точнее прежней пометки списка.
  const seen = ({ hidden: _hidden, ...summary }: HhResumeSummary): HhResumeSummary => summary;
  const isShown = visibility === 'visible';
  const others = (previous?.contents ?? []).filter(({ id }) => id !== resume.id && ids.has(id));
  return {
    ...previous,
    resumes: listed.map((item) => (isShown && item.id === resume.id ? seen(item) : item)),
    selected: selected?.id === resume.id ? read : selected,
    contents: [{ ...read, text: read.text.slice(0, HH_REVIEW_TEXT_MAX_LENGTH) }, ...others],
    readAt: previous?.readAt ?? now.toISOString(),
  };
}

/** Скрыто на hh.ru: по странице видимости или по списку резюме. */
export function isHhResumeHidden(snapshot: HhResumeSnapshot, { id, hidden }: HhResumeSummary): boolean {
  return hidden === true || hhContentAsRead(snapshot, id)?.visibility === 'hidden';
}

/** Обычное чтение видимости не знает: прежние видимость и дата остаются, поэтому старое свежим не станет. */
export function withHhReadingsKept(previous: HhResumeSnapshot | null, next: HhResumeSnapshot): HhResumeSnapshot {
  if (!previous) return next;
  const kept = (content: HhResumeContent): HhResumeContent => {
    const { visibility, checkedAt } = hhContentAsRead(previous, content.id) ?? {};
    return content.checkedAt || !visibility || !checkedAt ? content : { ...content, visibility, checkedAt };
  };
  return {
    ...next,
    selected: next.selected && kept(next.selected),
    ...(next.contents ? { contents: next.contents.map(kept) } : {}),
  };
}

/** Приложение возвращает выбранное резюме серверу как есть, и этих полей там не ждут. */
export function withoutHhReading({ visibility: _visibility, checkedAt: _checkedAt, ...content }: HhResumeContent): HhResumeContent {
  return content;
}
