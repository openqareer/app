import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { FeedPart, FeedPartsEnd } from './freehire/myCareersFutureFeed';
import { censusOfReading, type ReadingCensus } from './sourceHealthVerdict';

/** Список порциями: в памяти одна порция. */
export type ReadingParts = () => AsyncGenerator<FeedPart, FeedPartsEnd>;

export interface PartsRead extends FeedPartsEnd {
  /** Перепись прочитанного этим запуском. */
  readonly census: ReadingCensus;
}

const EMPTY_CENSUS: ReadingCensus = censusOfReading([], 0);

function addCensus(left: ReadingCensus, right: ReadingCensus): ReadingCensus {
  const keys = Object.keys(left) as (keyof ReadingCensus)[];
  return Object.fromEntries(
    keys.map((key) => [key, left[key] + right[key]]),
  ) as unknown as ReadingCensus;
}

/** `next` оборачивает ожидание порции (остановка службы), `write` пишет порцию. */
export async function readParts(
  parts: ReadingParts,
  nowMs: number,
  write: (part: UnifiedVacancy[]) => Promise<void>,
  next: <T>(reading: Promise<T>) => Promise<T>,
): Promise<PartsRead> {
  let census = EMPTY_CENSUS;
  const reading = parts();
  for (;;) {
    const step = await next(reading.next());
    if (step.done) return { ...step.value, census };
    const { vacancies, commit } = step.value;
    census = addCensus(census, censusOfReading(vacancies, nowMs));
    await write(vacancies);
    commit();
  }
}
