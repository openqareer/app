import { describe, expect, it } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { BoardLinkBackfill, boardLinkMode, type BoardLinkReport } from './boardLinkBackfill';
import { addSecondCard, openBoardLinkDb } from './boardLinkTestDb';

function run(db: DatabaseSync, mode: 'on' | 'count' = 'on', now = 1): BoardLinkReport {
  const backfill = new BoardLinkBackfill(db, { mode, chunk: 2, now: () => now });
  for (let step = 0; step < 500; step += 1) {
    const report = backfill.step();
    if (report.done) return report;
  }
  throw new Error('the pass never ended');
}

describe('BoardLinkBackfill', () => {
  it('links the company to the board read under its second card and moves nothing', () => {
    const t = openBoardLinkDb();
    const source = addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    const before = t.db.prepare('SELECT * FROM company_placement ORDER BY 1').all();
    const cards = t.db.prepare('SELECT * FROM company_directory ORDER BY 1').all();
    expect(run(t.db)).toMatchObject({ ready: true, linked: 1, written: 1 });
    expect(t.links()).toEqual([{ company: 'aurex', source, kind: 'same_company' }]);
    expect(t.db.prepare('SELECT * FROM company_placement ORDER BY 1').all()).toEqual(before);
    expect(t.db.prepare('SELECT * FROM company_directory ORDER BY 1').all()).toEqual(cards);
  });

  it('keeps the same links on a second pass and writes nothing', () => {
    const t = openBoardLinkDb();
    for (const key of ['alpha', 'bravo', 'charlie', 'delta', 'echo'])
      addSecondCard(t, key, `${key} works`, 'jazzhr', `${key}works`);
    run(t.db);
    const first = t.db.prepare('SELECT * FROM company_source ORDER BY 1, 2').all();
    expect(first).toHaveLength(5);
    expect(run(t.db, 'on', 99)).toMatchObject({ linked: 5, written: 0, removed: 0 });
    expect(t.db.prepare('SELECT * FROM company_source ORDER BY 1, 2').all()).toEqual(first);
  });

  it('does not attach a board of another owner', () => {
    const t = openBoardLinkDb();
    addSecondCard(t, 'city-produce', 'City Produce', 'hiringthing', 'get-fresh', 'Get Fresh');
    expect(run(t.db)).toMatchObject({ linked: 0, refused: { name_differs: 1 } });
    expect(t.links()).toEqual([]);
  });

  it('marks a board of several companies as shared', () => {
    const t = openBoardLinkDb();
    const source = addSecondCard(t, 'pjs-algiers', "PJ's Algiers", 'careerplug', 'pjs-careers');
    t.company('pjs-berlin', "PJ's Berlin");
    t.card('pjs-berlin', 'careerplug', 'pjs-careers');
    run(t.db);
    expect(t.links()).toEqual([
      { company: 'pjs-algiers', source, kind: 'network' },
      { company: 'pjs-berlin', source, kind: 'network' },
    ]);
  });

  it('adds a board known only from a placement and takes it away without a trace', () => {
    const t = openBoardLinkDb();
    const source = addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    t.db.exec("UPDATE company_source SET source = 'shine', kind = 'platform'");
    expect(run(t.db)).toMatchObject({ ready: false });
    addSecondCard(t, 'other', 'Other', 'jazzhr', 'other');
    expect(run(t.db)).toMatchObject({ linked: 2, written: 2 });
    expect(t.links()).toContainEqual({ company: 'aurex', source, kind: 'same_company' });
    t.db.prepare('DELETE FROM vacancy_source_state WHERE source_id = ?').run(source);
    expect(run(t.db)).toMatchObject({ removed: 1 });
    expect(
      t.db.prepare("SELECT source FROM company_source WHERE company_key = 'aurex'").all(),
    ).toMatchObject([{ source: 'shine' }]);
  });

  it('counts a shared board under the id the engine reads it by', () => {
    const t = openBoardLinkDb();
    t.source('ats-ukgready-6000123');
    for (const key of ['north', 'south']) {
      t.company(key, key);
      t.card(key, 'ukgready', 'secure.saashr.com/6000123');
    }
    run(t.db);
    expect(
      t.db.prepare('SELECT source_id AS id, companies FROM company_board_shared').all(),
    ).toEqual([{ id: 'ats-ukgready-6000123', companies: 2 }]);
  });

  it('gives one verdict to a board known by its full and by its short address', () => {
    const t = openBoardLinkDb();
    const source = addSecondCard(t, 'boardwalk', 'Boardwalk', 'dayforce', 'bwp/candidateportal');
    t.db.exec(`UPDATE company_placement SET slug = 'bwp/candidateportal/en-us',
      placement_id = placement_id || '/en-us' WHERE company_key = 'boardwalk'`);
    expect(run(t.db)).toMatchObject({ written: 1 });
    expect(t.links()).toEqual([{ company: 'boardwalk', source, kind: 'same_company' }]);
    expect(run(t.db)).toMatchObject({ written: 0, removed: 0 });
  });

  it('leaves a namesake in another country for a check', () => {
    const t = openBoardLinkDb();
    const source = addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    t.vacancy(source, 'Aurex', 'Austin, TX, United States');
    run(t.db);
    expect(t.links()).toHaveLength(1);
    t.db.exec("UPDATE company_directory SET geo = 'Germany' WHERE company_key = 'aurex'");
    expect(run(t.db)).toMatchObject({ linked: 0, removed: 1, refused: { country_differs: 1 } });
    expect(t.links()).toEqual([]);
  });

  it('drops a link that came with a placement once the placement is gone', () => {
    const t = openBoardLinkDb();
    addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    addSecondCard(t, 'other', 'Other', 'jazzhr', 'other');
    t.db.exec("DELETE FROM company_source WHERE company_key = 'aurex'");
    expect(run(t.db)).toMatchObject({ written: 2 });
    t.db.exec("DELETE FROM company_placement WHERE company_key = 'aurex'");
    expect(run(t.db)).toMatchObject({ removed: 1 });
  });

  it.each(['cards', 'placements', 'recheck'])(
    'repeats the page of %s a busy database did not take',
    (phase) => {
      const t = openBoardLinkDb();
      for (const key of ['alpha', 'bravo', 'charlie', 'delta'])
        addSecondCard(t, key, `${key} works`, 'jazzhr', `${key}works`);
      if (phase === 'cards') t.db.exec("DELETE FROM company_placement WHERE provider = 'jazzhr'");
      if (phase === 'recheck') {
        run(t.db);
        t.db.exec('DELETE FROM vacancy_source_state');
      }
      const exec = t.db.exec.bind(t.db);
      const backfill = new BoardLinkBackfill(t.db, { mode: 'on', chunk: 2 });
      let failures = 0;
      t.db.exec = (sql: string): void => {
        if (sql.startsWith('BEGIN') && failures % 2 === 0) {
          failures += 1;
          throw new Error('database is locked');
        }
        if (sql.startsWith('BEGIN')) failures += 1;
        exec(sql);
      };
      let report: BoardLinkReport | undefined;
      for (let step = 0; step < 500 && !report?.done; step += 1) {
        try {
          report = backfill.step();
        } catch (error) {
          expect(String(error)).toContain('locked');
        }
      }
      expect(failures).toBeGreaterThan(2);
      expect(report).toMatchObject(
        phase === 'recheck' ? { done: true, removed: 4 } : { done: true, linked: 4, written: 4 },
      );
      expect(t.links()).toHaveLength(phase === 'recheck' ? 0 : 4);
    },
  );

  it('only counts in the count mode', () => {
    const t = openBoardLinkDb();
    addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    expect(run(t.db, 'count')).toMatchObject({ linked: 1, written: 0 });
    expect(t.links()).toEqual([]);
  });

  it('respects a link the admin rejected, also one rejected after linking', () => {
    const t = openBoardLinkDb();
    addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    run(t.db);
    t.db
      .exec(`INSERT INTO company_link_rejection (company_key, url_key, provider, slug, placement_id, actor, created_at)
      VALUES ('aurex','','hrmdirect','aurex','ats:hrmdirect:aurex','admin',1)`);
    expect(run(t.db)).toMatchObject({ linked: 0, removed: 1, refused: { rejected: 1 } });
    expect(t.links()).toEqual([]);
    expect(t.db.prepare('SELECT kind, jobs, evidence FROM company_source').all()).toMatchObject([
      { kind: 'board', jobs: 1, evidence: 'card' },
    ]);
    expect(run(t.db)).toMatchObject({ written: 0, removed: 0 });
  });

  it('sees a rejection written under the full address of the board', () => {
    const t = openBoardLinkDb();
    t.db.exec(
      `INSERT INTO company_source VALUES ('acme','ats-dayforce-acme/careers','same_company',1,NULL,'card+name')`,
    );
    t.company('acme', 'Acme');
    t.source('ats-dayforce-acme/careers');
    t.card('acme', 'dayforce', 'acme/careers/en-US');
    t.db
      .exec(`INSERT INTO company_link_rejection (company_key, url_key, provider, slug, placement_id, actor, created_at)
      VALUES ('acme','','dayforce','acme/careers/en-us','','admin',1)`);
    expect(run(t.db)).toMatchObject({ removed: 1 });
  });

  it('drops the link of a board that left the poll', () => {
    const t = openBoardLinkDb();
    const source = addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    run(t.db);
    t.db.prepare('DELETE FROM vacancy_source_state WHERE source_id = ?').run(source);
    expect(run(t.db)).toMatchObject({ removed: 1 });
  });

  it('respects a link and a source the admin switched off', () => {
    const t = openBoardLinkDb();
    addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    addSecondCard(t, 'inhire', 'Elevor', 'inhire', 'elevor');
    t.db
      .exec(`INSERT INTO company_link_admin (placement_id, company_key, polled, actor, created_at, updated_at)
      VALUES ('ats:hrmdirect:aurex','aurex',0,'admin',1,1);
      INSERT INTO vacancy_source_switch (source_id, polled, actor, updated_at) VALUES ('ats-inhire-elevor',0,'admin',1)`);
    expect(run(t.db)).toMatchObject({ linked: 0, refused: { switched_off: 2 } });
  });

  it('drops the link of a company that was hidden later', () => {
    const t = openBoardLinkDb();
    addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    run(t.db);
    t.db.exec("UPDATE company_directory SET status = 'hidden' WHERE company_key = 'aurex'");
    expect(run(t.db)).toMatchObject({ removed: 1 });
    expect(t.links()).toEqual([]);
  });

  it('leaves alone a company with its own source and a board nobody reads', () => {
    const t = openBoardLinkDb();
    addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    t.source('ats-lever-aurex');
    t.placement('aurex', 'lever', 'aurex', 'ats-lever-aurex');
    t.company('solo', 'Solo');
    t.placement('solo', 'gupy', 'solo');
    expect(run(t.db)).toMatchObject({ linked: 0, checked: 0 });
  });

  it('does nothing before the sources of the cards are written: a shared board could not be told', () => {
    const t = openBoardLinkDb();
    t.company('aurex', 'Aurex');
    expect(run(t.db)).toMatchObject({ ready: false, linked: 0 });
  });
});

describe('boardLinkMode', () => {
  it('is off unless the value is exact', () => {
    expect([undefined, '', '1', 'ON', 'count', 'on'].map((v) => boardLinkMode(v))).toEqual([
      'off',
      'off',
      'off',
      'off',
      'count',
      'on',
    ]);
  });
});
