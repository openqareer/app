import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { readDiskCapacity } from '../diskCapacity';
import { returnNewCards, takeNewCards } from '../newCardPortion';
import type { PlatformId } from './flags';

/**
 * Место под новые площадки ограничено до 03.01 (архитектура, 30.12): вместе не больше 5 000 новых
 * карточек в сутки (UTC) и ни одной, когда на диске меньше 12,5 ГБ. Взятые обновляются как обычно.
 */
const LIMITED: ReadonlySet<PlatformId> = new Set(['trudvsem', 'saramin', 'catho', 'jobkorea']);
export const NEW_PLATFORM_CARDS_PER_DAY = 5_000;
export const NEW_PLATFORM_MIN_FREE_MB = 12_800;
const ENV = 'OPENQAREER_PLATFORMS_NEW_CARDS_PER_DAY';
const PORTION = 'new-platforms';

let freeMb: () => number | undefined = () => undefined;

export function watchPlatformDisk(databasePath: string): void {
  freeMb = () => readDiskCapacity(databasePath)?.diskFreeMb;
}

export function hasPlatformRoom(free: number | undefined): boolean {
  return free === undefined || free >= NEW_PLATFORM_MIN_FREE_MB;
}

export interface NewRoom {
  /** Предел карточек площадки для этого опроса. */
  readonly cap: number;
  /** Вернуть в сутки то, что не взято. */
  settle(taken: number): void;
}

/** Сколько новых может взять этот опрос; у прежних площадок только их общий потолок. */
export function takePlatformRoom(
  id: PlatformId,
  { cap, held, perRead, nowMs }: { cap: number; held: number; perRead: number; nowMs: number },
): NewRoom {
  if (!LIMITED.has(id)) return { cap, settle: () => {} };
  const free = freeMb();
  if (!hasPlatformRoom(free)) {
    console.warn(JSON.stringify({ event: 'platform_disk_stop', platform: id, freeMb: free, held }));
    return { cap: Math.min(cap, held), settle: () => {} };
  }
  const wanted = Math.min(perRead, Math.max(0, cap - held));
  const allowed = takeNewCards(PORTION, ENV, NEW_PLATFORM_CARDS_PER_DAY, wanted, nowMs);
  return {
    cap: Math.min(cap, held + allowed),
    settle: (taken) => returnNewCards(PORTION, allowed - Math.min(taken, allowed), nowMs),
  };
}

export const countNew = (
  vacancies: readonly UnifiedVacancy[],
  known?: (id: string) => UnifiedVacancy | undefined,
): number => vacancies.filter(({ id }) => !known?.(id)).length;
