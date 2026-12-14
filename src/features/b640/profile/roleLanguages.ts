import type { RoleResumeLanguages } from '../../../../shared/b640RoleResumeLanguages';
import type { ResumeStudioView } from '../../resume/resumeTypes';

/** Свой список языков роли; `null` — кандидат не менял, берём языки профиля. */
export function chosenLanguages(
  items: readonly RoleResumeLanguages[],
  title: string,
): readonly string[] | null {
  return items.find((item) => item.title === title)?.languages ?? null;
}

/** Профиль с языками роли. Отмеченные, убранные потом из профиля, не возвращаются. */
export function withRoleLanguages(
  view: ResumeStudioView,
  chosen: readonly string[] | null,
): ResumeStudioView {
  const draft = view.draft;
  if (!draft || !chosen) return view;
  const languages = (draft.languages ?? []).filter((item) =>
    chosen.includes((item.name ?? '').trim()),
  );
  return languages.length > 0 ? { ...view, draft: { ...draft, languages } } : view;
}

/** Отмечено всё — `null`, чтобы новые языки профиля попадали в резюме сами. */
export function languagesToSave(
  all: readonly string[],
  chosen: readonly string[],
): readonly string[] | null {
  return all.every((name) => chosen.includes(name)) ? null : chosen;
}
