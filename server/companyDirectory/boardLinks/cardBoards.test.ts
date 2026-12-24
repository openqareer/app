import { describe, expect, it } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { BoardLinkBackfill, type BoardLinkReport } from './boardLinkBackfill';
import { openBoardLinkDb, type BoardLinkTestDb } from './boardLinkTestDb';

function run(db: DatabaseSync, mode: 'on' | 'count' = 'on', now = 1): BoardLinkReport {
  const backfill = new BoardLinkBackfill(db, { mode, chunk: 2, now: () => now });
  for (let step = 0; step < 500; step += 1) {
    const report = backfill.step();
    if (report.done) return report;
  }
  throw new Error('the pass never ended');
}

/** A board read under its own card; the companies know it only from the collected cards. */
function board(t: BoardLinkTestDb, provider: string, slug: string, holder: string): string {
  const source = `ats-${provider}-${slug}`;
  const holderKey = `ats-${provider}-${slug.replace(/[^a-z0-9]+/g, '-')}`;
  t.source(source);
  t.company(holderKey, holder);
  t.placement(holderKey, provider, slug, source);
  return source;
}

function named(
  t: BoardLinkTestDb,
  key: string,
  name: string,
  provider: string,
  slug: string,
): void {
  t.company(key, name);
  t.card(key, provider, slug);
}

describe('boards known only from the collected cards', () => {
  it('links the company named like the board and adds no placement', () => {
    const t = openBoardLinkDb();
    const source = board(t, 'jazzhr', 'aurex', 'Aurex');
    named(t, 'aurex', 'Aurex', 'jazzhr', 'aurex');
    const before = t.db.prepare('SELECT * FROM company_placement ORDER BY 1').all();
    expect(run(t.db)).toMatchObject({ linked: 1, fromCards: 1, written: 1 });
    expect(t.links()).toEqual([{ company: 'aurex', source, kind: 'same_company' }]);
    expect(t.db.prepare('SELECT * FROM company_placement ORDER BY 1').all()).toEqual(before);
  });

  it('does not take the board of a staffing agency for a network', () => {
    const t = openBoardLinkDb();
    board(t, 'jazzhr', 'staffco', 'StaffCo');
    for (const name of ['Acme', 'Hilton Reno', 'Hilton Ulm'])
      named(t, name.toLowerCase().replace(' ', '-'), name, 'jazzhr', 'staffco');
    expect(run(t.db)).toMatchObject({ linked: 0, refused: { network_unproven: 3 } });
    expect(t.links()).toEqual([]);
  });

  it('knows a network by the brand most of its points share, when the board names nobody', () => {
    const t = openBoardLinkDb();
    t.source('ats-helixjobs-47');
    for (const city of ['Bonn', 'Ulm', 'Kiel'])
      named(t, `remondis-${city.toLowerCase()}`, `REMONDIS ${city}`, 'helixjobs', '47');
    named(t, 'other', 'Other', 'helixjobs', '47');
    expect(run(t.db)).toMatchObject({ network: 3, refused: { network_unproven: 1 } });
  });

  it('ties every point of a network to its board as a network', () => {
    const t = openBoardLinkDb();
    const source = board(t, 'careerplug', 'pjs-careers', "PJ's Coffee");
    named(t, 'pjs-algiers', "PJ's Algiers", 'careerplug', 'pjs-careers');
    named(t, 'pjs-metairie', "PJ's Metairie", 'careerplug', 'pjs-careers');
    expect(run(t.db)).toMatchObject({ linked: 2, network: 2 });
    expect(t.links()).toEqual([
      { company: 'pjs-algiers', source, kind: 'network' },
      { company: 'pjs-metairie', source, kind: 'network' },
    ]);
  });

  it('does not attach a single board under another name, a test board or an unread one', () => {
    const t = openBoardLinkDb();
    board(t, 'jazzhr', 'getfresh', 'Get Fresh');
    named(t, 'city-produce', 'City Produce', 'jazzhr', 'getfresh');
    board(t, 'lever', 'aurex-sandbox', 'Aurex');
    named(t, 'aurex', 'Aurex', 'lever', 'aurex-sandbox');
    named(t, 'elevor', 'Elevor', 'inhire', 'elevor');
    expect(run(t.db)).toMatchObject({ linked: 0, refused: { name_differs: 1, test_board: 1 } });
    expect(t.links()).toEqual([]);
  });

  it('keeps what the check of 22.12 refused', () => {
    const t = openBoardLinkDb();
    const slug = '02096a60-0fcf-4601-9a86-520d5b15ba96:19000101_000001';
    board(t, 'adp', slug, 'Interface');
    named(t, 'interface', 'Interface', 'adp', slug);
    expect(run(t.db)).toMatchObject({ linked: 0, refused: { name_differs: 1 } });
  });

  it('respects the admin and leaves a company with a place or a source of its own', () => {
    const t = openBoardLinkDb();
    for (const key of ['alpha', 'bravo', 'charlie']) {
      board(t, 'jazzhr', `${key}works`, `${key} works`);
      named(t, key, `${key} works`, 'jazzhr', `${key}works`);
    }
    t.db
      .exec(`INSERT INTO company_link_rejection (company_key, url_key, provider, slug, placement_id, actor, created_at)
      VALUES ('alpha','','jazzhr','alphaworks','','admin',1)`);
    t.placement('bravo', 'lever', 'bravo');
    t.source('ats-lever-charlie');
    t.placement('charlie', 'lever', 'charlie', 'ats-lever-charlie');
    expect(run(t.db)).toMatchObject({ linked: 0, refused: { rejected: 1 } });
    expect(t.links()).toEqual([]);
  });

  it('gives the same links on a second pass and after the cards are collected again', () => {
    const t = openBoardLinkDb();
    for (const key of ['alpha', 'bravo', 'charlie', 'delta', 'echo']) {
      board(t, 'jazzhr', `${key}works`, `${key} works`);
      named(t, key, `${key} works`, 'jazzhr', `${key}works`);
    }
    run(t.db);
    const first = t.db.prepare('SELECT * FROM company_source ORDER BY 1, 2').all();
    expect(first).toHaveLength(5);
    t.card('alpha', 'jazzhr', 'alphaworks');
    expect(run(t.db, 'on', 99)).toMatchObject({ linked: 5, written: 0, removed: 0 });
    expect(t.db.prepare('SELECT * FROM company_source ORDER BY 1, 2').all()).toEqual(first);
  });

  it('counts without writing in the count mode', () => {
    const t = openBoardLinkDb();
    board(t, 'jazzhr', 'aurex', 'Aurex');
    named(t, 'aurex', 'Aurex', 'jazzhr', 'aurex');
    expect(run(t.db, 'count')).toMatchObject({ fromCards: 1, written: 0 });
    expect(t.links()).toEqual([]);
  });
});
