/**
 * B878: от вычищенной снятой вакансии остаётся карточка для страницы «вакансия
 * закрыта»: название, компания, город, ссылка, даты, источник. `listed_ms` —
 * когда площадка последний раз отдавала уже вычищенную вакансию.
 */
export const VACANCY_POOL_GONE_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_pool_gone (
  id TEXT PRIMARY KEY,
  expired_at TEXT NOT NULL,
  first_seen_ms INTEGER,
  listed_ms INTEGER,
  record TEXT NOT NULL
) STRICT;
`;
