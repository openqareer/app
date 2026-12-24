import { describe, expect, it } from 'vitest';
import { PlacementBackfill } from '../placement/placementBackfill';
import { openBoardLinkDb, type BoardLinkTestDb } from './boardLinkTestDb';

const VACANCIES = `CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, source_id TEXT NOT NULL, expired INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE vacancy_cluster_input (id TEXT PRIMARY KEY, cluster_json TEXT NOT NULL);
  CREATE TABLE vacancy_match_row (id TEXT PRIMARY KEY, pack TEXT NOT NULL);`;

function openWithVacancy(source: string, company: string): BoardLinkTestDb {
  const t = openBoardLinkDb();
  t.db.exec(VACANCIES);
  t.db.prepare("INSERT INTO vacancy_pool_index (id, source_id) VALUES ('v1', ?)").run(source);
  t.db
    .prepare("INSERT INTO vacancy_cluster_input (id, cluster_json) VALUES ('v1', ?)")
    .run(JSON.stringify({ company }));
  t.source(source);
  t.db.exec("INSERT INTO company_board_shared VALUES ('ats-lever-some-network', 2, 1)");
  return t;
}

function pass(
  t: BoardLinkTestDb,
  linkKnownBoards = true,
): { companies: string[]; owner: string | null } {
  for (const now of [1, 2]) {
    const backfill = new PlacementBackfill(t.db, { now: () => now, linkKnownBoards });
    while (!backfill.step().done);
  }
  const companies = t.db.prepare('SELECT company_key AS k FROM company_directory ORDER BY 1').all();
  const row = t.db
    .prepare('SELECT company_key AS k FROM company_placement WHERE source_id IS NOT NULL')
    .get();
  return {
    companies: companies.map((c) => String(c.k)),
    owner: (row?.k as string | undefined) ?? null,
  };
}

describe('a new board of a company the directory already has', () => {
  it('links the company of the FreeHire card instead of adding a second card', () => {
    const t = openWithVacancy('ats-jazzhr-mcateepsychology', 'McAtee Psychology');
    t.company('mcatee-psychology', 'McAtee Psychology');
    t.card('mcatee-psychology', 'jazzhr', 'mcateepsychology');
    expect(pass(t)).toEqual({ companies: ['mcatee-psychology'], owner: 'mcatee-psychology' });
    expect(t.links()).toEqual([
      { company: 'mcatee-psychology', source: 'ats-jazzhr-mcateepsychology', kind: 'same_company' },
    ]);
  });

  it('still adds a card when only the name agrees and nothing points at the board', () => {
    const t = openWithVacancy('ats-jazzhr-apex', 'Apex');
    t.company('apex-inc', 'Apex');
    expect(pass(t).companies).toEqual(['apex-inc', 'ats-jazzhr-apex']);
    expect(t.links()).toEqual([]);
  });

  it('does not give a shared board to one of its companies', () => {
    const t = openWithVacancy('ats-careerplug-pjs-careers', "PJ's Algiers");
    t.company('pjs-algiers', "PJ's Algiers");
    t.card('pjs-algiers', 'careerplug', 'pjs-careers');
    t.db.exec(
      "INSERT INTO company_board_shared (source_id, companies, updated_at) VALUES ('ats-careerplug-pjs-careers', 52, 1)",
    );
    expect(pass(t).owner).toBe('ats-careerplug-pjs');
  });

  it('changes nothing while the flag is off', () => {
    const t = openWithVacancy('ats-jazzhr-mcateepsychology', 'McAtee Psychology');
    t.company('mcatee-psychology', 'McAtee Psychology');
    t.card('mcatee-psychology', 'jazzhr', 'mcateepsychology');
    expect(pass(t, false).owner).toBe('ats-jazzhr-mcateepsychology');
    expect(t.links()).toEqual([]);
  });

  it('keeps the old path until shared boards are counted', () => {
    const t = openWithVacancy('ats-jazzhr-mcateepsychology', 'McAtee Psychology');
    t.company('mcatee-psychology', 'McAtee Psychology');
    t.card('mcatee-psychology', 'jazzhr', 'mcateepsychology');
    t.db.exec('DELETE FROM company_board_shared');
    expect(pass(t).owner).toBe('ats-jazzhr-mcateepsychology');
    expect(t.links()).toEqual([]);
  });

  it('does not bring back a board the admin rejected', () => {
    const t = openWithVacancy('ats-jazzhr-mcateepsychology', 'McAtee Psychology');
    t.company('mcatee-psychology', 'McAtee Psychology');
    t.card('mcatee-psychology', 'jazzhr', 'mcateepsychology');
    t.db
      .exec(`INSERT INTO company_link_rejection (company_key, url_key, provider, slug, placement_id, actor, created_at)
      VALUES ('mcatee-psychology','','jazzhr','mcateepsychology','','admin',1)`);
    expect(pass(t).owner).not.toBe('mcatee-psychology');
  });

  it('does not attach a namesake the check of 22.12 refused', () => {
    const t = openWithVacancy('ats-jazzhr-leap', 'Leap');
    t.company('leap', 'Leap');
    t.card('leap', 'jazzhr', 'leap');
    expect(pass(t).owner).not.toBe('leap');
    expect(t.links()).toEqual([]);
  });
});
