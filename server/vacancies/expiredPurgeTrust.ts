/**
 * B878 22.12: снятию можно верить, только если источник после него успешно опрошен и жив:
 * у источника есть открытые вакансии, а последнее чтение — удачное и позже снятия.
 * Иначе это может быть ошибка проверки ссылок (darktrace: адрес без имени доски всегда 404).
 */
import type { DatabaseSync } from 'node:sqlite';
import {
  isHeldBackFromPurge,
  isUnreadWorkdaySite,
  isUnverifiedHeadExpiry,
} from './headFalseExpiry';

export function createExpiryTrust(database: DatabaseSync) {
  const state = database.prepare(
    `SELECT 1 FROM vacancy_source_state
      WHERE source_id = ? AND last_status = 'healthy' AND last_sync_at > ?`,
  );
  const openRow = database.prepare(
    'SELECT 1 FROM vacancy_pool_index WHERE source_id = ? AND expired = 0 LIMIT 1',
  );
  return (vacancyId: string, sourceId: string, expiredAt: string, url: string): boolean =>
    !isUnreadWorkdaySite(sourceId, url) &&
    !isHeldBackFromPurge(vacancyId) &&
    !isUnverifiedHeadExpiry(vacancyId, expiredAt) &&
    openRow.get(sourceId) !== undefined &&
    state.get(sourceId, expiredAt) !== undefined;
}
