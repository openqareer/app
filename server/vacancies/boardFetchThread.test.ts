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

  it('три медленных текста подряд не отключают поток, начатая доска перечитывается один раз', async () => {
    vi.useFakeTimers();
    try {
      let spawned = 0;
      const thread = createTextFetchInWorker({
        spawn: () => {
          spawned += 1;
          return {
            postMessage: () => undefined,
            on: () => undefined,
            unref: () => undefined,
            terminate: async () => 0,
          };
        },
        log: () => undefined,
        timeoutMs: 1_000,
        graceMs: 100,
      });
      const inMain = vi.fn(async () => []);
      const reasons: unknown[] = [];
      const fetcher = withBoardThread(inMain, thread.board, ({ reason }) => reasons.push(reason));

      for (let round = 1; round <= 3; round += 1) {
        const reading = fetcher(board('ats-greenhouse-acme'));
        const text = thread.fetchDetail('https://slow.example/1', 'json').catch(() => 'refused');
        await vi.advanceTimersByTimeAsync(1_200);
        expect(await text).toBe('refused');
        await expect(reading).resolves.toEqual([]);
        expect(inMain).toHaveBeenCalledTimes(round);
      }

      void fetcher(board('ats-greenhouse-acme')).catch(() => undefined);
      await vi.advanceTimersByTimeAsync(0);
      expect(spawned).toBe(4);
      expect(inMain).toHaveBeenCalledTimes(3);
      expect(reasons).toEqual(['TimeoutError', 'TimeoutError', 'TimeoutError']);
      await thread.close();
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
    host.handle({ kind: 'gate-release', gate: 1 });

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
