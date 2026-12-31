import type { DatabaseSync } from 'node:sqlite';
import { readEvidence } from '../../storePack/packedFields';

interface CardJob {
  readonly applyUrl?: string | null;
  readonly url?: string | null;
  readonly resolvedUrl?: string | null;
}

/** Jobs of the stored cards that name an apply link and no address of their own. */
export function countUnresolvedApplyUrlJobs(database: DatabaseSync): number {
  const cards = database
    .prepare('SELECT evidence FROM freehire_company_source_candidates')
    .iterate() as unknown as Iterable<{ evidence: string }>;
  let count = 0;
  for (const { evidence } of cards) {
    const { jobs } = JSON.parse(readEvidence(evidence)) as { jobs?: readonly CardJob[] | null };
    if (!Array.isArray(jobs)) continue;
    count += (jobs as readonly CardJob[]).filter(
      (job) => job.applyUrl && !job.url && !job.resolvedUrl,
    ).length;
  }
  return count;
}
