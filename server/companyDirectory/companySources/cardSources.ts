import { atsBoardSourceId, type AtsProvider } from '../../vacancies/atsBoardAdapters';

/** B910: what a collected FreeHire card says about the sources of its company. */
export interface CardObservation {
  readonly kind: 'label' | 'board';
  readonly provider: string;
  readonly identity: string;
  readonly observations: number;
}

export interface CardSource {
  readonly source: string;
  readonly kind: 'platform' | 'board';
  readonly provider: string;
  /** Board address as the card spells it; empty for a job site. */
  readonly identity: string;
  readonly jobs: number | null;
}

const FREEHIRE_LINK = /^https?:\/\/(?:[\w-]+\.)*freehire\.me(?:[/:?#]|$)/i;
/** Longer links carry tracking: the vacancy opens without the query. */
const EXAMPLE_MAX = 300;

/** One row per job site and per board; a label whose boards are known gives way to them. */
export function cardSources(observations: readonly CardObservation[]): readonly CardSource[] {
  const boards = new Map<string, CardSource>();
  for (const { kind, provider, identity } of observations) {
    if (kind !== 'board') continue;
    const source = atsBoardSourceId(provider as AtsProvider, identity);
    if (!boards.has(source))
      boards.set(source, { source, kind: 'board', provider, identity, jobs: null });
  }
  const jobs = new Map<string, number>();
  for (const { kind, provider, observations: n } of observations)
    if (kind === 'label') jobs.set(provider, (jobs.get(provider) ?? 0) + n);
  const boardsOf = (provider: string): number =>
    [...boards.values()].filter((board) => board.provider === provider).length;
  const labels = [...jobs]
    .filter(([provider]) => boardsOf(provider) === 0)
    .map(([provider, count]): CardSource => ({
      source: provider,
      kind: 'platform',
      provider,
      identity: '',
      jobs: count,
    }));
  return [
    ...labels,
    ...[...boards.values()].map((board) => ({
      ...board,
      jobs: boardsOf(board.provider) === 1 ? (jobs.get(board.provider) ?? null) : null,
    })),
  ];
}

interface CardJob {
  readonly source?: unknown;
  readonly url?: unknown;
  readonly resolvedUrl?: unknown;
}

function linkOf(job: CardJob): string | null {
  for (const value of [job.resolvedUrl, job.url]) {
    if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || FREEHIRE_LINK.test(value))
      continue;
    const link = value.length > EXAMPLE_MAX ? value.split(/[?#]/)[0]! : value;
    if (link.length <= EXAMPLE_MAX) return link;
  }
  return null;
}

/** A vacancy link per source; a board prefers a link that carries its own address. */
export function sourceExamples(
  evidence: string,
  sources: readonly CardSource[],
): ReadonlyMap<string, string> {
  let jobs: readonly CardJob[] = [];
  try {
    const parsed = (JSON.parse(evidence) as { jobs?: unknown } | null)?.jobs;
    if (Array.isArray(parsed))
      jobs = parsed.filter((job) => job !== null && typeof job === 'object');
  } catch {
    // A broken card has no example; the source itself is known from the observations.
    return new Map();
  }
  const links = new Map<string, string[]>();
  for (const job of jobs) {
    const link = linkOf(job);
    if (link === null || typeof job.source !== 'string') continue;
    const known = links.get(job.source);
    if (known) known.push(link);
    else links.set(job.source, [link]);
  }
  const found = sources.flatMap(({ source, provider, identity }): [string, string][] => {
    const own = links.get(provider) ?? [];
    const named =
      identity && own.find((link) => link.toLowerCase().includes(identity.toLowerCase()));
    const only = sources.filter((other) => other.provider === provider).length === 1;
    const link = named || (only ? own[0] : undefined);
    return link ? [[source, link]] : [];
  });
  return new Map(found);
}
