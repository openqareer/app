import { statSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { isSqliteBusy } from '../data/sqliteBusyRetry';
import { splitClustersStep, type ClusterSplitStepResult } from '../vacancies/clusterSplitStep';

/**
 * B752: водитель разбиения склеенных кластеров в процессе обслуживания.
 * Выключен по умолчанию (`CLUSTER_SPLIT_ENABLED`). Между шагами — пауза
 * таймером и `wal_checkpoint(PASSIVE)`. Задержка цикла событий, память
 * процесса и рост WAL откладывают следующий шаг на пять минут; просьба шага
 * и ошибка останавливают водителя до перезапуска процесса.
 *
 * `CLUSTER_SPLIT_RESUME_MS` (60 000–300 000) сокращает только паузу после задержки
 * цикла событий. Отказ в записи или шаг дольше 10 с возвращают пять минут до
 * перезапуска процесса.
 */

export interface ClusterSplitConfig {
  readonly enabled: boolean;
  readonly pauseMs: number;
  readonly walLimitBytes: number;
  readonly rssLimitBytes: number;
  /** Пауза после `event_loop_lag`; у WAL и памяти всегда пять минут. */
  readonly lagResumeMs: number;
}

const DEFAULT_PAUSE_MS = 2_000;
const DEFAULT_WAL_LIMIT_BYTES = 1024 ** 3;
/** Старт через минуту после готовности: восстановление и первая волна идут без него. */
export const CLUSTER_SPLIT_START_DELAY_MS = 60_000;
export const CLUSTER_SPLIT_LAG_P99_LIMIT_MS = 200;
const DEFAULT_RSS_LIMIT_BYTES = 1.5 * 1024 ** 3;
export const CLUSTER_SPLIT_RESUME_MS = 5 * 60_000;
const MIN_LAG_RESUME_MS = 60_000;
/** Шаг, занявший поток дольше, отменяет короткую паузу. */
export const CLUSTER_SPLIT_STEP_STALL_MS = 10_000;
/**
 * Задержка считается постоянной, только если ни одно из стольких окон паузы подряд не
 * было тихим. p99 окна в 2 с равен самой долгой стоянке в нём, а стоянки самого процесса
 * обслуживания занимают около трети времени (B761): по одному окну разбиение вставало
 * сразу. По журналу 08.12 за 6 часов: 1 окно — ~42 шага в час, 10 окон — ~630.
 */
export const CLUSTER_SPLIT_LAG_WINDOWS = 10;

function nonNegativeInteger(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

/** Вне 60 000–300 000 или не число — обычные пять минут. */
function lagResume(value: string | undefined): number {
  const parsed = nonNegativeInteger(value, CLUSTER_SPLIT_RESUME_MS);
  return parsed >= MIN_LAG_RESUME_MS && parsed <= CLUSTER_SPLIT_RESUME_MS
    ? parsed
    : CLUSTER_SPLIT_RESUME_MS;
}

export function readClusterSplitConfig(
  env: Readonly<Record<string, string | undefined>>,
): ClusterSplitConfig {
  return {
    enabled: env.CLUSTER_SPLIT_ENABLED === '1' || env.CLUSTER_SPLIT_ENABLED === 'true',
    pauseMs: nonNegativeInteger(env.CLUSTER_SPLIT_PAUSE_MS, DEFAULT_PAUSE_MS),
    walLimitBytes: nonNegativeInteger(env.CLUSTER_SPLIT_WAL_LIMIT_BYTES, DEFAULT_WAL_LIMIT_BYTES),
    rssLimitBytes: nonNegativeInteger(env.CLUSTER_SPLIT_RSS_LIMIT_BYTES, DEFAULT_RSS_LIMIT_BYTES),
    lagResumeMs: lagResume(env.CLUSTER_SPLIT_RESUME_MS),
  };
}

interface DriverLog {
  info(fields: Record<string, unknown>, message: string): void;
  warn(fields: Record<string, unknown>, message: string): void;
}

export interface ClusterSplitDriverOptions {
  readonly config: ClusterSplitConfig;
  readonly step: () => ClusterSplitStepResult;
  /**
   * Сбросить копию кластеров движка в памяти: старые пути держат весь пул и
   * могли бы записать основателя назад со снятыми источниками.
   */
  readonly dropClusterSnapshot: () => void;
  readonly checkpoint: () => void;
  readonly sleep: (ms: number) => Promise<void>;
  readonly log: DriverLog;
  readonly lagP99Ms: () => number;
  readonly rssBytes: () => number;
  readonly walBytes: () => number;
  readonly isStopped: () => boolean;
  /** Часы для длительности шага; подменяются в тестах. */
  readonly nowMs?: () => number;
}

export interface ClusterSplitDriverReport {
  readonly steps: number;
  readonly reason: string;
}

function pauseReason(options: ClusterSplitDriverOptions, result: ClusterSplitStepResult) {
  if (result.stop) return 'step_stop';
  if (options.rssBytes() > options.config.rssLimitBytes) return 'rss';
  if (options.walBytes() > options.config.walLimitBytes) return 'wal';
  return undefined;
}

/** Пауза между шагами; `true` — цикл событий не освободился ни в одном окне. */
async function loopStaysBusy(options: ClusterSplitDriverOptions): Promise<boolean> {
  // Чтение сбрасывает гистограмму: задержка самого шага (сведение кусков большого
  // кластера — секунды процессора без блокировки базы) в окна паузы не попадает.
  options.lagP99Ms();
  for (let window = 0; window < CLUSTER_SPLIT_LAG_WINDOWS; window += 1) {
    await options.sleep(options.config.pauseMs);
    if (options.isStopped()) return false;
    if (options.lagP99Ms() <= CLUSTER_SPLIT_LAG_P99_LIMIT_MS) return false;
  }
  return true;
}

/** Счёт за всё время и за отрезок между паузами. */
class SplitTally {
  steps = 0;
  maxWriteMs = 0;
  pagesUnresolved = 0;
  private writes: number[] = [];

  add(result: ClusterSplitStepResult): void {
    this.steps += 1;
    this.maxWriteMs = Math.max(this.maxWriteMs, result.writeMs);
    this.pagesUnresolved += result.pages.unresolved;
    this.writes.push(result.writeMs);
  }

  totals() {
    const { steps, maxWriteMs, pagesUnresolved } = this;
    return { steps, maxWriteMs, pagesUnresolved };
  }

  /** Порции, медиана и p95 записи с прошлой паузы; начинает новый отрезок. */
  takeSegment() {
    const sorted = [...this.writes].sort((left, right) => left - right);
    this.writes = [];
    const at = (share: number) => sorted[Math.max(0, Math.ceil(sorted.length * share) - 1)] ?? null;
    return { segmentSteps: sorted.length, writeMedianMs: at(0.5), writeP95Ms: at(0.95) };
  }
}

/** Пауза после задержки цикла: короткая из настройки, пока сам шаг не помешал другим. */
class LagResume {
  private slowed = false;

  constructor(private readonly options: ClusterSplitDriverOptions) {}

  get ms(): number {
    return this.slowed ? CLUSTER_SPLIT_RESUME_MS : this.options.config.lagResumeMs;
  }

  slowDown(reason: 'write_refused' | 'step_stall', detail: Record<string, unknown>): void {
    if (this.ms === CLUSTER_SPLIT_RESUME_MS) return;
    this.slowed = true;
    this.options.log.warn(
      { reason, resumeInMs: CLUSTER_SPLIT_RESUME_MS, ...detail },
      'cluster_split_slowed',
    );
  }
}

/** Шаг; `undefined` — базу держал другой писатель, при включённой короткой паузе ждём. */
function takeStep(
  options: ClusterSplitDriverOptions,
  resume: LagResume,
): ClusterSplitStepResult | undefined {
  const nowMs = options.nowMs ?? (() => performance.now());
  const at = nowMs();
  try {
    return options.step();
  } catch (error) {
    // Без короткой паузы отказ, как и прежде, останавливает водителя.
    if (options.config.lagResumeMs === CLUSTER_SPLIT_RESUME_MS || !isSqliteBusy(error)) throw error;
    resume.slowDown('write_refused', { message: (error as Error).message });
    return undefined;
  } finally {
    const stepMs = Math.round(nowMs() - at);
    if (stepMs > CLUSTER_SPLIT_STEP_STALL_MS) resume.slowDown('step_stall', { stepMs });
  }
}

export async function runClusterSplitDriver(
  options: ClusterSplitDriverOptions,
): Promise<ClusterSplitDriverReport> {
  if (!options.config.enabled) return { steps: 0, reason: 'disabled' };
  const tally = new SplitTally();
  const resume = new LagResume(options);
  const paused = (reason: string, stepId: string | null, resumeInMs: number | null) => {
    options.log.warn(
      { ...tally.totals(), reason, stepId, resumeInMs, ...tally.takeSegment() },
      'cluster_split_paused',
    );
  };
  const rest = async (reason: string, stepId: string | null) => {
    const resumeInMs = reason === 'event_loop_lag' ? resume.ms : CLUSTER_SPLIT_RESUME_MS;
    paused(reason, stepId, resumeInMs);
    await options.sleep(resumeInMs);
    // WAL, накопленный за паузу, переносится до следующей записи.
    if (!options.isStopped()) options.checkpoint();
  };
  // Накопленный WAL переносится до первой записи, а не внутри её COMMIT.
  options.checkpoint();
  while (!options.isStopped()) {
    const result = takeStep(options, resume);
    options.dropClusterSnapshot();
    if (!result) {
      await rest('write_refused', null);
      continue;
    }
    tally.add(result);
    options.checkpoint();
    if (result.completed) {
      options.log.info(tally.totals(), 'cluster_split_completed');
      return { steps: tally.steps, reason: 'completed' };
    }
    let reason: string | undefined = pauseReason(options, result);
    if (reason === 'step_stop') {
      paused(reason, result.stepId, null);
      return { steps: tally.steps, reason };
    }
    if (!reason && (await loopStaysBusy(options))) reason = 'event_loop_lag';
    if (reason) await rest(reason, result.stepId);
  }
  return { steps: tally.steps, reason: 'stopped' };
}

function fileSize(path: string): number {
  try {
    return statSync(path).size;
  } catch {
    return 0;
  }
}

/**
 * TRUNCATE держит блокировку записи всё время переноса (25.11: WAL 412 МБ — другие
 * писатели ждали 1,5 с, PASSIVE — 50 мс), поэтому файл WAL здесь не усекается.
 */
export function checkpointPassive(db: DatabaseSync): void {
  db.exec('PRAGMA wal_checkpoint(PASSIVE)');
}

/** Боевые пробы: своя гистограмма задержки, RSS процесса, размер `-wal` файла базы. */
export function startClusterSplit(input: {
  readonly db: DatabaseSync;
  readonly databasePath: string;
  readonly config: ClusterSplitConfig;
  readonly log: DriverLog;
  readonly isStopped: () => boolean;
  readonly dropClusterSnapshot: () => void;
}): Promise<ClusterSplitDriverReport> {
  const histogram = monitorEventLoopDelay({ resolution: 20 });
  histogram.enable();
  const logStep = (event: string, fields: Record<string, unknown>) => input.log.info(fields, event);
  return runClusterSplitDriver({
    config: input.config,
    step: () => splitClustersStep(input.db, { log: logStep }),
    dropClusterSnapshot: input.dropClusterSnapshot,
    checkpoint: () => checkpointPassive(input.db),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    log: input.log,
    lagP99Ms: () => {
      const p99 = histogram.percentile(99) / 1e6;
      histogram.reset();
      return p99;
    },
    rssBytes: () => process.memoryUsage().rss,
    walBytes: () => fileSize(`${input.databasePath}-wal`),
    isStopped: input.isStopped,
  }).finally(() => histogram.disable());
}
