/** `main` — the candidate's own list; `role` — the list of one role for «Карьера». */
export type BuildLane = 'main' | 'role';

/**
 * Prod 23.12 12:10Z: an edited fact changed the key of the main list and of 14 roles at once, ten
 * builds of one candidate ran together, and the list on the screen waited for all of them.
 * Each lane has its own places, so roles never hold the main list back.
 */
const MAX_RUNNING_PER_LANE = 2;

interface WaitingBuild {
  readonly key: string;
  readonly lane: BuildLane;
  /** Called once, with the lane whose place the build took. */
  readonly start: (lane: BuildLane) => void;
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
    const taken = await new Promise<BuildLane>((start) => {
      const { running, waiting } = this.of(candidateId);
      this.settle(candidateId, { running, waiting: [...waiting, { key, lane, start }] });
    });
    try {
      return await work();
    } finally {
      const { running, waiting } = this.of(candidateId);
      this.settle(candidateId, { running: { ...running, [taken]: running[taken] - 1 }, waiting });
    }
  }

  /** The main list needs a build that waits among the roles. */
  promote(candidateId: string, key: string): void {
    const { running, waiting } = this.of(candidateId);
    if (!waiting.some((build) => build.key === key && build.lane === 'role')) return;
    this.settle(candidateId, {
      running,
      waiting: waiting.map((build) => (build.key === key ? { ...build, lane: 'main' } : build)),
    });
  }

  private of(candidateId: string): CandidateBuilds {
    return this.builds.get(candidateId) ?? NO_BUILDS;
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
    else this.builds.set(candidateId, { running, waiting });
    started.forEach((build) => build.start(build.lane));
  }
}
