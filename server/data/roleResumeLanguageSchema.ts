/** B854: выбранные кандидатом языки резюме под роль; новая таблица, существующие не меняются. */
export const ROLE_RESUME_LANGUAGES_TABLE = `
CREATE TABLE IF NOT EXISTS candidate_role_resume_languages (
  candidate_id TEXT NOT NULL,
  title TEXT NOT NULL,
  languages TEXT NOT NULL,
  PRIMARY KEY (candidate_id, title)
) STRICT;
`;
