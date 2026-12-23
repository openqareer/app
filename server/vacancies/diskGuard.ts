/**
 * B878: предохранитель. Меньше 6 ГБ запаса — пул не принимает новые вакансии
 * и производные таблицы не строятся; проверка закрытия, чистка, веб и записи
 * людей продолжают работать.
 *
 * Запас — свободное место на диске плюс свободные страницы внутри базы
 * (freelist): после чистки и пережатия файл не уменьшается, а новые записи
 * занимают эти страницы, не растя файл. Диск при этом не может опускаться ниже
 * жёсткого порога: WAL, временные файлы выкатки и копии лежат вне базы. Приёму
 * и текстам вдобавок нужно на самом диске `BACKUP_DISK_MB` (B908).
 */
import type { DatabaseSync } from 'node:sqlite';
import { readDiskCapacity } from './diskCapacity';

/** Запас (диск + freelist), с которого приём останавливается. */
export const CRITICAL_FREE_MB = 6 * 1024;
/**
 * Жёсткий порог по самому диску: WAL до 900 МБ (`REPACK_MAX_WAL_MB`), временные
 * файлы выкатки и сортировок (17.12 убрали 2,8 ГБ) и запас на копии.
 */
export const HARD_FLOOR_MB = 4 * 1024;
/**
 * B908: ниже этого свободного места самого диска встаёт загрузка: ночной копии людей
 * (`openqareer-db-backup`) и росту WAL нужен диск, свободные страницы базы им не помогают.
 */
export const BACKUP_DISK_MB = 6 * 1024;
const CACHE_MS = 60_000;
const BYTES_PER_MB = 1024 * 1024;

export interface PoolRoom {
  readonly diskFreeMb: number;
  readonly freelistMb: number;
  /** Диск плюс freelist. */
  readonly roomMb: number;
}

type Source = DatabaseSync | string | null | undefined;

const readings = new Map<string, { at: number; room: PoolRoom | undefined }>();

/** Свободные страницы базы: поле заголовка, чтение не обходит таблицы. */
export function freelistMb(database: DatabaseSync): number {
  const count = database.prepare('PRAGMA freelist_count').get() as { freelist_count: number };
  const size = database.prepare('PRAGMA page_size').get() as { page_size: number };
  return Math.round((count.freelist_count * size.page_size) / BYTES_PER_MB);
}

function pathOf(source: Source): string | undefined {
  const path = typeof source === 'object' && source !== null ? source.location() : source;
  return !path || path === ':memory:' ? undefined : path;
}

/** Запас пула; `undefined` — места не узнать (`:memory:`, нет доступа). Раз в минуту. */
export function poolRoom(
  source: Source,
  read: typeof readDiskCapacity = readDiskCapacity,
  now: () => number = Date.now,
  freelist: (database: DatabaseSync) => number = readFreelist,
): PoolRoom | undefined {
  const path = pathOf(source);
  if (!path) return undefined;
  const cached = readings.get(path);
  if (cached && now() - cached.at < CACHE_MS) return cached.room;
  const disk = read(path);
  const free = typeof source === 'object' && source !== null ? freelist(source) : 0;
  const room = disk && {
    diskFreeMb: disk.diskFreeMb,
    freelistMb: free,
    roomMb: disk.diskFreeMb + free,
  };
  readings.set(path, { at: now(), room });
  return room;
}

function readFreelist(database: DatabaseSync): number {
  try {
    return freelistMb(database);
  } catch {
    return 0;
  }
}

/** Хватает ли запаса на `needMb` и не ниже ли жёсткого порога сам диск. Неизвестно — хватает. */
export function hasRoomMb(
  source: Source,
  needMb: number,
  read?: typeof readDiskCapacity,
  now?: () => number,
  freelist?: (database: DatabaseSync) => number,
): boolean {
  const room = poolRoom(source, read, now, freelist);
  return !room || (room.diskFreeMb >= HARD_FLOOR_MB && room.roomMb >= needMb);
}

/** Для записей, растящих базу: запаса хватает на `needMb` и на диске есть место ночной копии. */
export function hasWriteRoomMb(
  source: Source,
  needMb: number,
  read?: typeof readDiskCapacity,
  now?: () => number,
  freelist?: (database: DatabaseSync) => number,
): boolean {
  const room = poolRoom(source, read, now, freelist);
  return !room || (room.diskFreeMb >= BACKUP_DISK_MB && room.roomMb >= needMb);
}

export function freeSpaceCritical(
  source: Source,
  read?: typeof readDiskCapacity,
  now?: () => number,
  freelist?: (database: DatabaseSync) => number,
): boolean {
  return !hasWriteRoomMb(source, CRITICAL_FREE_MB, read, now, freelist);
}
