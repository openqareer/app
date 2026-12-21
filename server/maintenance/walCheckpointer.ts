import { Worker } from 'node:worker_threads';

export type CheckpointMode = 'PASSIVE' | 'TRUNCATE';

export interface CheckpointResult {
  /** 1 — контрольная точка упёрлась в читателя и не дошла до конца. */
  readonly busy: number;
  /** Кадров в WAL и сколько из них перенесено в базу. */
  readonly log: number;
  readonly checkpointed: number;
}

export type CheckpointRunner = (mode: CheckpointMode) => Promise<CheckpointResult>;

export interface WalCheckpointerLog {
  info(context: Record<string, unknown>, message: string): void;
  warn(context: Record<string, unknown>, message: string): void;
}

export interface WalCheckpointerOptions {
  readonly run: CheckpointRunner;
  readonly readWalMb: () => number;
  readonly log: WalCheckpointerLog;
  /** Ниже этого размера файла WAL ничего не делается. */
  readonly minWalMb?: number;
  /** Размер страницы базы: из него по числу кадров считается, сколько WAL ещё не перенесено. */
  readonly pageBytes?: number;
  /** TRUNCATE (держит блокировку записи всё время переноса) только когда осталось не больше стольких МБ. */
  readonly truncateMaxRestMb?: number;
  /** Сколько неудач подряд молчать, прежде чем записать строку (успех пишется всегда). */
  readonly busyLogEvery?: number;
  readonly now?: () => number;
}

const MIN_WAL_MB = 256;
const BUSY_LOG_EVERY = 10;
const PAGE_BYTES = 4_096;
const TRUNCATE_MAX_REST_MB = 20;

async function attemptCheckpoint(
  run: CheckpointRunner,
  now: () => number,
  pageBytes: number,
  truncateMaxRestMb: number,
) {
  const timed = async (mode: CheckpointMode) => {
    const at = now();
    const result = await run(mode);
    return { result, ms: now() - at };
  };
  const { result: passive, ms: passiveMs } = await timed('PASSIVE');
  const restMb = ((passive.log - passive.checkpointed) * pageBytes) / 1_048_576;
  // TRUNCATE держит блокировку записи, пока переносит остаток: к нему идём, когда переносить почти нечего.
  if (restMb > truncateMaxRestMb) return { passive, passiveMs, restMb };
  const { result: truncate, ms: truncateMs } = await timed('TRUNCATE');
  return { passive, passiveMs, restMb, truncate, truncateMs };
}

/**
 * B901 21.12: WAL держался на 570–860 МБ (а на выкатках до 1,2 ГБ), и по его размеру стояли заполнение
 * адресов, проход «без текста» и пережатие. Автоматическая контрольная точка SQLite сбрасывает WAL
 * только в миг, когда ни один читатель не сидит на старом снимке; у обслуживания длинные чтения на
 * основном потоке (справочник 20 с, размещения 18 с, счёт пула 21 с, карточки 19 с) идут вплотную,
 * и такого мига у пишущего соединения почти не бывает. Здесь мы сами, в отдельном потоке (перенос сотен МБ
 * не держит цикл событий), сначала делаем PASSIVE: он не берёт блокировку записи, и веб пишет отклик или вход
 * как обычно. Только если после него осталось не больше ~20 МБ, пробуем TRUNCATE, который держит блокировку
 * записи на время переноса остатка. Время и результат каждого режима — в журнале.
 */
export function createWalCheckpointer(options: WalCheckpointerOptions): { tick(): Promise<void> } {
  const minWalMb = options.minWalMb ?? MIN_WAL_MB;
  const busyLogEvery = options.busyLogEvery ?? BUSY_LOG_EVERY;
  const pageBytes = options.pageBytes ?? PAGE_BYTES;
  const truncateMaxRestMb = options.truncateMaxRestMb ?? TRUNCATE_MAX_REST_MB;
  const now = options.now ?? Date.now;
  let running = false;
  let busyStreak = 0;
  const attempt = () => attemptCheckpoint(options.run, now, pageBytes, truncateMaxRestMb);
  return {
    async tick(): Promise<void> {
      if (running) return;
      const before = options.readWalMb();
      if (before < minWalMb) {
        busyStreak = 0;
        return;
      }
      running = true;
      const startedAt = now();
      try {
        const { passive, passiveMs, restMb, truncate, truncateMs } = await attempt();
        const truncated = truncate !== undefined && truncate.busy === 0;
        busyStreak = truncated ? 0 : busyStreak + 1;
        if (truncated || busyStreak % busyLogEvery === 1) {
          options.log.info(
            {
              passive,
              passiveMs,
              restMb: Math.round(restMb),
              ...(truncate ? { truncate, truncateMs } : {}),
              busyStreak,
              walMbBefore: before,
              walMbAfter: options.readWalMb(),
              ms: now() - startedAt,
            },
            'wal-checkpoint',
          );
        }
      } catch (error: unknown) {
        options.log.warn(
          { reason: error instanceof Error ? error.message : String(error), walMbBefore: before },
          'wal-checkpoint-failed',
        );
      } finally {
        running = false;
      }
    },
  };
}

const WORKER_SOURCE = `
const { workerData, parentPort } = require('node:worker_threads');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(workerData.path);
db.exec('PRAGMA busy_timeout = ' + workerData.busyMs);
const row = db.prepare('PRAGMA wal_checkpoint(' + workerData.mode + ')').get();
db.close();
parentPort.postMessage({ busy: Number(row.busy), log: Number(row.log), checkpointed: Number(row.checkpointed) });
`;

/** Контрольная точка отдельным потоком со своим соединением: цикл событий не ждёт переноса кадров. */
export function checkpointInWorker(databasePath: string, busyMs = 250): CheckpointRunner {
  return (mode) =>
    new Promise<CheckpointResult>((resolve, reject) => {
      const worker = new Worker(WORKER_SOURCE, {
        eval: true,
        workerData: { path: databasePath, mode, busyMs },
      });
      worker.once('message', (message: CheckpointResult) => resolve(message));
      worker.once('error', reject);
      worker.once('exit', (code) => {
        if (code !== 0) reject(new Error(`wal-checkpoint worker exited with ${code}`));
      });
    });
}
