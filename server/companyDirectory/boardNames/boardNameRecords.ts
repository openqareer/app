import type { DatabaseSync } from 'node:sqlite';
import { nameKey } from '../freehire/freehireImport';
import { isOwnBoardCode } from '../boardNameCode';
import type { NameCandidate } from './boardNameLookup';

/** B969: what the name job reads from the database. All reads go by an index. */
export const BOARD_NAME_ACTOR = { id: 'b969', name: 'b969' } as const;

const PROVIDERS = ['jobappnetwork', 'paycor'] as const;

interface DirectoryRow {
  company_key: string;
  company_name: string;
  ats_slug: string;
  evidence: string | null;
}

function freehireSlug(evidence: string | null): string | null {
  try {
    const value = (JSON.parse(evidence ?? '{}') as { freehire?: { value?: unknown } }).freehire
      ?.value;
    return typeof value === 'string' ? value : null;
  } catch {
    return null;
  }
}

/** Companies named by their board's code. A name somebody set by hand is left alone. */
export function codeNamedBoards(db: DatabaseSync): NameCandidate[] {
  const read = db.prepare(
    `SELECT company_key, company_name, ats_slug, evidence
       FROM company_directory INDEXED BY idx_company_directory_board
      WHERE ats_provider = ?`,
  );
  const edited = db.prepare(
    "SELECT 1 FROM company_field_override WHERE company_key = ? AND field = 'company_name'",
  );
  return PROVIDERS.flatMap((provider) =>
    (read.all(provider) as unknown as DirectoryRow[])
      .filter((row) => isOwnBoardCode(row.company_name, row.ats_slug))
      .filter((row) => !edited.get(row.company_key))
      .map((row) => ({
        companyKey: row.company_key,
        provider,
        board: row.ats_slug,
        freehireSlug: freehireSlug(row.evidence),
      })),
  );
}

/** Another company already carries this name: the cards are not merged, the list goes to B910. */
export function namesakeOf(db: DatabaseSync, companyKey: string, name: string): string | null {
  const byName = db
    .prepare(
      `SELECT company_key FROM company_directory INDEXED BY idx_company_directory_name
        WHERE company_name = ? AND company_key <> ? LIMIT 1`,
    )
    .get(name, companyKey) as { company_key: string } | undefined;
  const byAlias = db
    .prepare('SELECT company_key FROM company_alias WHERE alias_key = ? AND company_key <> ?')
    .get(nameKey(name), companyKey) as { company_key: string } | undefined;
  return byName?.company_key ?? byAlias?.company_key ?? null;
}

export interface RenameWeight {
  readonly rows: number;
  readonly bytes: number;
}

/** Open vacancies a rename rewrites and the size of their records: the estimate of the write. */
export function renameWeight(db: DatabaseSync, candidate: NameCandidate): RenameWeight {
  const row = db
    .prepare(
      `SELECT count(*) AS n, coalesce(sum(length(CAST(p.payload AS BLOB))), 0) AS bytes
         FROM vacancy_pool_index i INDEXED BY vacancy_pool_index_source
         JOIN vacancy_pool p ON p.id = i.id
        WHERE i.expired = 0 AND i.source_id = ?`,
    )
    .get(`ats-${candidate.provider}-${candidate.board}`) as { n: number; bytes: number };
  return { rows: row.n, bytes: row.bytes };
}

export function renamedByJob(db: DatabaseSync): number {
  const row = db
    .prepare(
      `SELECT count(*) AS n FROM company_field_override WHERE field = 'company_name' AND actor = ?`,
    )
    .get(BOARD_NAME_ACTOR.name) as { n: number };
  return row.n;
}

/** The rename layer has its own queue; the job waits while it is long. */
export function pendingRenames(db: DatabaseSync): number {
  const row = db
    .prepare("SELECT count(*) AS n FROM company_rename_job WHERE status IN ('pending','running')")
    .get() as { n: number };
  return row.n;
}
