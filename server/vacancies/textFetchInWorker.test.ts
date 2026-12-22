import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { build } from 'esbuild';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import {
  createTextFetchInWorker,
  type TextFetchReply,
  type TextFetchRequest,
  type TextFetchWorkerHandle,
} from './textFetchInWorker';
import { reasonForError } from './textFillFailures';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

class FakeWorker extends EventEmitter implements TextFetchWorkerHandle {
  readonly sent: TextFetchRequest[] = [];
  terminated = false;
  postMessage(message: TextFetchRequest): void {
    this.sent.push(message);
  }
  reply(message: TextFetchReply): void {
    this.emit('message', message);
  }
  unref(): void {}
  async terminate(): Promise<number> {
    this.terminated = true;
    return 0;
  }
}

function setup(options: { timeoutMs?: number; graceMs?: number } = {}) {
  const workers: FakeWorker[] = [];
  const logs: Array<{ fields: Record<string, unknown>; message: string }> = [];
  const client = createTextFetchInWorker({
    spawn: () => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker;
    },
    log: (fields, message) => logs.push({ fields, message }),
    ...options,
  });
  return { client, workers, logs };
}

const URL_A = 'https://a.example/1?token=x';
const reasonOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'ok',
    (error: unknown) => reasonForError(error),
  );

describe('B886: дочитка текста в потоке', () => {
  it('один поток на все запросы, ответы сходятся по номеру', async () => {
    const { client, workers } = setup();
    const first = client.fetchDetail(URL_A, 'json');
    const second = client.fetchDetail('https://b.example/2', 'html');
    expect(workers).toHaveLength(1);
    workers[0]!.reply({ id: 2, response: { status: 200, payload: 'b' } });
    workers[0]!.reply({ id: 1, response: { status: 429 } });
    expect(await first).toEqual({ status: 429 });
    expect(await second).toEqual({ status: 200, payload: 'b' });
  });

  it('причина отказа переживает границу потока', async () => {
    const { client, workers } = setup();
    const dns = reasonOf(client.fetchDetail(URL_A, 'json'));
    const body = reasonOf(client.fetchDetail(URL_A, 'json'));
    workers[0]!.reply({ id: 1, error: { name: 'TypeError', code: 'ENOTFOUND' } });
    workers[0]!.reply({ id: 2, error: { name: 'SyntaxError' } });
    expect(await dns).toBe('dns');
    expect(await body).toBe('bad_body');
  });

  it('упавший поток: ждущие получают отказ сети, следующий запрос поднимает новый', async () => {
    const { client, workers, logs } = setup();
    const lost = reasonOf(client.fetchDetail(URL_A, 'json'));
    workers[0]!.emit('error', new RangeError('heap'));
    workers[0]!.emit('exit', 1);
    expect(await lost).toBe('network');
    expect(logs).toEqual([
      { fields: { errorName: 'RangeError' }, message: 'text-fetch-worker-failed' },
    ]);
    const next = client.fetchDetail(URL_A, 'json');
    expect(workers).toHaveLength(2);
    workers[1]!.reply({ id: 2, response: { status: 200, payload: {} } });
    expect(await next).toEqual({ status: 200, payload: {} });
  });

  it('молчащий поток снимается; в журнале хост без адреса', async () => {
    vi.useFakeTimers();
    try {
      const { client, workers, logs } = setup({ timeoutMs: 1_000, graceMs: 100 });
      const stuck = reasonOf(client.fetchDetail(URL_A, 'json'));
      await vi.advanceTimersByTimeAsync(1_050);
      expect(workers[0]!.terminated).toBe(false);
      await vi.advanceTimersByTimeAsync(100);
      expect(await stuck).toBe('timeout');
      expect(workers[0]!.terminated).toBe(true);
      expect(logs).toEqual([
        { fields: { host: 'a.example' }, message: 'text-fetch-worker-timeout' },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('серия уходит в поток целиком, причина отказа карточки переживает границу', async () => {
    const { client, workers } = setup();
    const series = {
      sourceId: 'ats-breezy-acme',
      urls: [URL_A, 'https://a.example/2'],
      format: 'html' as const,
      intervalMs: 3_000,
      jitterMs: 0,
    };
    const asked = client.fetchSeries(series);
    expect(workers[0]!.sent).toEqual([{ id: 1, series }]);
    const first = { response: { status: 200 }, text: 'First', gone: false };
    workers[0]!.reply({
      id: 1,
      series: [first, { error: { name: 'TypeError', code: 'ENOTFOUND' } }],
    });
    const [text, refused] = await asked;
    expect(text).toEqual(first);
    expect(reasonForError((refused as { error: unknown }).error)).toBe('dns');
  });

  it('серия идёт дольше одного запроса: поток снимается только после её срока', async () => {
    vi.useFakeTimers();
    try {
      const { client, workers } = setup({ timeoutMs: 1_000, graceMs: 100 });
      const series = { sourceId: 'x', format: 'html' as const, intervalMs: 0, jitterMs: 0 };
      const stuck = reasonOf(client.fetchSeries({ ...series, urls: [URL_A] }));
      await vi.advanceTimersByTimeAsync(45_900);
      expect(workers[0]!.terminated).toBe(false);
      await vi.advanceTimersByTimeAsync(300);
      expect(await stuck).toBe('timeout');
    } finally {
      vi.useRealTimers();
    }
  });

  it('остановка процесса: ждущие получают отказ, новых запросов нет', async () => {
    const { client, workers } = setup();
    const waiting = reasonOf(client.fetchDetail(URL_A, 'json'));
    await client.close();
    expect(await waiting).toBe('network');
    expect(await reasonOf(client.fetchDetail(URL_A, 'json'))).toBe('network');
    expect(workers).toHaveLength(1);
  });
});

/** Площадка в своём потоке: отвечает через 300 мс, даже пока основной цикл теста стоит. */
const BOARD = `
const { createServer } = require('node:http');
const { parentPort } = require('node:worker_threads');
const server = createServer((request, response) => {
  if (request.url.startsWith('/p/')) {
    if (request.url === '/p/3') return response.writeHead(429).end();
    const job = JSON.stringify({ '@type': 'JobPosting', description: '<p>Text ' + request.url + '</p>' });
    return response.end('<script type="application/ld+json">' + job + '</script>');
  }
  const ids = /Id=%22(.+?)%22/.exec(request.url)[1].split('%2C');
  const items = ids.map((id) => ({ Id: id, ExternalDescriptionStr: '<p>Text ' + id + '</p>' }));
  setTimeout(() => response.end(JSON.stringify({ items, hasMore: false })), 300);
});
server.listen(0, '127.0.0.1', () => parentPort.postMessage(server.address().port));
`;
const ORACLE = 'ats-oracle-acme.fa.ocs.oraclecloud.com/CX_1';
const NETWORK_TIMEOUT_MS = 2_000;
const STALL_MS = 5_000;

function oracleRow(n: number): UnifiedVacancy {
  const url = `https://acme.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/${n}`;
  return {
    id: `${ORACLE}:${n}`,
    title: 'Operator',
    company: 'Acme',
    description: '',
    requiredSkills: [],
    url,
  } as unknown as UnifiedVacancy;
}

function stallLoop(ms: number): void {
  const until = performance.now() + ms;
  while (performance.now() < until);
}

describe('B886: основной цикл стоит', () => {
  const directory = mkdtempSync(join(tmpdir(), 'oq-text-fetch-'));
  const file = join(directory, 'text-fetch-worker.mjs');
  let board: Worker;
  let port = 0;

  beforeAll(async () => {
    await build({
      entryPoints: [join(import.meta.dirname, 'textFetchWorker.ts')],
      bundle: true,
      platform: 'node',
      format: 'esm',
      outfile: file,
      logLevel: 'error',
      // Как в scripts/build-server.mjs: без неё `undici` в потоке не загружается.
      banner: {
        js: "import { createRequire as c } from 'node:module'; const require = c(import.meta.url);",
      },
    });
    board = new Worker(BOARD, { eval: true });
    port = await new Promise<number>((resolve) => board.once('message', resolve));
  });

  afterAll(async () => {
    await board.terminate();
    rmSync(directory, { recursive: true, force: true });
  });

  it('5 с стоянки при сроке запроса 2 с: запрос не обрывается, все тексты записаны', async () => {
    const client = createTextFetchInWorker({
      spawn: () => new Worker(file, { workerData: { timeoutMs: NETWORK_TIMEOUT_MS } }),
      log: () => undefined,
    });
    // Поток поднят заранее: стоянка приходится на запрос, а не на запуск.
    const local = (url: string) => url.replace(/^https:\/\/[^/]+/, `http://127.0.0.1:${port}`);
    await client.fetchDetail(local('https://x/?Id=%221%22'), 'json');

    const rows = Array.from({ length: 20 }, (_, index) => oracleRow(index + 1));
    const written: string[] = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: {
        loadVacanciesWithoutFullText: (_source, limit) => rows.slice(0, limit),
        mergeSourceSlice: (_source, vacancies) =>
          written.push(...vacancies.map((vacancy) => vacancy.fullDescription ?? '')),
        markExpired: () => 0,
      },
      sourceIds: () => [ORACLE],
      bulkSize: 50,
      sleep: () => Promise.resolve(),
      fetchDetail: (url, format) => {
        const answer = client.fetchDetail(local(url), format);
        stallLoop(STALL_MS);
        return answer;
      },
    });
    const report = await backfill.step();
    await client.close();

    expect(report).toMatchObject({ requested: 20, loaded: 20, failed: 0 });
    expect(written).toEqual(rows.map((_, index) => `Text ${index + 1}`));
  }, 20_000);

  it('серия в настоящем потоке: тексты разобраны там, 429 обрывает остальные карточки', async () => {
    const client = createTextFetchInWorker({ spawn: () => new Worker(file), log: () => undefined });
    const answers = await client.fetchSeries({
      sourceId: 'ats-breezy-acme',
      urls: [1, 2, 3, 4].map((n) => `http://127.0.0.1:${port}/p/${n}`),
      format: 'html',
      intervalMs: 10,
      jitterMs: 0,
    });
    await client.close();
    expect(answers).toEqual([
      { response: { status: 200 }, text: 'Text /p/1', gone: false },
      { response: { status: 200 }, text: 'Text /p/2', gone: false },
      { response: { status: 429 }, text: '', gone: false },
    ]);
  });
});
