import { detailTextSourceFor, isDetailTextSource } from './detailTextSources';
import type { HostPace } from './textLanes';

export interface SourceAt {
  readonly sourceId: string;
  readonly position: number;
}

export interface AskableState {
  readonly sourceIds: readonly string[];
  readonly inFlight: ReadonlySet<string>;
  readonly nextDueAt: ReadonlyMap<string, number>;
  readonly hostPace: HostPace;
  /** Площадки с записями в очереди; `undefined` — хранилище этого не знает. */
  readonly needing: ReadonlySet<string> | undefined;
  readonly priority: ReadonlySet<string>;
  /** Сторож и флаг массовой дочитки пропускают. */
  readonly massOpen: boolean;
  readonly nowMs: number;
}

/** Площадки, которые можно спросить в этот такт. */
export function askableSources(state: AskableState): SourceAt[] {
  const { inFlight, nextDueAt, hostPace, needing, priority, massOpen, nowMs } = state;
  // B901: очередь отсеивает первой и без разбора площадки: из 255 тыс. остаётся около 31 тыс.
  const queued: SourceAt[] = [];
  state.sourceIds.forEach((sourceId, position) => {
    if (!needing || needing.has(sourceId) || priority.has(sourceId))
      queued.push({ sourceId, position });
  });
  return (
    queued
      .filter(({ sourceId }) => isDetailTextSource(sourceId) && !inFlight.has(sourceId))
      .filter(({ sourceId }) => (nextDueAt.get(sourceId) ?? 0) <= nowMs)
      // У площадки без общего темпа пауза хоста записана на неё саму.
      .filter(({ sourceId }) => !hostPace.isWaiting(sourceId, nowMs))
      // Сайтов компаний тысячи: без потока и списка нуждающихся их обход занял бы такт целиком.
      .filter(({ sourceId }) => needing || !detailTextSourceFor(sourceId)?.anySite)
      // B891: сторож и флаг — только для семейств досок; прежние источники работают как до него.
      // Открытую человеком карточку семейства читают всегда.
      .filter(
        ({ sourceId }) =>
          detailTextSourceFor(sourceId)?.family === undefined || priority.has(sourceId) || massOpen,
      )
  );
}

/** Обход проб с места остановки, по кругу. */
export function fromCursor(probes: readonly SourceAt[], cursor: number): SourceAt[] {
  return [
    ...probes.filter(({ position }) => position >= cursor),
    ...probes.filter(({ position }) => position < cursor),
  ];
}
