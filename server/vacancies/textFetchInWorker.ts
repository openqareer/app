import type { WorkdayDetailFetch, WorkdayDetailResponse } from './detailFetch';
import type { DetailFormat } from './detailTextSources';

/**
 * B886: дочитка текста — запрос, тело и разбор JSON — в отдельном потоке. Цикл обслуживания стоит
 * большую часть времени (прод 22.12: 92 такта из 106 за час пропущены из-за стоянок), и раньше
 * массовый проход ждал, пока он успокоится. Запись в базу остаётся в основном потоке.
 */
export interface TextFetchRequest {
  readonly id: number;
  readonly url: string;
  readonly format: DetailFormat;
}

/** Имя и код ошибки: по ним `reasonForError` называет причину. Адреса и текста ошибки здесь нет. */
export interface TextFetchErrorNote {
  readonly name: string;
  readonly code?: string;
}

export type TextFetchReply =
  | { readonly id: number; readonly response: WorkdayDetailResponse }
  | { readonly id: number; readonly error: TextFetchErrorNote };

export interface TextFetchWorkerHandle {
  postMessage(message: TextFetchRequest): void;
  on(event: 'message', listener: (message: TextFetchReply) => void): unknown;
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
  readonly fetchDetail: WorkdayDetailFetch;
  /** Остановка процесса: поток снимается, ожидающие получают отказ сети. */
  close(): Promise<void>;
}

const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_GRACE_MS = 1_000;

interface Pending {
  readonly resolve: (response: WorkdayDetailResponse) => void;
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
      else entry.resolve(reply.response);
    },
    rejectAll: (name: string): void => {
      for (const id of [...entries.keys()]) take(id)?.reject(errorFrom({ name }));
    },
  };
}

function listen(
  current: TextFetchWorkerHandle,
  log: TextFetchInWorkerOptions['log'],
  answer: (reply: TextFetchReply) => void,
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

export function createTextFetchInWorker(options: TextFetchInWorkerOptions): TextFetchInWorker {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const graceMs = options.graceMs ?? DEFAULT_GRACE_MS;
  const pending = createPendingTable();
  let worker: TextFetchWorkerHandle | undefined;
  let closed = false;
  let nextId = 1;

  /** Поток потерян: ждущие получают отказ сети, следующий запрос поднимет новый. */
  const drop = (current: TextFetchWorkerHandle, name: string): void => {
    if (worker !== current) return;
    worker = undefined;
    pending.rejectAll(name);
  };

  const ensureWorker = (): TextFetchWorkerHandle => {
    if (worker) return worker;
    const current = options.spawn();
    listen(current, options.log, pending.answer, (name) => drop(current, name));
    worker = current;
    return current;
  };

  const onStuck = (url: string, current: TextFetchWorkerHandle): void => {
    options.log({ host: new URL(url).host }, 'text-fetch-worker-timeout');
    drop(current, 'TimeoutError');
    void current.terminate().catch(() => undefined);
  };

  const fetchDetail: WorkdayDetailFetch = (url, format) => {
    if (closed) return Promise.reject(errorFrom({ name: 'WorkerClosed' }));
    const current = ensureWorker();
    const id = nextId++;
    return new Promise<WorkdayDetailResponse>((resolve, reject) => {
      const entry: Pending = {
        resolve,
        reject,
        timer: setTimeout(() => {
          entry.timer = setTimeout(() => onStuck(url, current), graceMs);
        }, timeoutMs),
      };
      pending.add(id, entry);
      current.postMessage({ id, url, format });
    });
  };

  const close = async (): Promise<void> => {
    closed = true;
    const current = worker;
    if (!current) return;
    drop(current, 'WorkerClosed');
    await current.terminate().catch(() => undefined);
  };

  return { fetchDetail, close };
}
