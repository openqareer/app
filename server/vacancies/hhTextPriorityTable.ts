import type { DatabaseSync, StatementSync } from 'node:sqlite';

/**
 * Подборки кандидатов первыми в очереди дочитывания текста hh (01.11). HTTP пишет
 * id подборки, которой ещё нужен процент; воркер обслуживания читает голову очереди
 * раньше каталога и убирает строку после попытки. Отдельная таблица: в большие
 * таблицы колонки не добавляются.
 */
export const HH_TEXT_PRIORITY_TABLE = `
CREATE TABLE IF NOT EXISTS hh_text_priority (
  vacancy_id TEXT PRIMARY KEY,
  rank INTEGER NOT NULL,
  requested_ms INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS hh_text_priority_order ON hh_text_priority (rank, requested_ms DESC);
CREATE TABLE IF NOT EXISTS hh_text_role_targets (
  candidate_id TEXT PRIMARY KEY,
  function_codes TEXT NOT NULL,
  level_floor INTEGER,
  updated_ms INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS hh_text_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  cursor TEXT
) STRICT;
CREATE TABLE IF NOT EXISTS hh_text_role_position (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  position TEXT NOT NULL
) STRICT;
`;

/** Строк одной подборки за запись: больше, чем у самого широкого тарифа в приоритете. */
export const HH_TEXT_PRIORITY_MAX_IDS = 5_000;

/**
 * B886: место новой карточки hh — после открытых человеком и подборок, раньше ролей и общего
 * обхода. Оба обхода идут от свежих к старым, и пачка поиска, пришедшая посреди круга, ждала
 * следующего: 22.12 через час после записи текст был у 4 из 72 новых карточек.
 */
export const HH_FRESH_TEXT_RANK = 1_000_000;

/** Новая карточка встаёт в очередь той же транзакцией, что и её строка пула. */
export function prepareFreshHhText(database: DatabaseSync): StatementSync {
  return database.prepare(
    `INSERT INTO hh_text_priority (vacancy_id, rank, requested_ms)
     VALUES (?, ${HH_FRESH_TEXT_RANK}, ?) ON CONFLICT(vacancy_id) DO NOTHING`,
  );
}
