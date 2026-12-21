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
