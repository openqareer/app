import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { build } from 'esbuild';
import { describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { withAtsRequest } from './atsRequestPacing';
import { BoardThreadLost } from './boardFetchInWorker';
import { createBoardGateHost } from './boardGateHost';
import type { BoardReply, BoardRequest } from './boardFetchProtocol';
import { readsInThread, withBoardThread } from './boardFetchThread';
import { createFetchThreads } from './fetchThreads';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { ReadingStopped } from './stopReading';
import { newSyncRecord, runTracked, settleChannelTime } from './syncStages';
import { createTextFetchInWorker, type TextFetchWorkerHandle } from './textFetchInWorker';

function board(id: string): VacancySourceConfig {
  return {
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: 'https://boards-api.greenhouse.io/x',
    refreshIntervalMinutes: 720,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  };
}

function fakeThread() {
  const sent: BoardRequest[] = [];
  const listeners: Record<string, (value: never) => void> = {};
  const handle: TextFetchWorkerHandle = {
    postMessage: (message) => void sent.push(message as BoardRequest),
    on: (event: string, listener: (value: never) => void) => (listeners[event] = listener),
    unref: () => undefined,
    terminate: async () => 0,
  };
  const thread = createTextFetchInWorker({ spawn: () => handle, log: () => undefined });
  const reply = (message: BoardReply): void => listeners['message']!(message as never);
  const crash = (): void => listeners['error']!(new RangeError('heap') as never);
  return { thread, sent, reply, crash };
}

const zero = {
  networkMs: 0,
  pauseMs: 0,
  queueMs: 0,
  writeMs: 0,
  writeBusyMs: 0,
  handoffMs: 0,
  otherMs: 0,
  stalledMs: 0,
};

describe('B903 — опрос досок в потоке', () => {
  it('поток берёт доски ATS, кроме площадок со своим темпом в адаптере', () => {
    expect(readsInThread(board('ats-greenhouse-acme'))).toBe(true);
    expect(readsInThread(board('ats-tenstreet-acme'))).toBe(false);
    expect(readsInThread(board('ats-oracle-acme'))).toBe(false);
    expect(readsInThread({ ...board('src-linkedin'), type: 'career_site' })).toBe(false);
  });

  it('упавший поток возвращает чтение в главный и пишет в журнал', async () => {
    const { thread, crash } = fakeThread();
    const log: string[] = [];
    const fetcher = withBoardThread(
      async () => [],
      thread.board,
      (_fields, message) => log.push(message),
    );
    const reading = fetcher(board('ats-greenhouse-acme'));
    crash();

    await expect(reading).resolves.toEqual([]);
    expect(log).toEqual(['board-fetch-thread-fallback']);
  });

  it('после трёх падений потока чтения идут прямо в главный', async () => {
    const { thread, crash } = fakeThread();
    for (let i = 0; i < 3; i += 1) {
      const reading = thread.board.fetch(board('ats-greenhouse-acme'));
      crash();
      await expect(reading).rejects.toBeInstanceOf(BoardThreadLost);
    }
    await expect(thread.board.fetch(board('ats-greenhouse-acme'))).rejects.toMatchObject({
      reason: 'given_up',
    });
  });

  it('медленные тексты снимают только свой поток, доска дочитывается один раз', async () => {
    vi.useFakeTimers();
    try {
      const spawned: { boards: boolean; terminated: boolean; reply?: (m: BoardReply) => void }[] =
        [];
      const threads = createFetchThreads({
        texts: true,
        boards: true,
        databasePath: '/pool.db',
        spawn: ({ workerData }) => {
          const entry: (typeof spawned)[number] = {
            boards: Boolean(workerData),
            terminated: false,
          };
          spawned.push(entry);
          return {
            postMessage: () => undefined,
            on: (event: string, listener: (value: never) => void) => {
              if (event === 'message') entry.reply = listener as (m: BoardReply) => void;
            },
            unref: () => undefined,
            terminate: async () => ((entry.terminated = true), 0),
          };
        },
        log: () => undefined,
        timeoutMs: 1_000,
        graceMs: 100,
      });
      const inMain = vi.fn(async () => []);
      const reading = withBoardThread(
        inMain,
        threads.boards,
        () => undefined,
      )(board('ats-greenhouse-acme'));
      for (let round = 0; round < 3; round += 1) {
        const text = threads.texts!.fetchDetail('https://slow.example/1', 'json');
        const refused = expect(text).rejects.toMatchObject({ name: 'TimeoutError' });
        await vi.advanceTimersByTimeAsync(1_200);
        await refused;
      }
      const boardThreads = spawned.filter((entry) => entry.boards);
      expect(boardThreads).toHaveLength(1);
      expect(boardThreads[0]!.terminated).toBe(false);
      expect(spawned.filter((entry) => !entry.boards && entry.terminated)).toHaveLength(3);

      boardThreads[0]!.reply!({ kind: 'board-done', id: 1, reading: [], time: zero });
      await expect(reading).resolves.toEqual([]);
      expect(inMain).not.toHaveBeenCalled();
      await threads.close();
    } finally {
      vi.useRealTimers();
    }
  });

  it('остановка службы даёт «не дочитано», а не ошибку площадки и не пустой список', async () => {
    const { thread } = fakeThread();
    const reading = thread.board.fetch(board('ats-greenhouse-acme'));
    void thread.close();
    await expect(reading).rejects.toBeInstanceOf(ReadingStopped);
    await expect(thread.board.fetch(board('ats-greenhouse-acme'))).rejects.toBeInstanceOf(
      ReadingStopped,
    );
  });

  it('429, увиденный потоком, закрывает площадку и для главного потока', async () => {
    const { thread, sent, reply } = fakeThread();
    const reading = thread.board.fetch(board('ats-recruitee-acme'));
    reply({ kind: 'gate-acquire', gate: 1, provider: 'recruitee', robotsDelayMs: 0 });
    await expect.poll(() => sent.some((message) => message.kind === 'gate-go')).toBe(true);
    reply({
      kind: 'gate-release',
      gate: 1,
      provider: 'recruitee',
      error: { name: 'Error', message: 'limited', statusCode: 429, retryAfter: '3600' },
    });
    reply({
      kind: 'board-done',
      id: 1,
      reading: [],
      time: zero,
    });
    await reading;

    await expect(withAtsRequest('recruitee', async () => 'sent')).rejects.toMatchObject({
      statusCode: 429,
    });
  });

  it('429 от уже снятого потока закрывает площадку, но чужую очередь не освобождает', async () => {
    const { thread, reply, crash } = fakeThread();
    const lost = thread.board.fetch(board('ats-pinpoint-acme'));
    reply({ kind: 'gate-acquire', gate: 1, provider: 'pinpoint', robotsDelayMs: 0 });
    crash();
    await expect(lost).rejects.toBeInstanceOf(BoardThreadLost);
    reply({
      kind: 'gate-release',
      gate: 1,
      provider: 'pinpoint',
      error: { name: 'Error', message: 'limited', statusCode: 429, retryAfter: '3600' },
    });

    await expect(withAtsRequest('pinpoint', async () => 'sent')).rejects.toMatchObject({
      statusCode: 429,
    });
  });

  it('пауза площадки идёт от старта запроса в потоке, а не от выдачи очереди', async () => {
    vi.useFakeTimers();
    try {
      const posted: BoardRequest[] = [];
      const host = createBoardGateHost((message) => void posted.push(message));
      const granted = (): number => posted.filter((message) => message.kind === 'gate-go').length;
      const acquire = (gate: number): void =>
        host.handle({ kind: 'gate-acquire', gate, provider: 'teamtailor', robotsDelayMs: 10_000 });

      acquire(1);
      await vi.advanceTimersByTimeAsync(400);
      expect(granted()).toBe(1);
      // Поток был занят разбором: запрос ушёл через 8 с после выдачи очереди.
      await vi.advanceTimersByTimeAsync(8_000);
      const startedAt = Date.now();
      acquire(2);
      host.handle({ kind: 'gate-release', gate: 1, provider: 'teamtailor', startedAt });
      await vi.advanceTimersByTimeAsync(9_900);
      expect(granted()).toBe(1);
      await vi.advanceTimersByTimeAsync(500);
      expect(granted()).toBe(2);

      // Поток потерян посреди запроса: когда тот ушёл, неизвестно, пауза идёт от потери.
      await vi.advanceTimersByTimeAsync(8_000);
      host.releaseAll();
      acquire(3);
      await vi.advanceTimersByTimeAsync(9_900);
      expect(granted()).toBe(2);
      await vi.advanceTimersByTimeAsync(500);
      expect(granted()).toBe(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it('после остановки запоздалые сообщения поток не поднимают', async () => {
    let spawned = 0;
    const handle: TextFetchWorkerHandle = {
      postMessage: () => undefined,
      on: () => undefined,
      unref: () => undefined,
      terminate: async () => 0,
    };
    const thread = createTextFetchInWorker({
      spawn: () => ((spawned += 1), handle),
      log: () => undefined,
    });
    const abort = new AbortController();
    const record = { ...newSyncRecord('ats_greenhouse'), abort };
    const reading = runTracked(record, () => thread.board.fetch(board('ats-greenhouse-acme')));
    await thread.close();
    abort.abort();

    await expect(reading).rejects.toBeInstanceOf(ReadingStopped);
    expect(spawned).toBe(1);
  });

  it('уже прерванный опрос сразу отменяется в потоке', async () => {
    const { thread, sent, reply } = fakeThread();
    const record = newSyncRecord('ats_greenhouse');
    record.abort.abort();
    const reading = runTracked(record, () => thread.board.fetch(board('ats-greenhouse-acme')));
    await expect.poll(() => sent.map((message) => message.kind)).toEqual(['board', 'board-abort']);
    reply({ kind: 'board-done', id: 1, reading: [], time: zero });
    await reading;
  });

  it('новый поток с теми же номерами очереди не теряет свой замок площадки', async () => {
    const posted: BoardRequest[] = [];
    const host = createBoardGateHost((message) => void posted.push(message));
    const acquire = {
      kind: 'gate-acquire',
      gate: 1,
      provider: 'breezy',
      robotsDelayMs: 0,
    } as const;
    const granted = (): number => posted.filter((message) => message.kind === 'gate-go').length;

    host.handle(acquire);
    await expect.poll(granted).toBe(1);
    host.releaseAll();
    host.handle(acquire);
    await expect.poll(granted).toBe(2);
    host.handle({ kind: 'gate-release', gate: 1, provider: 'breezy' });

    await expect(withAtsRequest('breezy', async () => 'free')).resolves.toBe('free');
  }, 15_000);

  it('части времени берутся из потока, ожидание приёма идёт отдельно', async () => {
    const { thread, reply } = fakeThread();
    const record = newSyncRecord('ats_greenhouse');
    const reading = runTracked(record, async () => {
      const fetched = thread.board.fetch(board('ats-greenhouse-acme'));
      await new Promise((resolve) => setTimeout(resolve, 30));
      reply({ kind: 'board-done', id: 1, reading: [], time: { ...zero, networkMs: 20 } });
      return fetched;
    });
    await reading;

    const time = settleChannelTime(record);
    expect(time.networkMs).toBe(20);
    expect(time.handoffMs).toBeGreaterThanOrEqual(5);
  });

  it('без флага поток текстов не грузит код досок', async () => {
    const { metafile } = await build({
      entryPoints: { worker: join(import.meta.dirname, 'textFetchWorker.ts') },
      bundle: true,
      platform: 'node',
      format: 'esm',
      splitting: true,
      outdir: 'out',
      write: false,
      metafile: true,
      logLevel: 'error',
    });
    const loaded = new Set<string>();
    const load = (file: string): void => {
      if (loaded.has(file)) return;
      loaded.add(file);
      for (const { path, kind } of metafile.outputs[file]?.imports ?? []) {
        if (kind === 'import-statement') load(path);
      }
    };
    load(Object.keys(metafile.outputs).find((file) => file.endsWith('out/worker.js'))!);
    const modules = [...loaded].flatMap((file) =>
      Object.keys(metafile.outputs[file]?.inputs ?? {}),
    );

    expect(modules.some((path) => path.endsWith('vacancies/textFetchWorker.ts'))).toBe(true);
    expect(
      modules.filter((path) => /multiSourceFetcher|atsBoardSourceFetchers/.test(path)),
    ).toEqual([]);
  }, 60_000);

  it('настоящий поток поднимается, читает доску и возвращает ошибку сети', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'oq-board-fetch-'));
    const file = join(directory, 'text-fetch-worker.mjs');
    const databasePath = join(directory, 'pool.db');
    new SqliteVacancyPoolStore({ databasePath }).close();
    await build({
      entryPoints: [join(import.meta.dirname, 'textFetchWorker.ts')],
      bundle: true,
      platform: 'node',
      format: 'esm',
      outfile: file,
      logLevel: 'error',
      banner: {
        js: "import { createRequire as c } from 'node:module'; const require = c(import.meta.url);",
      },
    });
    const thread = createTextFetchInWorker({
      spawn: () => new Worker(file, { workerData: { databasePath } }),
      log: () => undefined,
    });
    try {
      // Имя из зоны .local наружу не уходит: ошибка доказывает, что чтение прошло через поток.
      await expect(thread.board.fetch(board('ats-icims-printer.local'))).rejects.toThrow(
        /fetch failed|vacancy_source_host_not_public/,
      );
    } finally {
      await thread.close();
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);
});
