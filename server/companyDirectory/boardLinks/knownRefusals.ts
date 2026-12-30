import { atsBoardSourceId, type AtsProvider } from '../../vacancies/atsBoardAdapters';
import verdicts from '../../vacancies/verifiedSiteBoards.json';
import type { BoardLinkRefusal } from './boardLinkRules';

/**
 * B910: what the check of 22.12 already said about boards and namesakes. A test board belongs to
 * nobody; a namesake is refused only for the company it was compared with.
 */
const NOBODYS = /^(?:test_board|test_environment|scam_posting)/;
const NAMESAKE = /^(?:name|company_website_differs)/;

const testBoards = new Set<string>();
const namesakes = new Set<string>();
/** A board moved to its real owner stays refused for the card it was taken from. */
const moved = verdicts.placementsToMove.map((row) => [...row, 'name_differs: moved']);
for (const row of [...verdicts.refused, ...moved]) {
  const [place = '', companyKey = '', reason = ''] = row.map((value) => value ?? '');
  const board = /^ats:([a-z0-9]+):(.+)$/.exec(place);
  if (!board) continue;
  const sourceId = atsBoardSourceId(board[1] as AtsProvider, board[2]!);
  if (NOBODYS.test(reason)) testBoards.add(sourceId);
  else if (NAMESAKE.test(reason)) namesakes.add(`${companyKey}\n${sourceId}`);
}

export function knownRefusal(
  companyKey: string,
  sourceId: string,
): Extract<BoardLinkRefusal, 'test_board' | 'name_differs'> | null {
  if (testBoards.has(sourceId)) return 'test_board';
  return namesakes.has(`${companyKey}\n${sourceId}`) ? 'name_differs' : null;
}
