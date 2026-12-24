import type { DatabaseSync } from 'node:sqlite';
import { atsBoardSourceId, type AtsProvider } from '../../vacancies/atsBoardAdapters';
import { judgeBoardLink } from './boardLinkRules';
import { BoardLinkStore, boardOfSource, type BoardLinkEvidence } from './boardLinkStore';
import { hasFreehireCards } from './sharedBoards';

/**
 * B910: before a board gets a card of its own, looks for a company the directory already has. A name
 * is never enough: the company's placement or its collected FreeHire card must point at this very
 * board. Several fitting companies, or a board shared by several, leave the old path; so does a base
 * where shared boards were never counted, since there a shared board looks like an own one.
 */
const NAMESAKES_MAX = 5;

interface Candidate {
  readonly companyKey: string;
  readonly evidence: BoardLinkEvidence;
}

function candidates(
  database: DatabaseSync,
  board: { readonly provider: string; readonly slug: string },
  sourceId: string,
  name: string,
): readonly Candidate[] {
  const placed = database
    .prepare(
      `SELECT company_key AS k FROM company_placement
        WHERE placement_id = ? AND type = 'ats' AND company_key IS NOT NULL AND +source_id IS NULL`,
    )
    .get(`ats:${board.provider}:${board.slug.toLowerCase()}`) as { k: string } | undefined;
  if (placed) return [{ companyKey: placed.k, evidence: 'placement+name' }];
  if (!hasFreehireCards(database)) return [];
  const rows = database
    .prepare(
      `SELECT d.company_key AS k, o.identity
         FROM (SELECT company_key FROM company_directory WHERE company_name = ? LIMIT ${NAMESAKES_MAX}) d
         JOIN freehire_source_cards c ON c.company_key = d.company_key
         JOIN freehire_source_observations o ON o.slug = c.slug AND o.kind = 'board'
          AND o.provider = ?`,
    )
    .all(name, board.provider) as unknown as { k: string; identity: string }[];
  const owners = rows.filter(
    (row) => atsBoardSourceId(board.provider as AtsProvider, row.identity) === sourceId,
  );
  return [...new Set(owners.map(({ k }) => k))].map((companyKey) => ({
    companyKey,
    evidence: 'card+name' as const,
  }));
}

/** Links the board to its known company and returns the key, or null when a new card is due. */
export function linkKnownBoardOwner(
  database: DatabaseSync,
  sourceId: string,
  boardName: string | null,
  now: number,
): string | null {
  const board = boardOfSource(sourceId);
  if (!board || !boardName) return null;
  const found = candidates(database, board, sourceId, boardName);
  const only = found.length === 1 ? found[0] : undefined;
  if (!only) return null;
  const store = new BoardLinkStore(database);
  const ref = { companyKey: only.companyKey, ...board, sourceId };
  const names = store.namesOf(ref);
  if (!names || store.adminRefusal(ref)) return null;
  const shared = database
    .prepare(
      `SELECT EXISTS (SELECT 1 FROM company_board_shared) AS counted,
        (SELECT companies FROM company_board_shared WHERE source_id = ?) AS n`,
    )
    .get(sourceId) as unknown as { counted: number; n: number | null };
  if (!shared.counted) return null;
  const verdict = judgeBoardLink({
    companyKey: only.companyKey,
    companyName: names.companyName,
    holderName: boardName,
    slug: board.slug,
    otherCompanies: shared.n === null ? 0 : shared.n - 1,
  });
  if (verdict.kind !== 'same_company') return null;
  store.write(only.companyKey, sourceId, verdict.kind, only.evidence, now);
  return only.companyKey;
}
