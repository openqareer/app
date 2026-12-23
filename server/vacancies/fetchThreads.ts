import type { WorkerOptions } from 'node:worker_threads';
import type { BoardFetchThread } from './boardFetchThread';
import {
  createTextFetchInWorker,
  type TextFetchInWorkerOptions,
  type TextFetchThread,
  type TextFetchWorkerHandle,
} from './textFetchInWorker';

const TEXT_HEAP_MB = 192;
const BOARD_HEAP_MB = 384;

export interface FetchThreadsOptions extends Omit<TextFetchInWorkerOptions, 'spawn'> {
  readonly texts: boolean;
  readonly boards: boolean;
  readonly databasePath: string;
  readonly spawn: (options: WorkerOptions) => TextFetchWorkerHandle;
}

export interface FetchThreads {
  readonly texts?: TextFetchThread;
  readonly boards?: BoardFetchThread;
  close(): Promise<void>;
}

/**
 * B886 и B903: тексты вакансий и доски ATS читают разные потоки одного файла. В общем потоке
 * разбор досок просрочивал тексты, поток снимался, и начатые доски читались второй раз.
 */
export function createFetchThreads(options: FetchThreadsOptions): FetchThreads {
  const { texts: textsOn, boards: boardsOn, databasePath, spawn, ...shared } = options;
  const thread = (heapMb: number, workerData?: { databasePath: string }) =>
    createTextFetchInWorker({
      ...shared,
      spawn: () =>
        spawn({
          resourceLimits: { maxOldGenerationSizeMb: heapMb },
          ...(workerData ? { workerData } : {}),
        }),
    });
  const texts = textsOn ? thread(TEXT_HEAP_MB) : undefined;
  const boards = boardsOn ? thread(BOARD_HEAP_MB, { databasePath }) : undefined;
  return {
    ...(texts ? { texts } : {}),
    ...(boards ? { boards: boards.board } : {}),
    close: async () => {
      await Promise.all([texts?.close(), boards?.close()]);
    },
  };
}
