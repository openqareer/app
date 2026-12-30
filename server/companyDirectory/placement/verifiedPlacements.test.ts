import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import verdicts from '../../vacancies/verifiedSiteBoards.json';
import { atsBoardSourceId } from '../../vacancies/atsBoardAdapters';
import { readRolloutPlacementBoards } from '../../vacancies/placementBoardRollout';
import { SITE_BOARD_ROLLOUT_START_MS } from '../../vacancies/verifiedSiteBoards';
import { knownRefusal } from '../boardLinks/knownRefusals';
import { PlacementBackfill } from './placementBackfill';
import { PLACEMENT_TABLES } from './placementSchema';

const BOARD = 'ats:ashby:appcues';

function openDb(status = 'active'): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE company_directory (company_key TEXT PRIMARY KEY, company_name TEXT NOT NULL,
    website_url TEXT, careers_url TEXT, ats_provider TEXT, ats_slug TEXT, status TEXT NOT NULL, evidence TEXT);
    CREATE TABLE vacancy_source_state (source_id TEXT PRIMARY KEY);`);
  db.exec(PLACEMENT_TABLES);
  db.prepare(
    "INSERT INTO company_directory VALUES ('appcues', 'Appcues', 'https://appcues.com', NULL, NULL, NULL, ?, '{}')",
  ).run(status);
  return db;
}

function pass(db: DatabaseSync): void {
  const backfill = new PlacementBackfill(db, { now: () => 1 });
  while (!backfill.step().done);
}

const owner = (db: DatabaseSync) =>
  db.prepare('SELECT company_key AS k FROM company_placement WHERE placement_id = ?').get(BOARD);

describe('B910 placements of boards found only in site links', () => {
  it('adds the placement of a known company and lets the verified list read it', () => {
    const db = openDb();
    pass(db);
    expect(owner(db)).toEqual({ k: 'appcues' });
    // Day 2 of the rollout: the boards added on 25.12 stand after the first 1 000.
    const now = SITE_BOARD_ROLLOUT_START_MS + 86_400_000 + 1;
    expect(readRolloutPlacementBoards(db, now, {}).map((row) => row.atsSlug)).toEqual(['appcues']);
    db.prepare('INSERT INTO vacancy_source_state VALUES (?)').run(
      atsBoardSourceId('ashby', 'appcues'),
    );
    pass(db);
    expect(owner(db)).toEqual({ k: 'appcues' });
    expect(readRolloutPlacementBoards(db, now, {})).toHaveLength(1);
  });

  it('does nothing for a hidden company', () => {
    const db = openDb('hidden');
    pass(db);
    expect(owner(db)).toBeUndefined();
  });

  it('does not take a placement of another company', () => {
    const db = openDb();
    db.prepare(
      `INSERT INTO company_placement (placement_id, company_key, type, provider, slug, priority, discovered_by, updated_at)
       VALUES (?, 'other', 'ats', 'ashby', 'appcues', 2, 'admin', 0)`,
    ).run(BOARD);
    pass(db);
    expect(owner(db)).toEqual({ k: 'other' });
  });

  it('does not bring back a link an administrator removed', () => {
    const db = openDb();
    db.prepare(
      `INSERT INTO company_link_rejection (company_key, url_key, placement_id, actor, created_at)
       VALUES ('appcues', '', ?, 'admin', 0)`,
    ).run(BOARD);
    pass(db);
    expect(owner(db)).toBeUndefined();
  });

  it('adds only confirmed boards', () => {
    const confirmed = new Set(verdicts.confirmed.map(([placement]) => placement));
    expect(verdicts.placementsToAdd.filter((id) => !confirmed.has(id))).toEqual([]);
  });
});

describe('B910 boards moved to their checked owner', () => {
  const FELIX = 'ats:ashby:felix';
  const now = SITE_BOARD_ROLLOUT_START_MS + 86_400_000 + 1;

  function felixDb(owner = 'feliks', sourceId: string | null = null): DatabaseSync {
    const db = openDb();
    const company = db.prepare(
      "INSERT INTO company_directory VALUES (?, ?, NULL, NULL, NULL, NULL, 'active', '{}')",
    );
    for (const key of ['felix', 'feliks', 'other']) company.run(key, key);
    db.prepare(
      `INSERT INTO company_placement (placement_id, company_key, type, provider, slug, priority, source_id, discovered_by, updated_at)
       VALUES (?, ?, 'ats', 'ashby', 'felix', 2, ?, 'directory', 0)`,
    ).run(FELIX, owner, sourceId);
    return db;
  }
  const ownerOf = (db: DatabaseSync) =>
    db.prepare('SELECT company_key AS k FROM company_placement WHERE placement_id = ?').get(FELIX);

  it('moves the board from the named wrong card and starts reading it', () => {
    const db = felixDb();
    pass(db);
    pass(db);
    expect(ownerOf(db)).toEqual({ k: 'felix' });
    expect(readRolloutPlacementBoards(db, now, {}).map((row) => row.companyKey)).toContain('felix');
  });

  it('leaves a board that stands at any other card', () => {
    const db = felixDb('other');
    pass(db);
    expect(ownerOf(db)).toEqual({ k: 'other' });
  });

  it('leaves a board that is already read', () => {
    const db = felixDb('feliks', 'ats-ashby-felix');
    pass(db);
    expect(ownerOf(db)).toEqual({ k: 'feliks' });
  });

  it('leaves a link set by an administrator', () => {
    const db = felixDb();
    db.prepare(
      "INSERT INTO company_link_admin (placement_id, company_key, actor, created_at, updated_at) VALUES (?, 'feliks', 'admin', 0, 0)",
    ).run(FELIX);
    pass(db);
    expect(ownerOf(db)).toEqual({ k: 'feliks' });
  });

  it('keeps the board refused for the card it was taken from', () => {
    const source = atsBoardSourceId('ashby', 'felix');
    expect(knownRefusal('feliks', source)).toBe('name_differs');
    expect(knownRefusal('felix', source)).toBeNull();
  });

  it('moves only confirmed boards, each to another card', () => {
    const owners = new Map(verdicts.confirmed.map(([placement, key]) => [placement, key]));
    for (const [placement, from] of verdicts.placementsToMove) {
      expect(owners.get(placement!)).toBeTruthy();
      expect(owners.get(placement!)).not.toBe(from);
    }
  });
});
