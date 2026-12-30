import type { DatabaseSync } from 'node:sqlite';
import verdicts from '../../vacancies/verifiedSiteBoards.json';
import { PLACEMENT_PRIORITY, type Placement } from './placementModel';
import { atsPublicUrl } from './placementWriter';

/**
 * B910: boards seen only in links of company sites have no placement, and the verified list admits
 * placements alone. `placementsToAdd` names the few whose owner was checked by hand. A placement that
 * exists is left as it is, and one an administrator removed does not come back.
 */
export type VerifiedPlacement = Placement & { readonly url: string | null };

const toAdd: ReadonlySet<string> = new Set(verdicts.placementsToAdd);
const BOARDS: readonly VerifiedPlacement[] = verdicts.confirmed.flatMap((row) => {
  const [placementId = '', companyKey = '', provider = '', slug = ''] = row;
  if (!toAdd.has(placementId)) return [];
  return [
    {
      placementId,
      companyKey,
      type: 'ats' as const,
      provider,
      slug,
      priority: PLACEMENT_PRIORITY.ats,
      sourceId: '',
      url: atsPublicUrl(provider, slug),
    },
  ];
});

export function missingVerifiedBoards(database: DatabaseSync): readonly VerifiedPlacement[] {
  const wanted = database.prepare(
    `SELECT 1 FROM company_directory d
      WHERE d.company_key = ?2 AND d.status IN ('active', 'dormant')
        AND NOT EXISTS (SELECT 1 FROM company_placement p WHERE p.placement_id = ?1)
        AND NOT EXISTS (SELECT 1 FROM company_link_rejection r
          WHERE r.company_key = d.company_key AND r.placement_id = ?1)`,
  );
  return BOARDS.filter((board) => wanted.get(board.placementId, board.companyKey) !== undefined);
}

const wrongOwner: ReadonlyMap<string, string> = new Map(
  verdicts.placementsToMove.map(([placementId = '', from = '']) => [placementId, from]),
);
const MOVES = verdicts.confirmed.flatMap(([placementId = '', to = '']) => {
  const from = wrongOwner.get(placementId);
  return from ? [{ placementId, from, to }] : [];
});

/**
 * B910: boards the directory gave to a namesake, a hidden or a sister card, moved to the checked owner.
 * Only from the card named in `placementsToMove`, only while nothing reads the board, never a link an
 * administrator set. Runs inside the caller's transaction and returns the number of moved placements.
 */
export function moveVerifiedBoards(database: DatabaseSync, now: number): number {
  const move = database.prepare(
    `UPDATE company_placement SET company_key = ?3, updated_at = ?4
      WHERE placement_id = ?1 AND company_key = ?2 AND source_id IS NULL
        AND EXISTS (SELECT 1 FROM company_directory d
          WHERE d.company_key = ?3 AND d.status IN ('active', 'dormant'))
        AND NOT EXISTS (SELECT 1 FROM company_link_admin a WHERE a.placement_id = ?1)
        AND NOT EXISTS (SELECT 1 FROM company_link_rejection r
          WHERE r.company_key = ?3 AND r.placement_id = ?1)`,
  );
  return MOVES.reduce(
    (moved, { placementId, from, to }) =>
      moved + Number(move.run(placementId, from, to, now).changes),
    0,
  );
}
