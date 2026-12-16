/**
 * B878: от вычищенной снятой вакансии остаётся карточка без текста. По ней
 * страница отвечает «вакансия снята» с той же датой, а вернувшаяся вакансия
 * сохраняет `first_seen_ms` и не выглядит новой.
 */
export const VACANCY_POOL_GONE_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_pool_gone (
  id TEXT PRIMARY KEY,
  expired_at TEXT NOT NULL,
  first_seen_ms INTEGER,
  record TEXT NOT NULL
) STRICT;
`;
