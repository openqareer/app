import { mcfPartsEnabled, MYCAREERSFUTURE_SOURCE_ID } from './freehire/myCareersFutureFeed';
import { sharedWalkStore } from './freehire/walkStore';
import { PLATFORM_IDS } from './platforms/flags';
import type { StalePlatform } from './platformStaleness';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import type { SourceSyncOutcome, SyncTickStats } from './multiSourceVacancyEngine';

/**
 * B886: площадки и крупные ленты без полного чтения берутся сверх волны, когда вышел срок. В общей
 * волне 24.12 они ждали за 16 тыс. площадок: одно чтение за полтора часа у JobTech и EURES, за
 * восемь часов у Himalayas, «Работы России» и MyCareersFuture.
 */
export const SIDE_LANE_SOURCE_IDS: ReadonlySet<string> = new Set([
  ...PLATFORM_IDS.map((id) => `src-fh-${id}`),
  'src-himalayas-api',
  'src-trudvsem',
  'src-fh-mycareersfuture',
  // Indeed в общей волне ждал за тысячами площадок.
  'src-indeed',
]);

/** Столько чтений полосы идёт одновременно и начинается за такт: записи у них крупные. */
export const SIDE_LANE_WIDTH = 2;

/**
 * `OPENQAREER_PLATFORM_LANE=off` возвращает эти источники в общую волну — кроме MyCareersFuture,
 * пока она читается порциями: в волне она ждала очереди до 12 часов. Её место снимает
 * `OPENQAREER_MCF_PARTS=off`.
 */
export const sideLaneEnabled = (env: NodeJS.ProcessEnv = process.env): boolean =>
  env.OPENQAREER_PLATFORM_LANE?.trim() !== 'off';

const lastMs = (source: VacancySourceConfig): number => Date.parse(source.lastSyncAt ?? '') || 0;
const dueMs = (source: VacancySourceConfig): number =>
  lastMs(source) + source.refreshIntervalMinutes * 60_000;

/**
 * MyCareersFuture порциями читается часами: своё место, чтобы площадки не ждали. В памяти у неё
 * одна порция, остальные ленты полосы и так читаются порциями.
 */
/** B886: отдых MyCareersFuture порциями после полного обхода или отказа площадки. */
export const restsAfterWalk = (id: string, nowMs: number): boolean =>
  id === MYCAREERSFUTURE_SOURCE_ID &&
  mcfPartsEnabled() &&
  nowMs < (sharedWalkStore.restingUntil() ?? 0);

const ownSeat = (id: string): boolean => id === MYCAREERSFUTURE_SOURCE_ID && mcfPartsEnabled();

/** `ready` — те, кому пора и можно; первой идёт самая просроченная. */
export function pickSideLane(
  ready: readonly VacancySourceConfig[],
  running: Iterable<string>,
): VacancySourceConfig[] {
  const busyIds = new Set(running);
  const busy = [...busyIds].filter((id) => SIDE_LANE_SOURCE_IDS.has(id) && !ownSeat(id)).length;
  const side = ready.filter(({ id }) => SIDE_LANE_SOURCE_IDS.has(id));
  const own = side.filter(({ id }) => ownSeat(id) && !busyIds.has(id));
  const shared = side
    .filter(({ id }) => !ownSeat(id))
    .sort((left, right) => dueMs(left) - dueMs(right))
    .slice(0, Math.max(0, SIDE_LANE_WIDTH - busy));
  return [...own, ...shared];
}

/** Минуты с прошлого чтения — в журнал; `null` у ни разу не читанного. */
export function minutesSinceRead(source: VacancySourceConfig, nowMs: number): number | null {
  const last = lastMs(source);
  return last ? Math.round((nowMs - last) / 60_000) : null;
}

/**
 * Кому пора: выдача hh — сверх всего (B929: раз в 20 минут; 23.12 перед ней ждали 1 836 площадок, и
 * приток упал с 10 000 до 1 600), боковая полоса — тоже, остальные — в общую очередь.
 */
export function splitLanes(
  ready: readonly VacancySourceConfig[],
  running: Iterable<string>,
  aside: boolean = sideLaneEnabled(),
) {
  const hhSearch = ready.filter((source) => source.type === 'hh_search');
  const beside = ({ id }: VacancySourceConfig): boolean =>
    SIDE_LANE_SOURCE_IDS.has(id) && (aside || ownSeat(id));
  const side = pickSideLane(ready.filter(beside), running);
  const queued = ready.filter((source) => source.type !== 'hh_search' && !beside(source));
  return { hhSearch, side, queued };
}

interface SideRead {
  readonly sourceId: string;
  readonly status: string;
  readonly kept: number;
  readonly sinceMinutes?: number | null;
}

/**
 * Журнал (сколько минут прошло между чтениями каждой площадки) и общий отчёт о чтениях полосы.
 * Учёт свой: следующий такт их не ждёт, а остановка дожидается.
 */
/** Такт чтения и то, что он оставляет после себя. */
export interface SyncWaveEngine {
  syncDue(nowMs?: number): Promise<SourceSyncOutcome[]>;
  getLastTickStats?(): SyncTickStats | undefined;
  /** B886: чтения сверх волны, начатые последним `syncDue`. */
  sideReads?(): Promise<SourceSyncOutcome[]>;
  reportStalePlatforms?(): readonly StalePlatform[];
}

export function logStalePlatforms(
  engine: SyncWaveEngine,
  log: { warn(fields: object, message: string): void },
): void {
  for (const platform of engine.reportStalePlatforms?.() ?? []) {
    log.warn(platform, 'platform-not-read-over-a-day');
  }
}

export function followSideReads<T extends SideRead>(
  reads: Promise<T[]> | undefined,
  log: { info(fields: object, message: string): void },
  report: (outcomes: T[]) => Promise<unknown>,
): Promise<unknown> {
  return Promise.resolve(reads).then((outcomes) => {
    for (const { sourceId, status, kept, sinceMinutes } of outcomes ?? []) {
      log.info({ sourceId, status, kept, sinceMinutes }, 'side-lane-read');
    }
    return outcomes?.length ? report(outcomes) : undefined;
  });
}
