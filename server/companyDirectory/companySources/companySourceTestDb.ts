import { DatabaseSync } from 'node:sqlite';
import { atsBoardSourceId, type AtsProvider } from '../../vacancies/atsBoardAdapters';
import { PLACEMENT_TABLES } from '../placement/placementSchema';

/** Directory, sources and FreeHire cards in memory, with short writers for tests. */
export interface CardJobRow {
  readonly source: string;
  readonly url?: string;
  readonly resolvedUrl?: string;
}

export interface CompanySourceTestDb {
  readonly db: DatabaseSync;
  company(key: string, over?: Readonly<Record<string, string>>): void;
  /** Row of `vacancy_source_state`, read a minute ago and healthy unless told otherwise. */
  source(id: string, over?: Readonly<Record<string, string | number | null>>): void;
  placement(key: string, provider: string, slug: string, sourceId?: string): void;
  /** A card the collector gave to no company. */
  ownerless(slug: string, name: string, jobs: readonly CardJobRow[]): void;
  /** A collected card: labels come from the jobs, boards are given as provider and address. */
  card(
    key: string,
    jobs: readonly CardJobRow[],
    boards?: readonly (readonly [string, string])[],
  ): void;
  rows(): readonly Record<string, unknown>[];
}

const TABLES = `CREATE TABLE company_directory (company_key TEXT PRIMARY KEY, company_name TEXT NOT NULL,
    website_url TEXT, careers_url TEXT, linkedin_url TEXT, linkedin_org_id TEXT, source_type TEXT NOT NULL,
    ats_provider TEXT, ats_slug TEXT, status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT 'x', updated_at TEXT NOT NULL DEFAULT 'x', evidence TEXT);
  CREATE TABLE vacancy_source_state (source_id TEXT PRIMARY KEY, last_sync_at TEXT, last_status TEXT,
    items_active_total INTEGER NOT NULL DEFAULT 0);`;
const CARD_TABLES = `
  CREATE TABLE freehire_source_observations(slug text,kind text,provider text,identity text,refs text,
    observations integer,primary key(slug,kind,provider,identity)) without rowid;
  CREATE TABLE freehire_source_cards(slug text primary key,company_key text,match_status text,fetched_at text,
    digest text,jobs integer,links integer,truncated integer) without rowid;
  CREATE INDEX freehire_source_owner ON freehire_source_cards(company_key);
  CREATE TABLE freehire_company_source_candidates (slug TEXT PRIMARY KEY, evidence TEXT NOT NULL,
    fetched_at TEXT NOT NULL) STRICT;`;

type Row = Readonly<Record<string, string | number | null>>;

function insert(db: DatabaseSync, table: string, row: Row): void {
  const columns = Object.keys(row);
  db.prepare(
    `INSERT OR REPLACE INTO ${table} (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`,
  ).run(...Object.values(row));
}

function writeCard(
  db: DatabaseSync,
  key: string,
  jobs: readonly CardJobRow[],
  boards: readonly (readonly [string, string])[],
): void {
  db.prepare('DELETE FROM freehire_source_observations WHERE slug = ?').run(key);
  insert(db, 'freehire_source_cards', { slug: key, company_key: key, jobs: jobs.length });
  insert(db, 'freehire_company_source_candidates', {
    slug: key,
    evidence: JSON.stringify({ slug: key, jobs }),
    fetched_at: 'x',
  });
  const observe = (kind: string, provider: string, identity: string, n: number): void =>
    insert(db, 'freehire_source_observations', {
      slug: key,
      kind,
      provider,
      identity,
      observations: n,
    });
  for (const label of new Set(jobs.map(({ source }) => source)))
    observe('label', label, '', jobs.filter(({ source }) => source === label).length);
  for (const [provider, slug] of boards) observe('board', provider, slug, 1);
}

function writeOwnerless(
  db: DatabaseSync,
  slug: string,
  name: string,
  jobs: readonly CardJobRow[],
): void {
  writeCard(db, slug, jobs, []);
  insert(db, 'freehire_source_cards', { slug, company_key: null });
  insert(db, 'freehire_company_source_candidates', {
    slug,
    evidence: JSON.stringify({ slug, name, jobs }),
    fetched_at: 'x',
  });
}

export function openCompanySourceDb(withCards = true): CompanySourceTestDb {
  const db = new DatabaseSync(':memory:');
  db.exec(TABLES + (withCards ? CARD_TABLES : ''));
  db.exec(PLACEMENT_TABLES);
  return {
    db,
    company: (key, over = {}) =>
      insert(db, 'company_directory', {
        company_key: key,
        company_name: key,
        source_type: 'freehire',
        ...over,
      }),
    source: (id, over = {}) =>
      insert(db, 'vacancy_source_state', {
        source_id: id,
        last_sync_at: new Date(Date.now() - 60_000).toISOString(),
        last_status: 'healthy',
        items_active_total: 3,
        ...over,
      }),
    placement: (key, provider, slug, sourceId) =>
      insert(db, 'company_placement', {
        placement_id: `ats:${provider}:${slug}`,
        company_key: key,
        type: 'ats',
        provider,
        slug,
        priority: 2,
        source_id: sourceId ?? null,
        discovered_by: 'freehire',
        updated_at: 1,
      }),
    card: (key, jobs, boards = []) => writeCard(db, key, jobs, boards),
    ownerless: (slug, name, jobs) => writeOwnerless(db, slug, name, jobs),
    rows: () =>
      db
        .prepare(
          'SELECT company_key AS company, source, kind, jobs, example FROM company_source ORDER BY 1, 2',
        )
        .all()
        .map((row) => ({ ...row })),
  };
}

/** A company with its own source, read as `over` says. */
export function addOwnSource(
  t: CompanySourceTestDb,
  key: string,
  over: Readonly<Record<string, string | number | null>> = {},
): void {
  const id = atsBoardSourceId('lever' as AtsProvider, key);
  t.company(key);
  t.source(id, over);
  t.placement(key, 'lever', key, id);
}
