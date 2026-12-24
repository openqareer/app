import { DatabaseSync } from 'node:sqlite';
import { PLACEMENT_TABLES } from '../placement/placementSchema';

/** Directory, sources and FreeHire cards in memory, with short writers for tests. */
export interface BoardLinkTestDb {
  readonly db: DatabaseSync;
  company(key: string, name: string, over?: Readonly<Record<string, string>>): void;
  source(id: string, over?: Readonly<Record<string, string | number | null>>): void;
  placement(key: string | null, provider: string, slug: string, sourceId?: string): void;
  card(key: string, provider: string, slug: string): void;
  links(): unknown[];
}

const DIRECTORY = `CREATE TABLE company_directory (company_key TEXT PRIMARY KEY, company_name TEXT NOT NULL,
    website_url TEXT, careers_url TEXT, linkedin_url TEXT, linkedin_org_id TEXT, source_type TEXT NOT NULL,
    ats_provider TEXT, ats_slug TEXT, status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT 'x', updated_at TEXT NOT NULL DEFAULT 'x', evidence TEXT);
  CREATE INDEX idx_company_directory_name ON company_directory(company_name);
  CREATE TABLE vacancy_source_state (source_id TEXT PRIMARY KEY, last_sync_at TEXT, last_status TEXT,
    items_active_total INTEGER NOT NULL DEFAULT 0);`;

export const FREEHIRE_TABLES = `
  CREATE TABLE freehire_source_observations(slug text,kind text,provider text,identity text,refs text,
    observations integer,primary key(slug,kind,provider,identity)) without rowid;
  CREATE TABLE freehire_source_cards(slug text primary key,company_key text,match_status text,fetched_at text,
    digest text,jobs integer,links integer,truncated integer) without rowid;`;

type Row = Readonly<Record<string, string | number | null>>;
type Insert = (table: string, row: Row) => void;

function insertRow(db: DatabaseSync, table: string, row: Row): void {
  const columns = Object.keys(row);
  db.prepare(
    `INSERT OR IGNORE INTO ${table} (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`,
  ).run(...Object.values(row));
}

function insertCard(insert: Insert, key: string, provider: string, slug: string): void {
  insert('freehire_source_cards', { slug: key, company_key: key });
  insert('freehire_source_observations', {
    slug: key,
    kind: 'board',
    provider,
    identity: slug,
    observations: 1,
  });
}

export function openBoardLinkDb(withCards = true): BoardLinkTestDb {
  const db = new DatabaseSync(':memory:');
  db.exec(DIRECTORY + (withCards ? FREEHIRE_TABLES : ''));
  db.exec(PLACEMENT_TABLES);
  const insert: Insert = (table, row) => insertRow(db, table, row);
  return {
    db,
    company: (key, name, over = {}) =>
      insert('company_directory', {
        company_key: key,
        company_name: name,
        source_type: 'ats_direct',
        ...over,
      }),
    source: (id, over = {}) =>
      insert('vacancy_source_state', {
        source_id: id,
        last_sync_at: '2026-12-24T00:00:00Z',
        last_status: 'healthy',
        items_active_total: 3,
        ...over,
      }),
    placement: (key, provider, slug, sourceId) =>
      insert('company_placement', {
        placement_id: sourceId ? `ats:${sourceId}` : `ats:${provider}:${slug}`,
        company_key: key,
        type: 'ats',
        provider: sourceId ? 'other' : provider,
        slug,
        priority: 2,
        source_id: sourceId ?? null,
        discovered_by: sourceId ? 'source' : 'freehire',
        updated_at: 1,
      }),
    card: (key, provider, slug) => insertCard(insert, key, provider, slug),
    links: () =>
      db
        .prepare(
          'SELECT company_key AS company, source_id AS source, kind FROM company_board_link ORDER BY 1, 2',
        )
        .all()
        .map((row) => ({ ...row })),
  };
}

/** A company whose board is already read under a second card named after the board. */
export function addSecondCard(
  t: BoardLinkTestDb,
  key: string,
  name: string,
  provider: string,
  slug: string,
  holderName = name,
): string {
  const source = `ats-${provider}-${slug}`;
  t.company(key, name);
  t.company(`ats-${provider}-${key}`, holderName);
  t.source(source);
  t.placement(key, provider, slug);
  t.placement(`ats-${provider}-${key}`, provider, slug, source);
  t.card(key, provider, slug);
  return source;
}
