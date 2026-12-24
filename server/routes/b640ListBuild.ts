import type { FastifyRequest } from 'fastify';
import {
  matchedListChoice,
  readMatchedList,
  type MatchedList,
  type MatchedListInput,
} from './matchedVacancyList';

type ListRead = Awaited<ReturnType<typeof readMatchedList>>;

/**
 * Reads whose request was already answered «собираем». The list cache joins builds of the same pool
 * data only, and percents land while a list is built: without this every retry of the screen would
 * start one more build. `choice` holds all the candidate decides, so a hidden vacancy reads anew.
 */
const running = new WeakMap<object, Map<string, Promise<ListRead>>>();

function joined(input: MatchedListInput, log: FastifyRequest['log']): Promise<ListRead> {
  const reads = running.get(input.candidateStore) ?? new Map<string, Promise<ListRead>>();
  running.set(input.candidateStore, reads);
  const key = `${input.candidateId}|${input.seal !== false}|${matchedListChoice(input)}`;
  const known = reads.get(key);
  if (known) return known;
  const read = readMatchedList(input, log).finally(() => reads.delete(key));
  reads.set(key, read);
  return read;
}

/** The list, or `undefined` when it is still being built after `waitMs`; the build goes on. */
export async function readListWithin(
  input: MatchedListInput,
  log: FastifyRequest['log'],
  waitMs: number | undefined,
): Promise<ListRead | undefined> {
  if (waitMs === undefined) return readMatchedList(input, log);
  const read = joined(input, log);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => {
      // Nobody waits for this read any more: its failure goes to the journal.
      read.catch((error: unknown) =>
        log.warn(
          { errorName: error instanceof Error ? error.name : 'UnknownError' },
          'b640-list-build-failed',
        ),
      );
      resolve(undefined);
    }, waitMs);
    timer.unref?.();
  });
  return Promise.race([read, expired]).finally(() => clearTimeout(timer));
}

/** `listMs` is wall time; its phases count only their own work, so the rest is waiting. */
export function listYieldWaitMs(list: Pick<MatchedList, 'listMs' | 'phasesMs'>): number {
  const work = Object.entries(list.phasesMs)
    // `prepareMs` holds these: they ran before the list began.
    .filter(([name]) => !name.startsWith('prepare'))
    .reduce((sum, [, ms]) => sum + ms, 0);
  return Number(Math.max(0, list.listMs - work).toFixed(2));
}
