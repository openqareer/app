import { describe, expect, it } from 'vitest';
import { PlacementBackfill } from '../placement/placementBackfill';
import { openBoardLinkDb, type BoardLinkTestDb } from './boardLinkTestDb';

function openWithVacancy(source: string, company: string): BoardLinkTestDb {
  const t = openBoardLinkDb();
  t.vacancy(source, company);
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

describe('an adopted board is taken back', () => {
  const SOURCE = 'ats-jazzhr-mcateepsychology';
  const OWN_CARD = 'ats-jazzhr-mcateepsychology';

  function adopted(): BoardLinkTestDb {
    const t = openWithVacancy(SOURCE, 'McAtee Psychology');
    t.company('mcatee-psychology', 'McAtee Psychology');
    t.card('mcatee-psychology', 'jazzhr', 'mcateepsychology');
    expect(pass(t).owner).toBe('mcatee-psychology');
    return t;
  }
  const marks = (t: BoardLinkTestDb): number =>
    t.db.prepare('SELECT * FROM company_board_adoption').all().length;
  const refuse = `INSERT INTO company_link_rejection (company_key, url_key, provider, slug, placement_id, actor, created_at)
    VALUES ('mcatee-psychology','','jazzhr','mcateepsychology','','admin',1)`;

  it('stays while the ground is there', () => {
    const t = adopted();
    expect(pass(t).owner).toBe('mcatee-psychology');
    expect(marks(t)).toBe(1);
  });

  it('once the flag is off, and is adopted again when it is on', () => {
    const t = adopted();
    expect(pass(t, false).owner).toBe(OWN_CARD);
    expect(t.links()).toEqual([]);
    expect(marks(t)).toBe(0);
  });

  it.each([
    ['the admin rejected it', refuse],
    ['the card names the board no more', 'DELETE FROM company_source'],
    ['the company is hidden', "UPDATE company_directory SET status = 'hidden'"],
    ['the company bears another name', "UPDATE company_directory SET company_name = 'Other'"],
    ['the board turned out shared', `INSERT INTO company_board_shared VALUES ('${SOURCE}', 9, 1)`],
  ])('when %s', (_, sql) => {
    const t = adopted();
    t.db.exec(sql);
    // A shared board named after the company stays its own, so the address must say nothing here.
    if (sql.includes('shared'))
      t.db.exec("UPDATE company_board_adoption SET board_name = 'Network of clinics'");
    expect(pass(t).owner).toBe(OWN_CARD);
    expect(marks(t)).toBe(0);
    expect(t.links()).toEqual([]);
  });

  it('but not when the admin or a merge took the placement over', () => {
    const t = adopted();
    t.db
      .exec(`INSERT INTO company_link_admin (placement_id, company_key, polled, actor, created_at, updated_at)
        SELECT placement_id, company_key, 0, 'admin', 1, 1 FROM company_placement`);
    expect(pass(t, false).owner).toBe('mcatee-psychology');
    const merged = adopted();
    merged.company('target', 'Target');
    merged.db.exec("UPDATE company_placement SET company_key = 'target'");
    expect(pass(merged, false).owner).toBe('target');
    expect(marks(merged)).toBe(0);
  });

  it('never touches a company the placement had before the link', () => {
    const t = openWithVacancy('ats-lever-aurex', 'Aurex');
    t.company('aurex', 'Aurex');
    t.placement('aurex', 'lever', 'aurex');
    expect(pass(t).owner).toBe('aurex');
    expect(marks(t)).toBe(0);
    expect(pass(t, false).owner).toBe('aurex');
  });
});

describe('a namesake in another country', () => {
  const open = (geo: string | null, place: string, site?: string): BoardLinkTestDb => {
    const t = openBoardLinkDb();
    t.vacancy('ats-jazzhr-aurex', 'Aurex', place);
    t.source('ats-jazzhr-aurex');
    t.db.exec("INSERT INTO company_board_shared VALUES ('ats-lever-some-network', 2, 1)");
    t.company('aurex-group', 'Aurex', {
      ...(geo ? { geo } : {}),
      ...(site ? { website_url: site } : {}),
    });
    t.card('aurex-group', 'jazzhr', 'aurex');
    return t;
  };

  it('is left for a check when both countries are known and differ', () => {
    expect(pass(open('Germany', 'Austin, TX, United States')).owner).not.toBe('aurex-group');
    expect(pass(open(null, 'Madrid, Spain', 'https://aurex.de/')).owner).not.toBe('aurex-group');
  });

  it('is no obstacle when they meet or one of them is unknown', () => {
    expect(pass(open('Germany', 'Berlin, Germany')).owner).toBe('aurex-group');
    expect(pass(open('Global', 'Berlin, Germany')).owner).toBe('aurex-group');
    expect(pass(open('Germany', 'Remote')).owner).toBe('aurex-group');
    expect(pass(open(null, 'Madrid, Spain', 'https://aurex.io/')).owner).toBe('aurex-group');
  });
});
