import type { DatabaseSync } from 'node:sqlite';
import type { BoardNameMode } from '../boardNameCode';
import {
  answeredKeys,
  answerTotals,
  prepareBoardNameAnswers,
  saveAnswer,
  type AnswerTotals,
} from './boardNameAnswers';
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

/** Summed from the stored answers; `failed` counts requests since the process started. */
export interface BoardNameTotals extends AnswerTotals {
  readonly failed: number;
}

const PER_TURN = 5;
const TURN_MS = 45_000;
const MAX_PENDING_RENAMES = 20;
const RELOAD_AFTER_MS = 6 * 3_600_000;
const PLATFORM_PAUSE_MS = 3_600_000;

/** Platforms take turns, so the first portion tries each of them. */
function alternate(items: readonly NameCandidate[]): NameCandidate[] {
  const seen = new Map<string, number>();
  const turns = items.map((item) => {
    const turn = seen.get(item.provider) ?? 0;
    seen.set(item.provider, turn + 1);
    return { item, turn };
  });
  return turns.sort((a, b) => a.turn - b.turn).map(({ item }) => item);
}

export class BoardNameJob {
  private queue: readonly NameCandidate[] = [];
  private loadedAt = Number.NEGATIVE_INFINITY;
  /** A platform that refused is left alone until this time. */
  private readonly pausedUntil = new Map<NameCandidate['provider'], number>();
  private running = false;
  private failed = 0;
  private readonly now: () => number;

  constructor(
    private readonly db: DatabaseSync,
    private readonly options: BoardNameOptions,
    private readonly deps: BoardNameDeps,
  ) {
    this.now = options.now ?? Date.now;
    prepareBoardNameAnswers(db);
  }

  private refill(): void {
    if (this.now() - this.loadedAt < RELOAD_AFTER_MS) return;
    const answered = answeredKeys(this.db, this.options.mode);
    this.queue = alternate(codeNamedBoards(this.db).filter((c) => !answered.has(c.companyKey)));
    this.loadedAt = this.now();
  }

  private full(): boolean {
    if (this.options.mode !== 'on') return false;
    return (
      renamedByJob(this.db) >= this.options.limit || pendingRenames(this.db) >= MAX_PENDING_RENAMES
    );
  }

  private next(): NameCandidate | undefined {
    const item = this.queue.find(
      (candidate) => this.now() >= (this.pausedUntil.get(candidate.provider) ?? 0),
    );
    if (item) this.queue = this.queue.filter((candidate) => candidate !== item);
    return item;
  }

  private record(item: NameCandidate, answer: NameAnswer): void {
    const base = { companyKey: item.companyKey, provider: item.provider, from: item.board };
    const mode = this.options.mode;
    const stored = { companyKey: item.companyKey, provider: item.provider, board: item.board };
    if (answer.kind !== 'name') {
      const names = answer.kind === 'mixed' ? answer.names.slice(0, 5) : [];
      const none = { name: null, namesake: null, rows: 0, bytes: 0 };
      saveAnswer(this.db, { ...stored, ...none, kind: answer.kind }, this.now());
      this.deps.log({ ...base, mode, names }, `board-name-${answer.kind}`);
      return;
    }
    const namesake = namesakeOf(this.db, item.companyKey, answer.name);
    const weight = renameWeight(this.db, item);
    if (mode === 'on') this.deps.rename(item.companyKey, answer.name);
    saveAnswer(
      this.db,
      { ...stored, kind: 'name', name: answer.name, namesake, ...weight },
      this.now(),
    );
    this.deps.log({ ...base, mode, to: answer.name, namesake, ...weight }, 'board-name');
  }

  private async one(item: NameCandidate): Promise<void> {
    try {
      this.record(item, await lookupBoardName(item, this.deps));
    } catch (error: unknown) {
      // A refusal (429, 403, quota) or a broken answer stops that platform for an hour.
      this.pausedUntil.set(item.provider, this.now() + PLATFORM_PAUSE_MS);
      this.failed += 1;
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
      return done > 0
        ? { ...answerTotals(this.db), failed: this.failed, left: this.queue.length }
        : undefined;
    } finally {
      this.running = false;
    }
  }
}
