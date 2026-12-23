import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { createBoardGateHost } from './boardGateHost';
import {
  errorFromWire,
  type BoardReading,
  type BoardReply,
  type BoardRequest,
} from './boardFetchProtocol';
import { ReadingStopped } from './stopReading';
import { runRemote, type ChannelTime } from './syncStages';

/** Поток потерян или не поднялся: то же чтение идёт в главном потоке. */
export class BoardThreadLost extends Error {
  constructor(readonly reason: string) {
    super('board_fetch_thread_lost');
    this.name = 'BoardThreadLost';
  }
}

const MAX_LOSSES = 3;
const STUCK_MS = 10 * 60_000;

interface Pending {
  readonly resolve: (answer: { reading: BoardReading; time: ChannelTime }) => void;
  readonly reject: (error: Error) => void;
  readonly timer: NodeJS.Timeout;
}

export interface BoardChannelHost {
  /** Отдаёт сообщение потоку, поднимая его при необходимости. */
  post(message: BoardRequest): void;
  /** Снять зависший поток. */
  discard(): void;
}

type Answer = { reading: BoardReading; time: ChannelTime };

function createReadTable() {
  const entries = new Map<number, Pending>();
  let next = 1;
  const take = (id: number): Pending | undefined => {
    const entry = entries.get(id);
    if (entry) clearTimeout(entry.timer);
    entries.delete(id);
    return entry;
  };
  return {
    take,
    open(
      onStuck: (id: number) => void,
      send: (id: number) => void,
    ): { id: number; answer: Promise<Answer> } {
      const id = next++;
      const answer = new Promise<Answer>((resolve, reject) => {
        entries.set(id, { resolve, reject, timer: setTimeout(() => onStuck(id), STUCK_MS) });
        try {
          send(id);
        } catch (error) {
          take(id);
          reject(new BoardThreadLost(error instanceof Error ? error.name : 'post'));
        }
      });
      return { id, answer };
    },
    answer(reply: Extract<BoardReply, { kind: 'board-done' | 'board-failed' }>): void {
      const entry = take(reply.id);
      if (!entry) return;
      if (reply.kind === 'board-done') {
        return entry.resolve({ reading: reply.reading, time: reply.time });
      }
      entry.reject(Object.assign(errorFromWire(reply.error), { remoteTime: reply.time }));
    },
    failAll(error: () => Error): void {
      for (const id of [...entries.keys()]) take(id)?.reject(error());
    },
  };
}

/** B903: главная сторона опроса досок в потоке. Самим потоком владеет `textFetchInWorker`. */
export function createBoardChannel(host: BoardChannelHost) {
  const reads = createReadTable();
  const gates = createBoardGateHost((message) => host.post(message));
  let losses = 0;
  let closed = false;
  let heardAt = Date.now();

  /** Долгая очередь площадки — не зависание: поток снимается, только если он всё время молчал. */
  const onSilence = (id: number): void => {
    if (Date.now() - heardAt >= STUCK_MS) return host.discard();
    host.post({ kind: 'board-abort', id });
    reads.take(id)?.reject(new Error('vacancy_source_lane_aborted'));
  };

  const failAll = (error: () => Error): void => {
    reads.failAll(error);
    gates.releaseAll();
  };

  const ask = async (source: VacancySourceConfig, query?: string, signal?: AbortSignal) => {
    if (closed) throw new ReadingStopped();
    if (losses >= MAX_LOSSES) throw new BoardThreadLost('given_up');
    const { id, answer } = reads.open(onSilence, (next) =>
      host.post({ kind: 'board', id: next, source, ...(query ? { query } : {}) }),
    );
    const onAbort = (): void => host.post({ kind: 'board-abort', id });
    if (signal?.aborted) onAbort();
    else signal?.addEventListener('abort', onAbort, { once: true });
    try {
      return await answer;
    } finally {
      signal?.removeEventListener('abort', onAbort);
    }
  };

  return {
    fetch: (source: VacancySourceConfig, query?: string): Promise<BoardReading> =>
      runRemote((signal) => ask(source, query, signal)),
    onMessage(reply: BoardReply): void {
      heardAt = Date.now();
      if (reply.kind === 'board-done' || reply.kind === 'board-failed') reads.answer(reply);
      else gates.handle(reply);
    },
    /** `countLoss: false` — поток снят из-за медленного текста: доски перечитываются, но это не их потеря. */
    onLost(reason: string, countLoss: boolean): void {
      if (countLoss) losses += 1;
      failAll(() => new BoardThreadLost(reason));
    },
    /** Остановка службы: недочитанное — не ошибка площадки и не пустой список. */
    close(): void {
      closed = true;
      failAll(() => new ReadingStopped());
    },
  };
}
