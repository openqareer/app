import { spawn, type ChildProcess } from 'node:child_process';
import type { SQLInputValue } from 'node:sqlite';

// Keep this worker self-contained so bundled production and tsx development
// run identical code without a second executable or a TypeScript loader.
const WORKER_SOURCE = `
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.argv[1], { readOnly: true });
db.exec('PRAGMA query_only = ON; PRAGMA busy_timeout = 5000;');
process.on('message', ({ id, sql, params }) => {
  try { process.send({ id, rows: db.prepare(sql).all(...params) }); }
  catch { process.send({ id, error: 'vacancy_match_query_failed' }); }
});
`;

type Row = { payload: string };

/**
 * The pool could not be read right now (PRB-041): a timeout, a dead reader or a full queue. Nothing
 * is wrong with the request, so it is answered with a repeat, never as a server fault.
 */
export class VacancyMatchUnavailable extends Error {
  constructor(
    reason: string,
    readonly waitedMs: number,
    readonly pendingReads: number,
  ) {
    super(reason);
    this.name = 'VacancyMatchUnavailable';
  }
}

/** What the pool store needs from a reader; tests inject a synchronous stand-in. */
export interface MatchRowReader {
  read(sql: string, params: SQLInputValue[]): Promise<Row[]>;
  close(): void;
}
type Pending = {
  resolve: (rows: Row[]) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  sentAt: number;
};

/**
 * B702 (prod 16.12): fourteen role reads at once met eight places, and four were refused at once
 * while the reads in front of them were only slow. A read may wait for a place, for a bounded
 * time and in a bounded line; past either it is refused as busy, as before.
 */
export interface BusyWait {
  readonly waitMs: number;
  readonly maxWaiting: number;
}
type Waiting = { start: () => void; fail: (error: Error) => void; timer: ReturnType<typeof setTimeout> };

/** One bounded reader isolates slow SQLite/disk work from auth and HTTP. */
export class VacancyMatchReader implements MatchRowReader {
  private worker?: ChildProcess;
  private sequence = 0;
  private closed = false;
  private readonly pending = new Map<number, Pending>();
  private readonly waiting: Waiting[] = [];

  constructor(
    private readonly databasePath: string,
    private readonly timeoutMs = 12_000,
    private readonly maxPending = 8,
    private readonly busyWait?: BusyWait,
  ) {}

  /**
   * Создаёт изолированный reader после `listen`, пока кандидат ещё ничего не
   * ждёт. Сам SQL не выполняется: неизвестный профиль нельзя подменять
   * произвольным прогревочным запросом.
   */
  warm(): void {
    if (!this.closed) this.worker ??= this.startWorker();
  }

  read(sql: string, params: SQLInputValue[]): Promise<Row[]> {
    if (this.closed) {
      return Promise.reject(new VacancyMatchUnavailable('vacancy_match_reader_closed', 0, 0));
    }
    if (this.pending.size >= this.maxPending) return this.waitForPlace(sql, params);
    return this.send(sql, params);
  }

  private busy(waitedMs: number): VacancyMatchUnavailable {
    return new VacancyMatchUnavailable('vacancy_match_reader_busy', waitedMs, this.pending.size);
  }

  private waitForPlace(sql: string, params: SQLInputValue[]): Promise<Row[]> {
    const wait = this.busyWait;
    if (!wait || this.waiting.length >= wait.maxWaiting) return Promise.reject(this.busy(0));
    return new Promise((resolve, reject) => {
      const queuedAt = Date.now();
      const entry: Waiting = {
        start: () => {
          clearTimeout(entry.timer);
          this.send(sql, params).then(resolve, reject);
        },
        fail: reject,
        timer: setTimeout(() => {
          this.waiting.splice(this.waiting.indexOf(entry), 1);
          reject(this.busy(Date.now() - queuedAt));
        }, wait.waitMs),
      };
      this.waiting.push(entry);
    });
  }

  /** A place freed: the longest waiting read takes it. */
  private admitWaiting(): void {
    while (this.waiting.length > 0 && this.pending.size < this.maxPending && !this.closed) {
      this.waiting.shift()?.start();
    }
  }

  private send(sql: string, params: SQLInputValue[]): Promise<Row[]> {
    const worker = this.worker ?? this.startWorker();
    return new Promise((resolve, reject) => {
      const id = ++this.sequence;
      const timer = setTimeout(() => this.stopWorker('vacancy_match_timeout'), this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer, sentAt: Date.now() });
      worker.ref();
      worker.send?.({ id, sql, params });
    });
  }

  private startWorker(): ChildProcess {
    const worker = spawn(process.execPath, ['-e', WORKER_SOURCE, this.databasePath], {
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      serialization: 'advanced',
    });
    this.worker = worker;
    worker.on('message', (message: { id: number; rows?: Row[]; error?: string }) => {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      clearTimeout(pending.timer);
      this.pending.delete(message.id);
      if (message.error || !message.rows) pending.reject(new Error('vacancy_match_query_failed'));
      else pending.resolve(message.rows);
      if (!this.pending.size) worker.unref();
      this.admitWaiting();
    });
    worker.on('error', () => {
      if (this.worker === worker) this.stopWorker('vacancy_match_worker_failed');
    });
    worker.on('exit', () => {
      if (this.worker === worker) this.stopWorker('vacancy_match_worker_exited');
    });
    worker.unref();
    return worker;
  }

  private stopWorker(reason: string): void {
    const worker = this.worker;
    this.worker = undefined;
    const now = Date.now();
    const pendingReads = this.pending.size;
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(new VacancyMatchUnavailable(reason, now - pending.sentAt, pendingReads));
    }
    this.pending.clear();
    if (this.closed) {
      for (const entry of this.waiting.splice(0)) {
        clearTimeout(entry.timer);
        entry.fail(new VacancyMatchUnavailable('vacancy_match_reader_closed', 0, 0));
      }
    } else {
      this.admitWaiting();
    }
    // SIGKILL interrupts running native SQLite too; a Promise timeout alone
    // would leave the expensive query consuming disk and the reader occupied.
    if (worker) worker.kill('SIGKILL');
  }

  close(): void {
    this.closed = true;
    this.stopWorker('vacancy_match_reader_closed');
  }
}
