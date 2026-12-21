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
  /** Сколько неудач подряд молчать, прежде чем записать строку (успех пишется всегда). */
  readonly busyLogEvery?: number;
  readonly now?: () => number;
}

const MIN_WAL_MB = 256;
const BUSY_LOG_EVERY = 10;

/**
 * B901 21.12: WAL держался на 570–860 МБ (а на выкатках до 1,2 ГБ), и по его размеру стояли заполнение
 * адресов, проход «без текста» и пережатие. Автоматическая контрольная точка SQLite сбрасывает WAL
 * только в миг, когда ни один читатель не сидит на старом снимке; у обслуживания длинные чтения на
 * основном потоке (справочник 20 с, размещения 18 с, счёт пула 21 с, карточки 19 с) идут вплотную,
 * и такого мига у пишущего соединения почти не бывает. Здесь мы сами пробуем TRUNCATE в паузе между
 * чтениями основного потока, в отдельном потоке (перенос сотен МБ не держит цикл событий), а при отказе
 * делаем PASSIVE, чтобы WAL хотя бы не рос. Каждая попытка называет результат в журнале.
 */
export function createWalCheckpointer(options: WalCheckpointerOptions): { tick(): Promise<void> } {
  const minWalMb = options.minWalMb ?? MIN_WAL_MB;
  const busyLogEvery = options.busyLogEvery ?? BUSY_LOG_EVERY;
  const now = options.now ?? Date.now;
  let running = false;
  let busyStreak = 0;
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
        let mode: CheckpointMode = 'TRUNCATE';
        let result = await options.run(mode);
        if (result.busy === 1) {
          mode = 'PASSIVE';
          result = await options.run(mode);
        }
        const truncated = mode === 'TRUNCATE' && result.busy === 0;
        busyStreak = truncated ? 0 : busyStreak + 1;
        if (truncated || busyStreak % busyLogEvery === 1) {
          options.log.info(
            {
              mode,
              ...result,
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
