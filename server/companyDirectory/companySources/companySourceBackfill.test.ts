import type { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  CompanySourceBackfill,
  companySourceMode,
  CompanySourceTicker,
  type CompanySourceReport,
} from './companySourceBackfill';
import { openCompanySourceDb, type CompanySourceTestDb } from './companySourceTestDb';

function run(db: DatabaseSync, mode: 'on' | 'count' = 'on'): CompanySourceReport {
  const backfill = new CompanySourceBackfill(db, { mode, chunk: 2 });
  for (let step = 0; step < 500; step += 1) {
    const report = backfill.step();
    if (report.done) return report;
  }
  throw new Error('the pass never ended');
}

const job = (source: string, resolvedUrl: string): { source: string; resolvedUrl: string } => ({
  source,
  resolvedUrl,
});

describe('sources of a company from its collected card', () => {
  it('keeps every job site and every board with its count and a link', () => {
    const t = openCompanySourceDb();
    t.company('acme');
    t.card(
      'acme',
      [
        job('linkedin', 'https://www.linkedin.com/jobs/view/1'),
        job('linkedin', 'https://www.linkedin.com/jobs/view/2'),
        job('shine', 'https://www.shine.com/jobs/3'),
        job('greenhouse', 'https://boards.greenhouse.io/acme/jobs/4'),
      ],
      [['greenhouse', 'acme']],
    );
    expect(run(t.db)).toMatchObject({ companies: 1, platforms: 2, boards: 1, written: 3 });
    expect(t.rows()).toEqual([
      {
        company: 'acme',
        source: 'ats-greenhouse-acme',
        kind: 'board',
        jobs: 1,
        example: 'https://boards.greenhouse.io/acme/jobs/4',
      },
      {
        company: 'acme',
        source: 'linkedin',
        kind: 'platform',
        jobs: 2,
        example: 'https://www.linkedin.com/jobs/view/1',
      },
      {
        company: 'acme',
        source: 'shine',
        kind: 'platform',
        jobs: 1,
        example: 'https://www.shine.com/jobs/3',
      },
    ]);
  });

  it('does not guess the count of two boards behind one label and gives each its own link', () => {
    const t = openCompanySourceDb();
    t.company('acme');
    t.card(
      'acme',
      [job('lever', 'https://jobs.lever.co/Acme-EU/1'), job('lever', 'https://jobs.lever.co/x/2')],
      [
        ['lever', 'acme-eu'],
        ['lever', 'acme-us'],
      ],
    );
    run(t.db);
    expect(t.rows()).toMatchObject([
      { source: 'ats-lever-acme-eu', jobs: null, example: 'https://jobs.lever.co/Acme-EU/1' },
      { source: 'ats-lever-acme-us', jobs: null, example: null },
    ]);
  });

  it('never shows a FreeHire link and cuts tracking from a long one', () => {
    const t = openCompanySourceDb();
    t.company('acme');
    t.card('acme', [
      { source: 'adzuna', url: 'https://freehire.me/api/v1/go/x' },
      { source: 'jooble', url: `https://jooble.org/job/1?track=${'x'.repeat(400)}` },
      { source: 'odd', url: 'javascript:alert(1)' },
    ]);
    run(t.db);
    expect(t.rows()).toMatchObject([
      { source: 'adzuna', example: null },
      { source: 'jooble', example: 'https://jooble.org/job/1' },
      { source: 'odd', example: null },
    ]);
  });

  it('writes nothing on a second pass and follows a card collected again', () => {
    const t = openCompanySourceDb();
    for (const key of ['a', 'b', 'c', 'd', 'e']) {
      t.company(key);
      t.card(key, [
        job('shine', `https://shine.com/${key}`),
        job('xing', `https://xing.com/${key}`),
      ]);
    }
    expect(run(t.db)).toMatchObject({ written: 10, removed: 0 });
    const first = t.rows();
    expect(run(t.db)).toMatchObject({ platforms: 10, written: 0, removed: 0 });
    expect(t.rows()).toEqual(first);
    t.card('c', [job('shine', 'https://shine.com/c'), job('shine', 'https://shine.com/c2')]);
    expect(run(t.db)).toMatchObject({ written: 1, removed: 1 });
    expect(t.rows().filter(({ company }) => company === 'c')).toMatchObject([
      { source: 'shine', jobs: 2, example: 'https://shine.com/c' },
    ]);
  });

  it('drops a confirmed link the card names no more and leaves the one a placement brought', () => {
    const t = openCompanySourceDb();
    t.company('acme');
    t.card('acme', [job('lever', 'https://jobs.lever.co/acme/1')], [['lever', 'acme']]);
    t.db.exec(`INSERT INTO company_source VALUES
      ('acme', 'ats-lever-acme', 'same_company', 1, NULL, 'card+name'),
      ('acme', 'ats-gupy-acme', 'same_company', NULL, NULL, 'placement+name')`);
    expect(run(t.db)).toMatchObject({ written: 0, removed: 0 });
    t.card('acme', [job('shine', 'https://shine.com/1')]);
    expect(run(t.db, 'count')).toMatchObject({ removable: 1, removed: 0 });
    expect(run(t.db)).toMatchObject({ written: 1, removed: 1 });
    expect(t.rows().map(({ source, kind }) => `${source} ${kind}`)).toEqual([
      'ats-gupy-acme same_company',
      'shine platform',
    ]);
  });

  /** `total` companies, each with one card and one source, already written. */
  function written(total: number): CompanySourceTestDb {
    const t = openCompanySourceDb();
    for (let n = 100; n < 100 + total; n += 1) {
      t.company(`c${n}`);
      t.card(`c${n}`, [job('shine', `https://shine.com/${n}`)]);
    }
    run(t.db);
    return t;
  }

  it('drops the sources of a company that lost its card and keeps what a placement brought', () => {
    const t = written(100);
    t.db.exec(`INSERT INTO company_source VALUES
      ('c111', 'ats-gupy-b', 'same_company', NULL, NULL, 'placement+name');
      UPDATE freehire_source_cards SET company_key = NULL WHERE slug = 'c111';
      UPDATE freehire_company_source_candidates SET evidence = '{"name":"Other"}' WHERE slug = 'c111'`);
    const lost = { checkedRows: 101, lostRows: 1, lostCompanies: 1, removalRefused: false };
    expect(run(t.db, 'count')).toMatchObject({
      ...lost,
      lostShare: 1 / 101,
      removable: 1,
      removed: 0,
    });
    expect(t.rows()).toHaveLength(101);
    expect(run(t.db)).toMatchObject({ ...lost, written: 0, removed: 1 });
    expect(t.rows()).toHaveLength(100);
    expect(t.rows().filter(({ company }) => company === 'c111')).toMatchObject([
      { source: 'ats-gupy-b' },
    ]);
    expect(run(t.db)).toMatchObject({ lostRows: 0, removable: 0, removed: 0 });
  });

  it.each([
    ['half of the cards', "DELETE FROM freehire_source_cards WHERE slug < 'c150'", 50],
    ['the sources of half', "DELETE FROM freehire_source_observations WHERE slug < 'c150'", 50],
    ['every card', 'DELETE FROM freehire_source_cards', 100],
    ['just over 1 %', "DELETE FROM freehire_source_cards WHERE slug < 'c102'", 2],
  ])('removes nothing and says so when %s is gone', (_, loss, lostRows) => {
    const t = written(100);
    t.db.exec("UPDATE company_source SET kind = 'same_company' WHERE company_key = 'c100'");
    const before = t.rows();
    t.db.exec(loss);
    const refused = { lostRows, lostShare: lostRows / 100, removed: 0, removalRefused: true };
    expect(run(t.db, 'count')).toMatchObject(refused);
    expect(run(t.db)).toMatchObject(refused);
    expect(t.rows()).toEqual(before);
  });

  it('stops at the limit when the cards start to vanish after the count', () => {
    const t = written(200);
    t.db.exec("DELETE FROM freehire_source_cards WHERE slug = 'c100'");
    const backfill = new CompanySourceBackfill(t.db, { mode: 'on', chunk: 2 });
    let report = backfill.step();
    while (report.checkedRows < 200) report = backfill.step();
    t.db.exec("DELETE FROM freehire_source_cards WHERE slug < 'c150'");
    while (!report.done) report = backfill.step();
    expect(report).toMatchObject({
      lostRows: 4,
      lostShare: 0.02,
      removed: 2,
      removalRefused: true,
    });
    expect(t.rows()).toHaveLength(198);
  });

  it('adds what the card says to a row that came with a placement', () => {
    const t = openCompanySourceDb();
    t.company('acme');
    t.card('acme', [job('lever', 'https://jobs.lever.co/acme/1')], [['lever', 'acme']]);
    t.db.exec(
      "INSERT INTO company_source VALUES ('acme','ats-lever-acme','same_company',NULL,NULL,'placement+name')",
    );
    expect(run(t.db)).toMatchObject({ written: 1 });
    expect(t.rows()).toMatchObject([
      { kind: 'same_company', jobs: 1, example: 'https://jobs.lever.co/acme/1' },
    ]);
    expect(run(t.db)).toMatchObject({ written: 0 });
  });

  it('adds up the vacancies of two cards of one company', () => {
    const t = openCompanySourceDb();
    t.company('acme');
    t.card('acme', [job('shine', 'https://shine.com/1')]);
    t.card('acme-2', [job('shine', 'https://shine.com/2'), job('shine', 'https://shine.com/3')]);
    t.db.exec("UPDATE freehire_source_cards SET company_key = 'acme' WHERE slug = 'acme-2'");
    run(t.db);
    expect(t.rows()).toMatchObject([{ source: 'shine', jobs: 3 }]);
    expect(run(t.db)).toMatchObject({ written: 0 });
  });

  it('counts a company once when an ownerless card carries its key as well', () => {
    const t = openCompanySourceDb();
    t.company('acme');
    t.card('acme-1', [job('shine', 'https://shine.com/1'), job('xing', 'https://xing.com/1')]);
    t.db.exec("UPDATE freehire_source_cards SET company_key = 'acme' WHERE slug = 'acme-1'");
    t.ownerless('acme', 'Other', [job('indeed', 'https://indeed.com/2')]);
    run(t.db);
    t.db.exec(
      "DELETE FROM freehire_source_observations WHERE slug = 'acme-1' AND provider = 'xing'",
    );
    expect(run(t.db, 'count')).toMatchObject({ companies: 1, platforms: 1, removable: 1 });
  });

  it('takes an ownerless card only for the company of the same key and name', () => {
    const t = openCompanySourceDb();
    t.company('0nlu', { company_name: '0NLU GmbH' });
    t.company('1001', { company_name: 'Group 1001' });
    t.company('acme');
    t.card('acme', [job('shine', 'https://shine.com/1')]);
    t.ownerless('0nlu', '0NLU', [job('xing', 'https://xing.com/1')]);
    t.ownerless('1001', '1001', [job('xing', 'https://xing.com/2')]);
    t.company('m-s', { company_name: '株式会社M’ｓ' });
    t.ownerless('m-s', 'M&S', [job('indeed', 'https://indeed.com/4')]);
    t.ownerless('nobody', 'Nobody', [job('xing', 'https://xing.com/3')]);
    expect(run(t.db)).toMatchObject({ companies: 2, written: 2 });
    expect(t.rows().map(({ company, source }) => `${company} ${source}`)).toEqual([
      '0nlu xing',
      'acme shine',
    ]);
    expect(run(t.db)).toMatchObject({ written: 0, removed: 0 });
  });

  it('skips a card without a company and survives a broken card', () => {
    const t = openCompanySourceDb();
    t.card('ghost', [job('shine', 'https://shine.com/1')]);
    t.company('broken');
    t.card('broken', [job('shine', 'https://shine.com/2')]);
    t.db.exec("UPDATE freehire_company_source_candidates SET evidence = '{' WHERE slug = 'broken'");
    expect(run(t.db)).toMatchObject({ companies: 1, written: 1 });
    expect(t.rows()).toMatchObject([
      { company: 'broken', source: 'shine', jobs: 1, example: null },
    ]);
  });

  it('counts without writing and says when the cards are missing', () => {
    const t = openCompanySourceDb();
    t.company('acme');
    t.card('acme', [job('shine', 'https://shine.com/1')]);
    expect(run(t.db, 'count')).toMatchObject({ platforms: 1, written: 0 });
    expect(t.rows()).toEqual([]);
    expect(run(openCompanySourceDb(false).db)).toMatchObject({ done: true, ready: false });
  });

  it('is off unless the flag says exactly on or count', () => {
    expect([undefined, '', '1', 'ON', 'off', 'count', 'on'].map(companySourceMode)).toEqual([
      'off',
      'off',
      'off',
      'off',
      'off',
      'count',
      'on',
    ]);
  });

  it('runs the passes in order and rests a day after the last one', () => {
    let now = 0;
    const calls: string[] = [];
    const pass = (name: string): { step(): { done: boolean } } => ({
      step: () => (calls.push(name), { done: true }),
    });
    const ticker = new CompanySourceTicker([pass('sources'), pass('links')], () => now);
    for (const hour of [0, 1, 2, 24, 25]) {
      now = hour * 3_600_000;
      ticker.tick();
    }
    expect(calls).toEqual(['sources', 'links', 'sources']);
  });
});
