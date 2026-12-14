/** B854: свой список языков резюме под роль; нет записи — языки профиля. */
export interface RoleResumeLanguages {
  readonly title: string;
  readonly languages: readonly string[];
}

export interface RoleResumeLanguagesView {
  readonly items: readonly RoleResumeLanguages[];
}

// Пределы не уже, чем у профиля (`resumeDraft`): 30 языков, названия до 300 знаков.
export const ROLE_RESUME_TITLE_MAX = 300;
export const ROLE_RESUME_LANGUAGES_MAX = 30;
export const ROLE_RESUME_LANGUAGE_NAME_MAX = 300;
