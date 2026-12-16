import { getHeapSpaceStatistics } from 'node:v8';
import type { RunningSummary } from '../vacancies/syncStages';

const MB = 1024 * 1024;

export interface MemorySpaces {
  readonly rssMb: number;
  readonly externalMb: number;
  readonly arrayBuffersMb: number;
  readonly oldSpaceMb: number;
  readonly largeObjectSpaceMb: number;
}

/** Где лежат байты вне и внутри кучи: растущее пространство сужает поиск. */
export function memorySpaces(): MemorySpaces {
  const usage = process.memoryUsage();
  const spaces = getHeapSpaceStatistics();
  const used = (name: string): number =>
    Math.round((spaces.find((space) => space.space_name === name)?.space_used_size ?? 0) / MB);
  return {
    rssMb: Math.round(usage.rss / MB),
    externalMb: Math.round(usage.external / MB),
    arrayBuffersMb: Math.round(usage.arrayBuffers / MB),
    oldSpaceMb: used('old_space'),
    largeObjectSpaceMb: used('large_object_space'),
  };
}

/** Что движок говорит о своей памяти: размеры коллекций и где стоят опросы. */
export interface MeasuredEngine {
  memoryStats?(): Record<string, number>;
  runningSummary?(): RunningSummary;
}

export function engineFigures(
  engine: MeasuredEngine,
  inFlight: number,
): { readonly collections: Record<string, number>; readonly running?: RunningSummary } {
  return {
    collections: { ...engine.memoryStats?.(), inFlight },
    running: engine.runningSummary?.(),
  };
}
