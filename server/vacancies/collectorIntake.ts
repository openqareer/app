/**
 * B934: приём из буфера `collector.db` внутри обслуживания. Волна складывает
 * удачные списки в буфер, а отсюда они переносятся в основную базу порциями,
 * уступая остальным шагам. Отказ буфера сбор не останавливает: пишется напрямую.
 */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { applyResult, type ApplyContext } from './collectorApply';
import { openCollectorBuffer, type CollectorBuffer, type CollectorLog } from './collectorBuffer';
import { runLanes, type LaneRun } from './collectorLanes';
import { collectorLedger } from './collectorLedger';
import type { BufferedResult, ResultKind, StoredResult } from './collectorResult';

/** Что движку нужно от приёма, пока он опрашивает площадки. */
export interface CollectorQueue {
  busySources(): ReadonlySet<string>;
  hasRoom(): boolean;
  /** `false` — не принято, пиши напрямую. */
  append(result: BufferedResult): boolean;
  /** Момент прямого чтения: лежащее в буфере старше него уже не пишется. */
  markRead(sourceId: string, readAtMs: number, kind: ResultKind): void;
}

export interface CollectorWiring {
  readonly queue: CollectorQueue;
  /** B817: источник выключен администратором — лежащий в буфере срез не пишется. */
  readonly switchedOff?: (sourceId: string) => boolean;
}

export interface PreparedReading {
  commit(): void;
  finish(): Promise<void>;
}

export interface CollectorTarget {
  readonly stopping: boolean;
  readonly clusterKeysReady: boolean;
  prepareBuffered(result: StoredResult): Promise<PreparedReading | undefined>;
  /** Результат отложен: источнику — неудачная попытка и обычная пауза. */
  noteParked(sourceId: string, nowMs: number): void;
}

export interface CollectorIntake extends CollectorQueue {
  drain(target: CollectorTarget, budgetMs?: number): Promise<void>;
  report(): void;
  /** Возраст старейшего результата в буфере, секунды; пустой — 0, не прочитался — `undefined`. */
  oldestAgeSec(): number | undefined;
  start(target: CollectorTarget): void;
  stop(): Promise<void>;
  close(): void;
}

export interface CollectorIntakeOptions {
  readonly database: DatabaseSync;
  readonly path: string;
  /** `false` — новое пишется напрямую, оставшееся в буфере всё равно принимается. */
  readonly enabled: boolean;
  readonly log: CollectorLog;
  readonly now?: () => number;
}

/** Порция длиннее такта отчёта не нужна; короче — дорожки простаивают на её конце. */
const DRAIN_BUDGET_MS = 30_000;
const BUSY_PAUSE_MS = 200;
const IDLE_PAUSE_MS = 2_000;
const REPORT_EVERY_MS = 60_000;
const OLD_RESULT_SEC = 3_600;

export const collectorPath = (databasePath: string): string =>
  join(dirname(databasePath), 'collector.db');

/** `undefined` — буфер не нужен или не открылся: всё идёт прежним путём. */
export function openCollectorIntake(options: CollectorIntakeOptions): CollectorIntake | undefined {
  if (!options.enabled && !existsSync(options.path)) return undefined;
  const buffer = openCollectorBuffer(options.path, { log: options.log });
  return buffer ? new Intake(buffer, options) : undefined;
}

class Intake implements CollectorIntake {
  private readonly ledger;
  private readonly now: () => number;
  private closed = false;
  private applied = 0;
  private reportedAt: number;
  private timer: NodeJS.Timeout | undefined;
  private running: Promise<void> = Promise.resolve();

  constructor(
    private readonly buffer: CollectorBuffer,
    private readonly options: CollectorIntakeOptions,
  ) {
    this.ledger = collectorLedger(options.database);
    this.now = options.now ?? Date.now;
    this.reportedAt = this.now();
  }

  busySources(): ReadonlySet<string> {
    return this.guarded(() => this.buffer.busySources(), new Set<string>());
  }

  hasRoom(): boolean {
    return this.guarded(() => this.buffer.hasRoom(), true);
  }

  append(result: BufferedResult): boolean {
    if (!this.options.enabled) return false;
    return this.guarded(() => this.buffer.append(result) !== undefined, false);
  }

  markRead(sourceId: string, readAtMs: number, kind: ResultKind): void {
    this.guarded(() => this.ledger.markRead(sourceId, readAtMs, kind), undefined);
  }

  async drain(target: CollectorTarget, budgetMs = DRAIN_BUDGET_MS): Promise<void> {
    await this.drainOnce(target, budgetMs);
  }

  report(): void {
    const stats = this.guarded(() => this.buffer.stats(), undefined);
    if (!stats || (stats.depth === 0 && this.applied === 0)) return;
    const now = this.now();
    const oldestAgeSec = this.ageSec(stats.oldestReadAtMs);
    const minutes = Math.max(now - this.reportedAt, REPORT_EVERY_MS) / 60_000;
    const line = {
      depth: stats.depth,
      oldestAgeSec,
      applied: this.applied,
      appliedPerMin: Math.round(this.applied / minutes),
    };
    this.options.log[oldestAgeSec > OLD_RESULT_SEC ? 'warn' : 'info'](line, 'collector-intake');
    this.applied = 0;
    this.reportedAt = now;
  }

  oldestAgeSec(): number | undefined {
    const stats = this.guarded(() => this.buffer.stats(), undefined);
    return stats && this.ageSec(stats.oldestReadAtMs);
  }

  start(target: CollectorTarget): void {
    const tick = async (): Promise<boolean> => {
      // Без ключей сведения срез записался бы без кластеров: ждём, как и волна.
      const more = target.clusterKeysReady && (await this.drainOnce(target, DRAIN_BUDGET_MS));
      this.reportIfDue();
      return more;
    };
    const next = (pauseMs: number): void => {
      if (this.closed || target.stopping) return;
      this.timer = setTimeout(run, pauseMs);
      this.timer.unref();
    };
    // Следующий такт ставится и после отказа: иначе приём стоял бы до перезапуска.
    const run = (): void => {
      this.running = tick().then(
        (more) => next(more ? BUSY_PAUSE_MS : IDLE_PAUSE_MS),
        (error: unknown) => {
          next(IDLE_PAUSE_MS);
          this.options.log.warn({ reason: (error as Error).message }, 'collector-intake-failed');
        },
      );
    };
    run();
  }

  async stop(): Promise<void> {
    clearTimeout(this.timer);
    await this.running;
    clearTimeout(this.timer);
    this.close();
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.buffer.close();
  }

  /** `true` — порция кончилась по времени, в буфере ещё есть. */
  private async drainOnce(target: CollectorTarget, budgetMs: number): Promise<boolean> {
    const startedAt = performance.now();
    const halted = () => this.closed || target.stopping;
    while (!halted()) {
      const last = await runLanes({
        take: (afterSeq) => this.guarded(() => this.buffer.next(afterSeq), undefined),
        apply: (result, before) => this.applyLane(target, result, before),
        halted,
        spent: () => performance.now() - startedAt >= budgetMs,
      });
      this.pauseParked(target);
      // Отказ одного результата остальных не держит: они берутся заново.
      if (last !== 'failed') return last === 'spent';
    }
    return false;
  }

  private ageSec(readAtMs: number | undefined): number {
    return readAtMs === undefined ? 0 : Math.round((this.now() - readAtMs) / 1000);
  }

  private reportIfDue(): void {
    if (this.now() - this.reportedAt >= REPORT_EVERY_MS) this.report();
  }

  private pauseParked(target: CollectorTarget): void {
    for (const sourceId of this.guarded(() => this.buffer.takeParked(), [])) {
      this.guarded(() => target.noteParked(sourceId, this.now()), undefined);
    }
  }

  private applyLane(
    target: CollectorTarget,
    result: StoredResult,
    before: Promise<boolean>,
  ): LaneRun {
    const context: ApplyContext = {
      database: this.options.database,
      buffer: this.buffer,
      ledger: this.ledger,
      log: this.options.log,
      isTransient: () => target.stopping,
    };
    let prepared: PreparedReading | undefined;
    const handlers = {
      replaceSlice: async (stored: StoredResult) => {
        prepared = await target.prepareBuffered(stored);
      },
      commit: () => prepared?.commit(),
    };
    const outcome = applyResult(context, result, handlers, before);
    const done = outcome.then(async (applied) => {
      this.pauseParked(target);
      if (applied !== 'applied') return;
      await this.finish(prepared);
      this.applied += 1;
      this.reportIfDue();
    });
    return { outcome, done };
  }

  /** Срез и счётчики уже приняты: отказ догоняющего шага результат не возвращает. */
  private async finish(prepared: PreparedReading | undefined): Promise<void> {
    try {
      await prepared?.finish();
    } catch (error) {
      this.options.log.warn({ reason: (error as Error).message }, 'collector-finish-failed');
    }
  }

  private guarded<T>(work: () => T, fallback: T): T {
    if (this.closed) return fallback;
    try {
      return work();
    } catch (error) {
      this.options.log.warn({ reason: (error as Error).message }, 'collector-buffer-failed');
      return fallback;
    }
  }
}
