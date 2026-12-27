import type { FreehireCompanyCard } from '../freehire/freehireClient';
import { boardsOfCard } from '../freehire/freehireImport';
import { isBoardCode } from '../boardNameCode';
import { NAMELESS_TALENTREEF_CLIENTS } from '../boardNameSkipList';

/**
 * B969: the employer's name as the platform or FreeHire states it. Nothing is derived from a slug:
 * where neither of them names the employer, there is no name.
 */
const TALENTREEF_SEARCH =
  'https://prod-kong.internal.talentreef.com/apply/proxy-es/search-en-us/posting/_search';
const TIMEOUT_MS = 20_000;
const PAGE_SIZE = 100;
/** The largest client holds 5 484 postings (prod 25.12). */
const MAX_PAGES = 100;
const PAGE_PAUSE_MS = 500;

export interface NameCandidate {
  readonly companyKey: string;
  readonly provider: 'jobappnetwork' | 'paycor';
  readonly board: string;
  readonly freehireSlug: string | null;
}

export interface NameSources {
  readonly fetchImpl?: typeof fetch;
  readonly companyCard: (slug: string) => Promise<FreehireCompanyCard | null>;
  readonly pause?: (ms: number) => Promise<void>;
}

export type NameAnswer =
  | { readonly kind: 'name'; readonly name: string }
  | { readonly kind: 'mixed'; readonly names: readonly string[] }
  | { readonly kind: 'none' };

const NONE: NameAnswer = { kind: 'none' };

const usable = (name: unknown): string | null => {
  if (typeof name !== 'string') return null;
  const value = name.trim();
  return value.length >= 2 && value.length <= 160 && !isBoardCode(value) ? value : null;
};

interface SearchPage {
  readonly names: readonly string[];
  readonly rows: number;
  readonly total: number;
}

async function searchPage(
  clientId: number,
  from: number,
  fetchImpl: typeof fetch,
): Promise<SearchPage> {
  const filter = [{ term: { clientId } }, { term: { internalOrExternal: 'externalOnly' } }];
  const response = await fetchImpl(TALENTREEF_SEARCH, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ query: { bool: { filter } }, from, size: PAGE_SIZE }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`talentreef name: ${response.status}`);
  const body = (await response.json()) as {
    hits?: {
      total?: number | { value?: number };
      hits?: { _source?: { clientName?: unknown } }[];
    };
  };
  const rows = body.hits?.hits ?? [];
  const total = body.hits?.total;
  return {
    names: rows.flatMap((hit) => usable(hit._source?.clientName) ?? []),
    rows: rows.length,
    total: (typeof total === 'number' ? total : total?.value) ?? rows.length,
  };
}

/** TalentReef names the client on every posting. One client id may hold several employers. */
async function talentReefName(board: string, sources: NameSources): Promise<NameAnswer> {
  const clientId = Number(board);
  if (!Number.isInteger(clientId) || clientId <= 0) return NONE;
  const names = new Set<string>();
  for (let page = 0; page < MAX_PAGES; page += 1) {
    if (page > 0) await sources.pause?.(PAGE_PAUSE_MS);
    const read = await searchPage(clientId, page * PAGE_SIZE, sources.fetchImpl ?? fetch);
    for (const name of read.names) names.add(name);
    if (names.size > 1) return { kind: 'mixed', names: [...names] };
    if (read.rows === 0 || (page + 1) * PAGE_SIZE >= read.total) break;
  }
  const [only] = names;
  return only ? { kind: 'name', name: only } : NONE;
}

/** The FreeHire card counts only while it still lists a board of this very client id. */
async function paycorName(candidate: NameCandidate, sources: NameSources): Promise<NameAnswer> {
  const slug = candidate.freehireSlug;
  if (!slug || isBoardCode(slug)) return NONE;
  const card = await sources.companyCard(slug);
  if (!card) return NONE;
  const sameBoard = boardsOfCard(card).some(
    (board) =>
      board.provider === 'paycor' && board.slug.toLowerCase() === candidate.board.toLowerCase(),
  );
  const name = sameBoard ? usable(card.name) : null;
  return name ? { kind: 'name', name } : NONE;
}

/** A failed request throws: the company is asked again. */
export function lookupBoardName(
  candidate: NameCandidate,
  sources: NameSources,
): Promise<NameAnswer> {
  if (candidate.provider !== 'jobappnetwork') return paycorName(candidate, sources);
  if (NAMELESS_TALENTREEF_CLIENTS.has(candidate.board)) return Promise.resolve(NONE);
  return talentReefName(candidate.board, sources);
}
