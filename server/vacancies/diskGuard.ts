/**
 * B878: предохранитель. Меньше 8 ГБ свободных — пул не принимает новые вакансии
 * и производные таблицы не строятся; проверка закрытия, чистка, веб и записи
 * людей продолжают работать.
 */
import { readDiskCapacity } from './diskCapacity';

export const CRITICAL_FREE_MB = 8 * 1024;
const CACHE_MS = 60_000;

const readings = new Map<string, { at: number; critical: boolean }>();

export function freeSpaceCritical(
  databasePath: string | null | undefined,
  read: typeof readDiskCapacity = readDiskCapacity,
  now: () => number = Date.now,
): boolean {
  if (!databasePath || databasePath === ':memory:') return false;
  const cached = readings.get(databasePath);
  if (cached && now() - cached.at < CACHE_MS) return cached.critical;
  const disk = read(databasePath);
  const critical = disk !== undefined && disk.diskFreeMb < CRITICAL_FREE_MB;
  readings.set(databasePath, { at: now(), critical });
  return critical;
}
