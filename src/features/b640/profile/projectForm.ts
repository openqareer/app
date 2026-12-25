import { t } from '../../../../shared/i18n/t';
import { monthInputValue } from '../../resume/experienceDate';
import type { ResumeDraft, ResumeProjectInput } from '../../resume/resumeTypes';

export interface ProjectForm {
  readonly name: string;
  readonly employer: string;
  /** `ГГГГ-ММ` или пусто. */
  readonly start: string;
  readonly end: string;
  readonly current: boolean;
  readonly description: string;
  readonly url: string;
}

export type ProjectFormErrors = Partial<Record<'name' | 'period' | 'url', string>>;

export const EMPTY_PROJECT_FORM: ProjectForm = {
  name: '',
  employer: '',
  start: '',
  end: '',
  current: false,
  description: '',
  url: '',
};

export function projectFormOf(entry: ResumeProjectInput): ProjectForm {
  return {
    name: entry.name,
    employer: entry.employer ?? '',
    start: monthInputValue(entry.startDate),
    end: monthInputValue(entry.endDate),
    current: entry.current ?? false,
    description: entry.description ?? '',
    url: entry.url ?? '',
  };
}

/** Адрес без схемы дополняется `https://`; другие схемы сервер не принимает. */
function webAddress(value: string): string | null {
  const text = value.trim();
  const full = /^[a-z][a-z0-9+.-]*:/iu.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(full);
    return url.protocol === 'https:' && url.hostname.includes('.') ? full : null;
  } catch {
    return null;
  }
}

/** `initial` — форма до правки: непотронутый импортный период правке не мешает. */
export function validateProject(
  form: ProjectForm,
  initial: ProjectForm = EMPTY_PROJECT_FORM,
): ProjectFormErrors {
  if (!form.name.trim()) return { name: t('Назовите проект') };
  const periodTouched =
    form.start !== initial.start || form.end !== initial.end || form.current !== initial.current;
  if (periodTouched && !form.current && form.start && form.end && form.end < form.start) {
    return { period: t('Окончание раньше начала') };
  }
  if (form.url.trim() && !webAddress(form.url)) {
    return { url: t('Укажите ссылку, которая начинается с https://') };
  }
  return {};
}

/** Запись из формы: пустые поля не пишутся, непотронутая дата остаётся как была. */
function entryOf(form: ProjectForm, before: ResumeProjectInput): ResumeProjectInput {
  const initial = projectFormOf(before);
  const {
    employer: _e,
    startDate: _s,
    endDate: _f,
    current: _c,
    description: _d,
    url: _u,
    ...kept
  } = before;
  const startDate = form.start === initial.start ? before.startDate : form.start;
  const endDate = form.end === initial.end ? before.endDate : form.end;
  const url = form.url.trim() ? webAddress(form.url) : null;
  return {
    ...kept,
    name: form.name.trim(),
    ...(form.employer.trim() ? { employer: form.employer.trim() } : {}),
    ...(startDate ? { startDate } : {}),
    ...(!form.current && endDate ? { endDate } : {}),
    ...(form.current ? { current: true } : {}),
    ...(form.description.trim() ? { description: form.description.trim() } : {}),
    ...(url ? { url } : {}),
  };
}

const listOf = (draft: ResumeDraft): readonly ResumeProjectInput[] => draft.projects ?? [];

export function applyProject(draft: ResumeDraft, id: string, form: ProjectForm): ResumeDraft {
  return {
    ...draft,
    projects: listOf(draft).map((item) => (item.id === id ? entryOf(form, item) : item)),
  };
}

export function addProject(draft: ResumeDraft, id: string, form: ProjectForm): ResumeDraft {
  return { ...draft, projects: [...listOf(draft), entryOf(form, { id, name: '' })] };
}

export function removeProject(draft: ResumeDraft, id: string): ResumeDraft {
  return { ...draft, projects: listOf(draft).filter((item) => item.id !== id) };
}

/** Вернуть запись: на место той же по ключу, а удалённую — туда, где стояла. */
export function restoreProject(
  draft: ResumeDraft,
  entry: ResumeProjectInput,
  index: number,
): ResumeDraft {
  const list = listOf(draft);
  const projects = list.some((item) => item.id === entry.id)
    ? list.map((item) => (item.id === entry.id ? entry : item))
    : [...list.slice(0, index), entry, ...list.slice(index)];
  return { ...draft, projects };
}
