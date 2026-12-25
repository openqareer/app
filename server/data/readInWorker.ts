import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { Worker } from 'node:worker_threads';

/**
 * B641 10.11: тяжёлое чтение (агрегат по всему пулу, секунды) держало цикл
 * событий воркера обслуживания. Здесь оно идёт в отдельном потоке на своём
 * соединении только для чтения; база в памяти (тесты) читается как раньше.
 */
const WORKER_SOURCE = `
const { parentPort, workerData } = require('node:worker_threads');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(workerData.path, { readOnly: true });
try {
  parentPort.postMessage({ rows: db.prepare(workerData.sql).all(...workerData.params) });
} catch (error) {
  parentPort.postMessage({ error: error instanceof Error ? error.message : String(error) });
} finally {
  db.close();
}
`;

/**
 * B761: поток на каждое чтение без предела (счёт среза на приёме каждой площадки) —
 * не больше двух одновременно, остальные ждут в очереди.
 */
export const MAX_READ_WORKERS = 2;
const readWorkers = { active: 0, started: 0, peak: 0, waiting: [] as Array<() => void> };

export function readWorkerStats(): { active: number; started: number; peak: number } {
  const { active, started, peak } = readWorkers;
  return { active, started, peak };
}

function acquireReadSlot(): Promise<void> {
  if (readWorkers.active < MAX_READ_WORKERS) {
    readWorkers.active += 1;
    readWorkers.peak = Math.max(readWorkers.peak, readWorkers.active);
    return Promise.resolve();
  }
  // Слот переходит ожидающему сразу, без просвета, в котором его мог бы занять чужой вызов.
  return new Promise<void>((resolve) => readWorkers.waiting.push(resolve));
}

function releaseReadSlot(): void {
  const next = readWorkers.waiting.shift();
  if (next) next();
  else readWorkers.active -= 1;
}

/** Дольше минуты поток держит снимок базы, и сброс WAL не проходит (B878). */
const SLOW_READ_MS = 60_000;
type SlowRead = { readonly ms: number; readonly sql: string };
let slowRead: { readonly report: (read: SlowRead) => void; readonly limitMs: number } | undefined;

/**
 * B878: прод 25.12, 02:24–02:29 — снимок держали не меньше 313 с, а запрос потока в журнал не попал.
 * Уходит только текст оператора, без параметров. Возвращает отписку.
 */
export function watchSlowReads(
  report: (read: SlowRead) => void,
  limitMs = SLOW_READ_MS,
): () => void {
  const watcher = { report, limitMs };
  slowRead = watcher;
  return () => {
    if (slowRead === watcher) slowRead = undefined;
  };
}

function reportSlowRead(sql: string, startedAt: number): void {
  const ms = Math.round(performance.now() - startedAt);
  if (slowRead && ms >= slowRead.limitMs) {
    slowRead.report({ ms, sql: sql.replace(/\s+/gu, ' ').trim().slice(0, 200) });
  }
}

export async function readInWorker<T>(
  database: DatabaseSync,
  sql: string,
  params: readonly SQLInputValue[] = [],
): Promise<T[]> {
  const path = database.location();
  if (!path) return database.prepare(sql).all(...params) as unknown as T[];
  await acquireReadSlot();
  readWorkers.started += 1;
  const startedAt = performance.now();
  try {
    return await runReadWorker<T>(path, sql, params);
  } finally {
    releaseReadSlot();
    reportSlowRead(sql, startedAt);
  }
}

function runReadWorker<T>(
  path: string,
  sql: string,
  params: readonly SQLInputValue[],
): Promise<T[]> {
  return new Promise<T[]>((resolve, reject) => {
    const worker = new Worker(WORKER_SOURCE, {
      eval: true,
      workerData: { path, sql, params: [...params] },
    });
    worker.once('message', (message: { rows?: T[]; error?: string }) => {
      if (message.error !== undefined) reject(new Error(message.error));
      else resolve(message.rows ?? []);
      void worker.terminate();
    });
    worker.once('error', reject);
    // B702: поток, вышедший без ответа, не оставляет ждущего навсегда (после ответа reject ничего не делает).
    worker.once('exit', (code) => reject(new Error(`read worker exited with code ${code} before answering`)));
  });
}
