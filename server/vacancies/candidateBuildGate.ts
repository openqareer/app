import { VacancyMatchUnavailable } from './vacancyMatchReader';

/** `main` — the candidate's own list; `role` — the list of one role for «Карьера». */
export type BuildLane = 'main' | 'role';

/**
 * Prod 23.12 12:10Z: an edited fact changed the key of the main list and of 14 roles at once, ten
 * builds of one candidate ran together, and the list on the screen waited for all of them.
 * Each lane has its own places, so roles never hold the main list back.
 */
const MAX_RUNNING_PER_LANE = 2;
/**
 * Every edit asks for the main list and 14 roles again. Waiting builds count in the limit all
 * candidates share, so one candidate keeps no more than the store keeps snapshots for them.
 */
export const MAX_WAITING_PER_CANDIDATE = 24;

interface WaitingBuild {
  readonly key: string;
  readonly lane: BuildLane;
  /** Called once, with the lane whose place the build took. */
  readonly start: (lane: BuildLane) => void;
  /** Newer builds took all the places to wait. */
  readonly refuse: (error: Error) => void;
}

interface CandidateBuilds {
  readonly running: Readonly<Record<BuildLane, number>>;
  readonly waiting: readonly WaitingBuild[];
}

const NO_BUILDS: CandidateBuilds = { running: { main: 0, role: 0 }, waiting: [] };

export interface BuildCounts {
  readonly running: number;
  readonly waiting: number;
}

/** How many snapshots of one candidate are built at once; other candidates are not affected. */
export class CandidateBuildGate {
  private readonly builds = new Map<string, CandidateBuilds>();

  get size(): number {
    return this.builds.size;
  }

  counts(candidateId: string): BuildCounts {
    const { running, waiting } = this.of(candidateId);
    return { running: running.main + running.role, waiting: waiting.length };
  }

  /** Whether a build asked now would start at once. */
  hasPlace(candidateId: string, lane: BuildLane): boolean {
    return this.of(candidateId).running[lane] < MAX_RUNNING_PER_LANE;
  }

  async run<T>(
    candidateId: string,
    key: string,
    lane: BuildLane,
    work: () => Promise<T>,
  ): Promise<T> {
    // A promoted build starts in another lane than the one it was asked in.
    const taken = await new Promise<BuildLane>((start, refuse) => {
      const { running, waiting } = this.of(candidateId);
      this.settle(candidateId, { running, waiting: [...waiting, { key, lane, start, refuse }] });
    });
    try {
      return await work();
    } finally {
      const { running, waiting } = this.of(candidateId);
      this.settle(candidateId, { running: { ...running, [taken]: running[taken] - 1 }, waiting });
    }
  }

  /** A screen asks for a build that still waits: it goes first, in the lane the screen needs. */
  promote(candidateId: string, key: string, lane: BuildLane): void {
    const { running, waiting } = this.of(candidateId);
    const asked = waiting.find((build) => build.key === key);
    if (!asked) return;
    const raised = { ...asked, lane: lane === 'main' ? lane : asked.lane };
    const others = waiting.filter((build) => build !== asked);
    this.settle(candidateId, { running, waiting: [...others, raised] });
  }

  private of(candidateId: string): CandidateBuilds {
    return this.builds.get(candidateId) ?? NO_BUILDS;
  }

  /** The oldest role goes first: it is a list of facts edited since. */
  private withoutOldest(waiting: readonly WaitingBuild[]): readonly WaitingBuild[] {
    if (waiting.length <= MAX_WAITING_PER_CANDIDATE) return waiting;
    const oldest = waiting.find((build) => build.lane === 'role') ?? waiting[0]!;
    oldest.refuse(new VacancyMatchUnavailable('vacancy_match_queue_full', 0, waiting.length));
    return waiting.filter((build) => build !== oldest);
  }

  /** Stores the state with every free place taken, then starts the builds that took them. */
  private settle(candidateId: string, state: CandidateBuilds): void {
    const started: WaitingBuild[] = [];
    let { running, waiting } = state;
    for (const lane of ['main', 'role'] as const) {
      while (running[lane] < MAX_RUNNING_PER_LANE) {
        // The newest first: after several edits the older ones are lists of facts already changed.
        const next = waiting.filter((build) => build.lane === lane).at(-1);
        if (!next) break;
        started.push(next);
        waiting = waiting.filter((build) => build !== next);
        running = { ...running, [lane]: running[lane] + 1 };
      }
    }
    if (running.main + running.role === 0) this.builds.delete(candidateId);
    else this.builds.set(candidateId, { running, waiting: this.withoutOldest(waiting) });
    started.forEach((build) => build.start(build.lane));
  }
}
