import type { LinkedinPoolExecutorReport } from '../linkedinPool/companyPageExecutor';

export interface MaintenanceLinkedinPoolExecutor {
  runStep(): Promise<LinkedinPoolExecutorReport>;
  stop(): Promise<void> | void;
}

/** Шаг смыслового индекса (B267 S2): одна порция разметки пула правилами. */
export interface TitleParseStep {
  step(chunk: number): {
    scanned: number;
    poolRowsScanned: number;
    backfilled: number;
    newKeys: number;
    pruned: number;
    passFinished: boolean;
    /** B901: окно глубокого догона этого шага, если оно шло. */
    deepWindow?: { found: number; publishedMs: number | null } | null;
    rewrite?: { rows: number; biggestPiece: number } | null;
  };
  countKeys(): number;
}

export interface TitleModelStep {
  run(): Promise<{
    batches: number;
    parsed: number;
    refused: number;
    frozen: number;
    callsToday: number;
    dailyCapReached: boolean;
    ms: number;
  }>;
}

/** Тот же контракт, что у `fastify.log`: объект контекста, потом сообщение. */
export interface MaintenanceLog {
  info(context: Record<string, unknown>, message: string): void;
  warn(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
}

export interface SyncWaveReport {
  readonly synced: number;
  readonly failed: readonly string[];
  readonly kept: number;
  readonly skipped?: 'stopped' | 'memory' | 'keys' | 'busy' | 'wal';
}
