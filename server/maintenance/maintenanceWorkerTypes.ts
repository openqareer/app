import type { RunUnclusteredCatchUp } from './unclusteredCatchUpStep';
import type { MeasuredEngine } from './memoryFigures';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import type { LinkCheckCensus } from '../vacancies/linkLivenessProbe';
import type { LinkedinPoolExecutorReport } from '../linkedinPool/companyPageExecutor';
import type { WorkdayDescriptionReport } from '../vacancies/workdayDescriptions';
import type { SelectionLivenessEngine } from './selectionLivenessStep';
import type { HhCatalogTextReport } from '../vacancies/hhCatalogText';
import type { RequestedSourceSync, SourceSyncOutcome } from '../vacancies/multiSourceVacancyEngine';
import type { StorePassOptions } from '../vacancies/storePassSteps';

/** Тот же контракт, что у `fastify.log`: объект контекста, потом сообщение. */
export interface MaintenanceLog {
  info(context: Record<string, unknown>, message: string): void;
  warn(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
}

/** Ровно то, что обслуживатель просит у движка — остальное ему не нужно. */
export interface MaintenanceEngine extends MeasuredEngine, SelectionLivenessEngine {
  getSources(): VacancySourceConfig[];
  restoreAsync(
    nowMs?: number,
    chunkSize?: number,
    options?: { prune?: boolean; backfill?: boolean },
  ): Promise<{ restored: number }>;
  maintainStoreAsync(
    nowMs?: number,
    shouldStop?: () => boolean,
    options?: StorePassOptions,
  ): Promise<{ backfillWindows: number }>;
  syncSource(sourceId: string): Promise<SourceSyncOutcome>;
  syncDue(nowMs?: number): Promise<SourceSyncOutcome[]>;
  getRequestedSourceSyncs(): RequestedSourceSync[];
  markSourceSyncStarted(request: RequestedSourceSync, startedAt?: string): boolean;
  clearSourceSyncRequest(request: RequestedSourceSync): boolean;
  probeDueLinks(nowMs?: number): Promise<LinkCheckCensus | undefined>;
  probeUnseenEmployerLinks(
    nowMs?: number,
  ): Promise<{ checked: number; gone: number; open: number; unknown: number }>;
  runCatalogMaintenanceStep(chunk?: number): { processed: number; pending: number } | undefined;
  runClusterKeysBackfillStep(chunk?: number): number;
  runDescriptionSkillsStep?(chunk?: number): {
    inspected: number;
    updated: number;
    passFinished: boolean;
  };
  runWorkdayDescriptionStep?(): Promise<WorkdayDescriptionReport>;
  runHhCatalogTextStep?(): Promise<HhCatalogTextReport>;
  runOrphanClusterStep?(chunk?: number): {
    inspected: number;
    removed: number;
    passFinished: boolean;
  };
  runUnclusteredCatchUpStep?: RunUnclusteredCatchUp; // B763: записи пула без кластера
  readonly clusterKeysReady: boolean;
  /** B485: итоги каталога для сводки подборки после сведения пула. */
  refreshCatalogTotals?(observedAt: string): unknown;
  getCatalogTotals?(): { readonly computedAt?: string } | undefined;
  readonly poolSize: number;
  /** B649-4: тот же счёт в своём потоке, для строки памяти раз в минуту. */
  poolSizeInWorker?(): Promise<number>;
}

export interface SyncWaveReport {
  readonly synced: number;
  readonly failed: readonly string[];
  readonly kept: number;
  readonly skipped?: 'stopped' | 'memory' | 'keys';
}

export interface MaintenanceIntervals {
  readonly manualSyncMs: number;
  readonly syncMs: number;
  readonly livenessMs: number;
  readonly catalogMs: number;
  readonly reportMs: number;
  readonly titleParseMs: number;
  readonly titleModelMs: number;
  readonly descriptionSkillsMs?: number;
  readonly workdayDescriptionMs?: number;
  readonly hhCatalogTextMs?: number;
  readonly orphanClustersMs?: number;
  readonly unclusteredCatchUpMs?: number;
  readonly linkedinPoolExecutorMs: number;
  readonly recruiterPurgeMs: number;
  /** Через сколько после старта идёт фоновая чистка пула (B759). */
  readonly storePassDelayMs?: number;
}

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
