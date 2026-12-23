/**
 * B934: приём из буфера `collector.db` внутри обслуживания. Волна складывает
 * удачные списки в буфер, а отсюда они переносятся в основную базу порциями,
 * уступая остальным шагам. Отказ буфера сбор не останавливает: пишется напрямую.
 */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { applyNext, type ApplyContext, type ApplyOutcome } from './collectorApply';
import { openCollectorBuffer, type CollectorBuffer, type CollectorLog } from './collectorBuffer';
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

const DRAIN_BUDGET_MS = 2_000;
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
    const oldestAgeSec = Math.round((now - (stats.oldestReadAtMs ?? now)) / 1000);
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

  start(target: CollectorTarget): void {
    const tick = async (): Promise<boolean> => {
      // Без ключей сведения срез записался бы без кластеров: ждём, как и волна.
      const more = target.clusterKeysReady && (await this.drainOnce(target, DRAIN_BUDGET_MS));
      if (this.now() - this.reportedAt >= REPORT_EVERY_MS) this.report();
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
    while (!this.closed && !target.stopping) {
      const outcome = await this.applyOne(target);
      this.pauseParked(target);
      if (outcome === 'idle' || outcome === 'busy') return false;
      if (outcome === 'applied') this.applied += 1;
      if (performance.now() - startedAt >= budgetMs) return true;
    }
    return false;
  }

  private pauseParked(target: CollectorTarget): void {
    for (const sourceId of this.buffer.takeParked()) {
      this.guarded(() => target.noteParked(sourceId, this.now()), undefined);
    }
  }

  private applyOne(target: CollectorTarget): Promise<ApplyOutcome> {
    const context: ApplyContext = {
      database: this.options.database,
      buffer: this.buffer,
      ledger: this.ledger,
      log: this.options.log,
      isTransient: () => target.stopping,
    };
    let prepared: PreparedReading | undefined;
    return applyNext(context, {
      replaceSlice: async (result) => {
        prepared = await target.prepareBuffered(result);
      },
      commit: () => prepared?.commit(),
    }).then(async (outcome) => {
      if (outcome === 'applied') await this.finish(prepared);
      return outcome;
    });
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
