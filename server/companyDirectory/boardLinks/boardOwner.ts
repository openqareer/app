import type { DatabaseSync } from 'node:sqlite';
import { judgeBoardLink } from './boardLinkRules';
import { BoardLinkStore, boardOfSource } from './boardLinkStore';
import { CountryCheck } from './countryCheck';
import { knownRefusal } from './knownRefusals';

/**
 * B910: before a board gets a card of its own, looks for a company the directory already has. A name
 * is never enough: the company's placement or the source its FreeHire card names must point at this very
 * board. Several fitting companies, or a board shared by several, leave the old path; so does a base
 * where shared boards were never counted, since there a shared board looks like an own one.
 */
const NAMESAKES_MAX = 5;

function candidates(
  database: DatabaseSync,
  board: { readonly provider: string; readonly slug: string },
  sourceId: string,
  name: string,
): readonly string[] {
  const placed = database
    .prepare(
      `SELECT company_key AS k FROM company_placement
        WHERE placement_id = ? AND type = 'ats' AND company_key IS NOT NULL AND +source_id IS NULL`,
    )
    .get(`ats:${board.provider}:${board.slug.toLowerCase()}`) as { k: string } | undefined;
  if (placed) return [placed.k];
  const rows = database
    .prepare(
      `SELECT d.company_key AS k
         FROM (SELECT company_key FROM company_directory WHERE company_name = ? LIMIT ${NAMESAKES_MAX}) d
         JOIN company_source x ON x.company_key = d.company_key AND x.source = ? AND x.evidence LIKE 'card%'`,
    )
    .all(name, sourceId) as unknown as { k: string }[];
  return rows.map(({ k }) => k);
}

/** Everything a link needs besides the evidence; asked again for every adopted board. */
export function mayOwn(
  database: DatabaseSync,
  store: BoardLinkStore,
  companyKey: string,
  sourceId: string,
  boardName: string,
): boolean {
  const board = boardOfSource(sourceId);
  if (!board) return false;
  const ref = { companyKey, ...board, sourceId };
  const names = store.namesOf(ref);
  if (!names || knownRefusal(companyKey, sourceId)) return false;
  const shared = database
    .prepare(
      `SELECT EXISTS (SELECT 1 FROM company_board_shared) AS counted,
        (SELECT companies FROM company_board_shared WHERE source_id = ?) AS n`,
    )
    .get(sourceId) as unknown as { counted: number; n: number | null };
  if (!shared.counted) return false;
  const verdict = judgeBoardLink({
    companyKey,
    companyName: names.companyName,
    holderName: boardName,
    provider: board.provider,
    slug: board.slug,
    otherCompanies: shared.n === null ? 0 : shared.n - 1,
  });
  return (
    verdict.kind === 'same_company' && !new CountryCheck(database).differ(companyKey, sourceId)
  );
}

/** Links the board to its known company and returns the key, or null when a new card is due. */
export function linkKnownBoardOwner(
  database: DatabaseSync,
  sourceId: string,
  boardName: string | null,
): string | null {
  const board = boardOfSource(sourceId);
  if (!board || !boardName) return null;
  const found = candidates(database, board, sourceId, boardName);
  const only = found.length === 1 ? found[0] : undefined;
  if (!only) return null;
  const store = new BoardLinkStore(database);
  if (store.adminRefusal({ companyKey: only, ...board, sourceId })) return null;
  if (!mayOwn(database, store, only, sourceId, boardName)) return null;
  store.write(only, sourceId, 'same_company');
  return only;
}
