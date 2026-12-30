import { spawn, type ChildProcess } from 'node:child_process';
import type { SQLInputValue } from 'node:sqlite';

// Keep this worker self-contained so bundled production and tsx development
// run identical code without a second executable or a TypeScript loader.
const WORKER_SOURCE = `
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.argv[1], { readOnly: true });
db.exec('PRAGMA query_only = ON; PRAGMA busy_timeout = 5000;');
process.on('message', ({ id, sql, params }) => {
  const startedAt = Date.now();
  const fsReadBefore = process.resourceUsage().fsRead;
  try {
    const rows = db.prepare(sql).all(...params);
    const fsRead = process.resourceUsage().fsRead - fsReadBefore;
    process.send({ id, rows, startedAt, sqlMs: Date.now() - startedAt, fsRead });
  } catch { process.send({ id, error: 'vacancy_match_query_failed' }); }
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

/**
 * B940: who a snapshot build reads for. A screen waiting for the answer must not stand in line
 * behind a background build, so the two read through different processes.
 */
export interface ReadIntent {
  readonly background: boolean;
  readonly kind: 'main' | 'role';
}

/** What a slow read is named by in the journal; never its text or parameters. */
export interface ReadTag {
  readonly kind: ReadIntent['kind'] | 'siblings';
  readonly background: boolean;
  readonly path?: 'semantic' | 'legacy';
}

export interface VacancyMatchReaderOptions {
  /** Stop the process after this long without a read; the next read starts it again. */
  readonly idleMs?: number;
  readonly slowReadMs?: number;
  readonly log?: (entry: Record<string, unknown>) => void;
}

const DEFAULT_SLOW_READ_MS = 1_000;

const logToJournal = (entry: Record<string, unknown>): void => console.warn(JSON.stringify(entry));

/** What the pool store needs from a reader; tests inject a synchronous stand-in. */
export interface MatchRowReader {
  read(sql: string, params: SQLInputValue[], tag?: ReadTag): Promise<Row[]>;
  close(): void;
}
type Pending = {
  resolve: (rows: Row[]) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  sentAt: number;
  queuedAt: number;
  tag: ReadTag | undefined;
};

interface WorkerReply {
  id: number;
  rows?: Row[];
  error?: string;
  startedAt?: number;
  sqlMs?: number;
  fsRead?: number;
}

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
  private idleTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly databasePath: string,
    private readonly timeoutMs = 12_000,
    private readonly maxPending = 8,
    private readonly busyWait?: BusyWait,
    private readonly options: VacancyMatchReaderOptions = {},
  ) {}

  /** Whether the reader process is up. */
  get running(): boolean {
    return this.worker !== undefined;
  }

  /**
   * Создаёт изолированный reader после `listen`, пока кандидат ещё ничего не
   * ждёт. Сам SQL не выполняется: неизвестный профиль нельзя подменять
   * произвольным прогревочным запросом.
   */
  warm(): void {
    if (!this.closed) this.worker ??= this.startWorker();
  }

  read(sql: string, params: SQLInputValue[], tag?: ReadTag): Promise<Row[]> {
    if (this.closed) {
      return Promise.reject(new VacancyMatchUnavailable('vacancy_match_reader_closed', 0, 0));
    }
    const queuedAt = Date.now();
    if (this.pending.size >= this.maxPending) return this.waitForPlace(sql, params, tag);
    return this.send(sql, params, queuedAt, tag);
  }

  private busy(waitedMs: number): VacancyMatchUnavailable {
    return new VacancyMatchUnavailable('vacancy_match_reader_busy', waitedMs, this.pending.size);
  }

  private waitForPlace(sql: string, params: SQLInputValue[], tag?: ReadTag): Promise<Row[]> {
    const wait = this.busyWait;
    if (!wait || this.waiting.length >= wait.maxWaiting) return Promise.reject(this.busy(0));
    return new Promise((resolve, reject) => {
      const queuedAt = Date.now();
      const entry: Waiting = {
        start: () => {
          clearTimeout(entry.timer);
          this.send(sql, params, queuedAt, tag).then(resolve, reject);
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

  private send(
    sql: string,
    params: SQLInputValue[],
    queuedAt: number,
    tag: ReadTag | undefined,
  ): Promise<Row[]> {
    clearTimeout(this.idleTimer);
    const worker = this.worker ?? this.startWorker();
    return new Promise((resolve, reject) => {
      const id = ++this.sequence;
      const timer = setTimeout(() => this.stopWorker('vacancy_match_timeout'), this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer, sentAt: Date.now(), queuedAt, tag });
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
    worker.on('message', (message: WorkerReply) => {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      clearTimeout(pending.timer);
      this.pending.delete(message.id);
      if (message.error || !message.rows) pending.reject(new Error('vacancy_match_query_failed'));
      else {
        this.noteSlowRead(pending, message);
        pending.resolve(message.rows);
      }
      if (!this.pending.size) worker.unref();
      this.admitWaiting();
      this.stopWhenIdle();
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

  private noteSlowRead({ tag, queuedAt }: Pending, reply: WorkerReply): void {
    if (!tag) return;
    const queueMs = Math.max(0, (reply.startedAt ?? queuedAt) - queuedAt);
    const sqlMs = reply.sqlMs ?? 0;
    if (queueMs + sqlMs < (this.options.slowReadMs ?? DEFAULT_SLOW_READ_MS)) return;
    (this.options.log ?? logToJournal)({
      event: 'vacancy-match-read',
      kind: tag.kind,
      background: tag.background,
      path: tag.path ?? null,
      queueMs,
      sqlMs,
      rows: reply.rows?.length ?? 0,
      fsRead: reply.fsRead ?? null,
    });
  }

  private stopWhenIdle(): void {
    const { idleMs } = this.options;
    if (idleMs === undefined || this.pending.size > 0 || this.closed) return;
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      const worker = this.worker;
      this.worker = undefined;
      worker?.kill('SIGKILL');
    }, idleMs);
    this.idleTimer.unref();
  }

  private stopWorker(reason: string): void {
    clearTimeout(this.idleTimer);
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
