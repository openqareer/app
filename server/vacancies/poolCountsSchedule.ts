/**
 * B840: заполнение счётчиков пула порциями (один раз) и ночная сверка с полным пересчётом.
 * Читается из счётчиков только при `OPENQAREER_POOL_COUNTS_READ=1`; сверка идёт всегда.
 */
import type { DatabaseSync } from 'node:sqlite';
import { heavyRead } from '../maintenance/heavyReads/runHeavyRead';
import { schedulePersistedJob } from '../maintenance/persistedJobSchedule';
import { ensurePoolCounts, isPoolCountsReady, seedPoolCountsBatch } from './poolCounts';

interface CountsLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

const FIRST_RUN_MS = 5 * 60_000;
const PAUSE_MS = 200;
const RETRY_MS = 60_000;
const BATCH_ROWS = 500;
const LOG_EVERY_BATCHES = 500;
/** 00:50 UTC = 03:50 МСК, после зарплатных снимков (03:30). */
export const POOL_COUNTS_RECONCILE_UTC_MINUTE = 50;

function seed(database: DatabaseSync, log: CountsLog): () => void {
  let timer: NodeJS.Timeout | undefined;
  let batches = 0;
  let prepared = false;
  const startedAt = Date.now();
  const next = (delay: number) => {
    timer = setTimeout(run, delay);
    timer.unref();
  };
  const run = () => {
    try {
      if (!prepared) {
        ensurePoolCounts(database);
        prepared = true;
      }
      if (isPoolCountsReady(database)) return;
      const { completed } = seedPoolCountsBatch(database, BATCH_ROWS);
      batches += 1;
      const details = { batches, ms: Date.now() - startedAt };
      if (completed) {
        log.info(details, 'pool-counts-seeded');
        return;
      }
      if (batches % LOG_EVERY_BATCHES === 0) log.info(details, 'pool-counts-progress');
      next(PAUSE_MS);
    } catch (error: unknown) {
      log.error(
        { errorName: error instanceof Error ? error.name : 'UnknownError', batches },
        'pool-counts-failed',
      );
      next(RETRY_MS);
    }
  };
  next(FIRST_RUN_MS);
  return () => clearTimeout(timer);
}

function reconcile(database: DatabaseSync, log: CountsLog): () => void {
  const run = async (): Promise<boolean> => {
    try {
      if (!isPoolCountsReady(database)) return false;
      const drift = await heavyRead(database, 'poolCountsReconcile', { nowMs: Date.now() }, log);
      log.info({ ...drift }, 'pool-counts-reconciled');
      return true;
    } catch (error: unknown) {
      log.error(
        { errorName: error instanceof Error ? error.name : 'UnknownError' },
        'pool-counts-reconcile-failed',
      );
      return false;
    }
  };
  return schedulePersistedJob(database, log, {
    job: 'pool-counts-reconcile',
    heavy: 'short',
    firstRunMs: 90_000,
    intervalMs: 24 * 60 * 60_000,
    dailyAtUtcMinute: POOL_COUNTS_RECONCILE_UTC_MINUTE,
    dailyCatchUpMs: 2 * 60 * 60_000,
    run,
  });
}

export function schedulePoolCounts(database: DatabaseSync, log: CountsLog): () => void {
  const stopSeed = seed(database, log);
  const stopReconcile = reconcile(database, log);
  return () => {
    stopSeed();
    stopReconcile();
  };
}
