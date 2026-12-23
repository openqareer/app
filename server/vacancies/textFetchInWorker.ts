import {
  SERIES_BUDGET_MS,
  type CardRead,
  type CardSeries,
  type SeriesAnswer,
  type SeriesFetch,
} from './cardSeries';
import type { WorkdayDetailFetch, WorkdayDetailResponse } from './detailFetch';
import { createBoardChannel } from './boardFetchInWorker';
import type { BoardReply, BoardRequest } from './boardFetchProtocol';
import type { BoardFetchThread } from './boardFetchThread';
import type { DetailFormat } from './detailTextSources';

/**
 * B886: дочитка текста — запрос, тело и разбор JSON — в отдельном потоке. Цикл обслуживания стоит
 * большую часть времени (прод 22.12: 92 такта из 106 за час пропущены из-за стоянок), и раньше
 * массовый проход ждал, пока он успокоится. Запись в базу остаётся в основном потоке.
 */
export type TextFetchRequest =
  | { readonly id: number; readonly url: string; readonly format: DetailFormat }
  | { readonly id: number; readonly series: CardSeries };

/** Имя и код ошибки: по ним `reasonForError` называет причину. Адреса и текста ошибки здесь нет. */
export interface TextFetchErrorNote {
  readonly name: string;
  readonly code?: string;
}

export type SeriesNote = CardRead | { readonly error: TextFetchErrorNote };

export type TextFetchReply =
  | { readonly id: number; readonly response: WorkdayDetailResponse }
  | { readonly id: number; readonly series: readonly SeriesNote[] }
  | { readonly id: number; readonly error: TextFetchErrorNote };

export interface TextFetchWorkerHandle {
  postMessage(message: TextFetchRequest | BoardRequest): void;
  on(event: 'message', listener: (message: TextFetchReply | BoardReply) => void): unknown;
  on(event: 'error', listener: (error: Error) => void): unknown;
  on(event: 'exit', listener: (code: number) => void): unknown;
  unref(): void;
  terminate(): Promise<number>;
}

export interface TextFetchInWorkerOptions {
  readonly spawn: () => TextFetchWorkerHandle;
  readonly log: (fields: Record<string, unknown>, message: string) => void;
  /** Страховка поверх срока запроса внутри потока (20 с). */
  readonly timeoutMs?: number;
  /** После стоянки цикла таймер срабатывает раньше сообщений: ответу даётся время дойти. */
  readonly graceMs?: number;
}

export interface TextFetchInWorker {
  /** B903: опрос досок ATS тем же потоком. */
  readonly board: BoardFetchThread;
  readonly fetchDetail: WorkdayDetailFetch;
  readonly fetchSeries: SeriesFetch;
  /** Остановка процесса: поток снимается, ожидающие получают отказ сети. */
  close(): Promise<void>;
}

/** То, что нужно движку: запрос карточки и серии. */
export type TextFetchThread = Pick<TextFetchInWorker, 'fetchDetail' | 'fetchSeries'>;

const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_GRACE_MS = 1_000;

type Answered = Exclude<TextFetchReply, { error: unknown }>;

interface Pending {
  readonly resolve: (reply: Answered) => void;
  readonly reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

export function errorNote(error: unknown): TextFetchErrorNote {
  if (!(error instanceof Error)) return { name: 'Error' };
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return { name: error.name, ...(typeof code === 'string' ? { code } : {}) };
}

function errorFrom({ name, code }: TextFetchErrorNote): Error {
  const error = new Error('text fetch failed', code ? { cause: { code } } : undefined);
  error.name = name;
  return error;
}

export function answerNote(answer: SeriesAnswer): SeriesNote {
  return 'error' in answer ? { error: errorNote(answer.error) } : answer;
}

function answerFrom(note: SeriesNote): SeriesAnswer {
  return 'error' in note ? { error: errorFrom(note.error) } : note;
}

function createPendingTable() {
  const entries = new Map<number, Pending>();
  const take = (id: number): Pending | undefined => {
    const entry = entries.get(id);
    if (entry) clearTimeout(entry.timer);
    entries.delete(id);
    return entry;
  };
  return {
    add: (id: number, entry: Pending): void => void entries.set(id, entry),
    answer: (reply: TextFetchReply): void => {
      const entry = take(reply.id);
      if (!entry) return;
      if ('error' in reply) entry.reject(errorFrom(reply.error));
      else entry.resolve(reply);
    },
    rejectAll: (name: string): void => {
      for (const id of [...entries.keys()]) take(id)?.reject(errorFrom({ name }));
    },
  };
}

function listen(
  current: TextFetchWorkerHandle,
  log: TextFetchInWorkerOptions['log'],
  answer: (reply: TextFetchReply | BoardReply) => void,
  drop: (name: string) => void,
): void {
  current.on('message', answer);
  current.on('error', (error) => {
    log({ errorName: error.name }, 'text-fetch-worker-failed');
    drop('WorkerFailed');
  });
  current.on('exit', () => drop('WorkerExited'));
  // Простаивающий поток не держит процесс при остановке обслуживания.
  current.unref();
}

/** Одно сообщение потоку и его ответ; `waitMs` — страховка, если поток замолчал. */
type AskThread = (
  url: string,
  waitMs: number,
  request: (id: number) => TextFetchRequest,
) => Promise<Answered>;

function fetchesOver(ask: AskThread, timeoutMs: number): TextFetchThread {
  return {
    fetchDetail: async (url, format) => {
      const reply = await ask(url, timeoutMs, (id) => ({ id, url, format }));
      if (!('response' in reply)) throw errorFrom({ name: 'WorkerMismatch' });
      return reply.response;
    },
    fetchSeries: async (series) => {
      const waitMs = SERIES_BUDGET_MS + timeoutMs;
      const reply = await ask(series.urls[0]!, waitMs, (id) => ({ id, series }));
      if (!('series' in reply)) throw errorFrom({ name: 'WorkerMismatch' });
      return reply.series.map(answerFrom);
    },
  };
}

/** Один живой поток на тексты и доски: поднимает, снимает и раздаёт его ответы. */
function threadHolder(
  options: TextFetchInWorkerOptions,
  onReply: (reply: TextFetchReply | BoardReply) => void,
  onDropped: (name: string, slowText: boolean) => void,
) {
  let worker: TextFetchWorkerHandle | undefined;

  const drop = (current: TextFetchWorkerHandle, name: string, slowText = false): void => {
    if (worker !== current) return;
    worker = undefined;
    onDropped(name, slowText);
  };

  return {
    running: (): TextFetchWorkerHandle | undefined => worker,
    drop,
    ensure(): TextFetchWorkerHandle {
      if (worker) return worker;
      const current = options.spawn();
      listen(current, options.log, onReply, (name) => drop(current, name));
      worker = current;
      return current;
    },
    /** Поток молчит: снять его, ждущие получат отказ. */
    abandon(
      current: TextFetchWorkerHandle,
      message: string,
      fields: Record<string, unknown>,
      slowText = false,
    ): void {
      options.log(fields, message);
      drop(current, 'TimeoutError', slowText);
      void current.terminate().catch(() => undefined);
    },
  };
}

export function createTextFetchInWorker(options: TextFetchInWorkerOptions): TextFetchInWorker {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const graceMs = options.graceMs ?? DEFAULT_GRACE_MS;
  const pending = createPendingTable();
  let closed = false;
  let nextId = 1;

  const holder = threadHolder(
    options,
    (reply) => ('kind' in reply ? board.onMessage(reply) : pending.answer(reply)),
    /** Поток потерян: ждущие получают отказ сети, следующий запрос поднимет новый. */
    (name, slowText) => {
      pending.rejectAll(name);
      if (!closed) board.onLost(name, !slowText);
    },
  );
  const board = createBoardChannel({
    // Поднимает поток только новое чтение; ответы и отмены без живого потока некому слать.
    post: (message) =>
      (message.kind === 'board' ? holder.ensure() : holder.running())?.postMessage(message),
    discard: () => {
      const current = holder.running();
      if (current) holder.abandon(current, 'board-fetch-thread-stuck', {});
    },
  });

  const onStuck = (url: string, current: TextFetchWorkerHandle): void =>
    holder.abandon(current, 'text-fetch-worker-timeout', { host: new URL(url).host }, true);

  const ask: AskThread = (url, waitMs, request) => {
    if (closed) return Promise.reject(errorFrom({ name: 'WorkerClosed' }));
    const current = holder.ensure();
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const entry: Pending = {
        resolve,
        reject,
        timer: setTimeout(() => {
          entry.timer = setTimeout(() => onStuck(url, current), graceMs);
        }, waitMs),
      };
      pending.add(id, entry);
      current.postMessage(request(id));
    });
  };

  const close = async (): Promise<void> => {
    closed = true;
    board.close();
    const current = holder.running();
    if (!current) return;
    holder.drop(current, 'WorkerClosed');
    await current.terminate().catch(() => undefined);
  };

  return { ...fetchesOver(ask, timeoutMs), board, close };
}
