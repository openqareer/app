import type { DatabaseSync } from 'node:sqlite';
import type { BoardNameMode } from '../boardNameCode';
import {
  lookupBoardName,
  type NameAnswer,
  type NameCandidate,
  type NameSources,
} from './boardNameLookup';
import {
  codeNamedBoards,
  namesakeOf,
  pendingRenames,
  renamedByJob,
  renameWeight,
} from './boardNameRecords';

/**
 * B969: gives companies named by a board code their real name, a few per turn. The write goes
 * through the admin's edit layer (journal, revert, override against importers), so `rename` is
 * the layer's `editFields` under the actor of this job; the layer rewrites vacancies in its own
 * time-bounded portions.
 */
export interface BoardNameDeps extends NameSources {
  readonly rename: (companyKey: string, name: string) => void;
  readonly log: (fields: Record<string, unknown>, message: string) => void;
}

export interface BoardNameOptions {
  readonly mode: Exclude<BoardNameMode, 'off'>;
  readonly limit: number;
  readonly now?: () => number;
}

/** Since the process started. */
export interface BoardNameTotals {
  readonly named: number;
  readonly mixed: number;
  readonly unnamed: number;
  readonly failed: number;
  readonly namesakes: number;
  readonly rows: number;
  readonly bytes: number;
}

const PER_TURN = 5;
const TURN_MS = 45_000;
const MAX_PENDING_RENAMES = 20;
const RELOAD_AFTER_MS = 6 * 3_600_000;
const PAYCOR_PAUSE_MS = 3_600_000;
const EMPTY: BoardNameTotals = {
  named: 0,
  mixed: 0,
  unnamed: 0,
  failed: 0,
  namesakes: 0,
  rows: 0,
  bytes: 0,
};

export class BoardNameJob {
  private queue: readonly NameCandidate[] = [];
  private loadedAt = Number.NEGATIVE_INFINITY;
  /** Answered already: not asked again until the process restarts. */
  private readonly settled = new Set<string>();
  private paycorUntil = 0;
  private running = false;
  private totals: BoardNameTotals = EMPTY;
  private readonly now: () => number;

  constructor(
    private readonly db: DatabaseSync,
    private readonly options: BoardNameOptions,
    private readonly deps: BoardNameDeps,
  ) {
    this.now = options.now ?? Date.now;
  }

  private refill(): void {
    if (this.now() - this.loadedAt < RELOAD_AFTER_MS) return;
    this.queue = codeNamedBoards(this.db).filter((item) => !this.settled.has(item.companyKey));
    this.loadedAt = this.now();
  }

  private full(): boolean {
    if (this.options.mode !== 'on') return false;
    return (
      renamedByJob(this.db) >= this.options.limit || pendingRenames(this.db) >= MAX_PENDING_RENAMES
    );
  }

  private next(): NameCandidate | undefined {
    const paused = this.now() < this.paycorUntil;
    const item = this.queue.find((candidate) => !paused || candidate.provider !== 'paycor');
    if (item) this.queue = this.queue.filter((candidate) => candidate !== item);
    return item;
  }

  private add(change: Partial<BoardNameTotals>): void {
    const entries = Object.keys(EMPTY) as (keyof BoardNameTotals)[];
    this.totals = Object.fromEntries(
      entries.map((key) => [key, this.totals[key] + (change[key] ?? 0)]),
    ) as unknown as BoardNameTotals;
  }

  private record(item: NameCandidate, answer: NameAnswer): void {
    const base = { companyKey: item.companyKey, provider: item.provider, from: item.board };
    const mode = this.options.mode;
    if (answer.kind !== 'name') {
      this.add(answer.kind === 'mixed' ? { mixed: 1 } : { unnamed: 1 });
      const names = answer.kind === 'mixed' ? answer.names.slice(0, 5) : [];
      this.deps.log({ ...base, mode, names }, `board-name-${answer.kind}`);
      return;
    }
    const namesake = namesakeOf(this.db, item.companyKey, answer.name);
    const weight = renameWeight(this.db, item);
    if (mode === 'on') this.deps.rename(item.companyKey, answer.name);
    this.add({ named: 1, namesakes: namesake ? 1 : 0, ...weight });
    this.deps.log({ ...base, mode, to: answer.name, namesake, ...weight }, 'board-name');
  }

  private async one(item: NameCandidate): Promise<void> {
    try {
      this.record(item, await lookupBoardName(item, this.deps));
      this.settled.add(item.companyKey);
    } catch (error: unknown) {
      // A FreeHire refusal (429, quota) stops Paycor for an hour.
      if (item.provider === 'paycor') this.paycorUntil = this.now() + PAYCOR_PAUSE_MS;
      this.add({ failed: 1 });
      const reason = error instanceof Error ? error.message : 'unknown';
      this.deps.log({ companyKey: item.companyKey, reason }, 'board-name-failed');
    }
  }

  private async turn(): Promise<number> {
    const startedAt = this.now();
    let done = 0;
    while (done < PER_TURN && this.now() - startedAt < TURN_MS && !this.full()) {
      const item = this.next();
      if (!item) break;
      await this.one(item);
      done += 1;
    }
    return done;
  }

  /** `undefined` when there was nothing to do or the previous turn still runs. */
  async tick(): Promise<(BoardNameTotals & { readonly left: number }) | undefined> {
    if (this.running) return undefined;
    this.running = true;
    try {
      this.refill();
      const done = await this.turn();
      return done > 0 ? { ...this.totals, left: this.queue.length } : undefined;
    } finally {
      this.running = false;
    }
  }
}
