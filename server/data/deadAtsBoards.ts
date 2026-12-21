import type { DatabaseSync } from 'node:sqlite';
import {
  COMPANY_DIRECTORY_DEAD_ATS_BOARDS_MIGRATION,
  COMPANY_DIRECTORY_TABLE,
} from './companyDirectorySchema';

/**
 * B901 (прод 21.12): проверка «есть ли что править» шла по `status = 'active'` и читала весь индекс
 * статуса, 1,24 млн строк, 14 с на каждом старте веба. Ищем по индексу доски (провайдер + slug без
 * учёта регистра), а точное совпадение slug проверяем отдельным условием.
 */
export const DEAD_ATS_BOARD_GUARD_SQL = `SELECT 1 FROM ${COMPANY_DIRECTORY_TABLE}
WHERE ats_provider = ? AND ats_slug = ? COLLATE NOCASE AND ats_slug = ? AND status = 'active' LIMIT 1`;

const BOARD_PAIR = /\('([^']+)',\s*'([^']+)'\)/gu;

function deadBoards(): [string, string][] {
  return [...COMPANY_DIRECTORY_DEAD_ATS_BOARDS_MIGRATION.matchAll(BOARD_PAIR)].map(
    (match) => [match[1] as string, match[2] as string],
  );
}

export function hasActiveDeadAtsBoards(database: DatabaseSync): boolean {
  const statement = database.prepare(DEAD_ATS_BOARD_GUARD_SQL);
  return deadBoards().some(([provider, slug]) => statement.get(provider, slug, slug) !== undefined);
}
