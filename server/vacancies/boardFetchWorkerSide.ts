import type { SourceFetcher } from './multiSourceVacancyEngine';
import { useRemoteAtsGate } from './atsRequestPacing';
import { useRemoteAtsRobots } from './atsBoardSourceFetchers';
import {
  errorFromWire,
  wireError,
  type BoardReply,
  type BoardRequest,
  type WireError,
} from './boardFetchProtocol';
import type { RobotsPolicy } from './robotsPolicyLoader';
import {
  inStage,
  newSyncRecord,
  providerOfSource,
  runTracked,
  settleChannelTime,
  syncAbortSignal,
} from './syncStages';

interface Waiting<T> {
  readonly resolve: (value: T) => void;
  readonly reject: (error: Error) => void;
}

function waitTable<T>() {
  const entries = new Map<number, Waiting<T>>();
  let next = 1;
  return {
    wait(send: (key: number) => void, signal?: AbortSignal, onAbort?: (key: number) => void) {
      const key = next++;
      return new Promise<T>((resolve, reject) => {
        const abort = (): void => {
          entries.delete(key);
          onAbort?.(key);
          reject(new Error('vacancy_source_lane_aborted'));
        };
        signal?.addEventListener('abort', abort, { once: true });
        const done = (): void => signal?.removeEventListener('abort', abort);
        entries.set(key, {
          resolve: (value) => (done(), resolve(value)),
          reject: (error) => (done(), reject(error)),
        });
        send(key);
      });
    },
    take(key: number): Waiting<T> | undefined {
      const entry = entries.get(key);
      entries.delete(key);
      return entry;
    },
  };
}

/** Очередь площадки и robots берутся у главного потока. */
function useMainThreadRules(post: (reply: BoardReply) => void) {
  const gates = waitTable<void>();
  const robots = waitTable<RobotsPolicy>();

  useRemoteAtsRobots((url) =>
    robots.wait((ask) => post({ kind: 'robots', ask, url }), syncAbortSignal()),
  );
  useRemoteAtsGate(async (provider, request, robotsDelayMs) => {
    let gate = 0;
    const release = (sent: { startedAt?: number; error?: WireError } = {}): void =>
      post({ kind: 'gate-release', gate, provider, ...sent });
    const send = (key: number): void => {
      gate = key;
      post({ kind: 'gate-acquire', gate, provider, robotsDelayMs });
    };
    await inStage('queue_ats', () => gates.wait(send, syncAbortSignal(), () => release()));
    let startedAt = Date.now();
    try {
      const result = await request((atMs) => {
        startedAt = atMs;
      });
      release({ startedAt });
      return result;
    } catch (error) {
      release({ startedAt, error: wireError(error) });
      throw error;
    }
  });
  return { gates, robots };
}

async function readBoard(
  { id, source, query }: Extract<BoardRequest, { kind: 'board' }>,
  fetcher: SourceFetcher,
  reads: Map<number, AbortController>,
  post: (reply: BoardReply) => void,
): Promise<void> {
  const record = newSyncRecord(providerOfSource(source.id, source.type), source.id);
  reads.set(id, record.abort);
  try {
    const reading = await runTracked(record, () => fetcher(source, query ? { query } : undefined));
    post({ kind: 'board-done', id, reading, time: settleChannelTime(record) });
  } catch (error) {
    const time = settleChannelTime(record);
    post({ kind: 'board-failed', id, error: wireError(error), time });
  } finally {
    reads.delete(id);
  }
}

/** Сторона потока: чтение и разбор идут здесь, правила площадок — у главного потока. */
export function createBoardWorkerSide(post: (reply: BoardReply) => void, fetcher: SourceFetcher) {
  const { gates, robots } = useMainThreadRules(post);
  const reads = new Map<number, AbortController>();

  return (message: BoardRequest): void => {
    if (message.kind === 'board') return void readBoard(message, fetcher, reads, post);
    if (message.kind === 'board-abort') return reads.get(message.id)?.abort();
    if (message.kind === 'gate-go') return gates.take(message.gate)?.resolve();
    if (message.kind === 'gate-refused') {
      return gates.take(message.gate)?.reject(errorFromWire(message.error));
    }
    if (message.kind === 'robots-answer') return robots.take(message.ask)?.resolve(message.policy);
    robots.take(message.ask)?.reject(errorFromWire(message.error));
  };
}
