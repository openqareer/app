import type { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  CompanySourceBackfill,
  companySourceMode,
  CompanySourceTicker,
  type CompanySourceReport,
} from './companySourceBackfill';
import { openCompanySourceDb } from './companySourceTestDb';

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
    expect(run(t.db)).toMatchObject({ written: 1, removed: 1 });
    expect(t.rows().map(({ source, kind }) => `${source} ${kind}`)).toEqual([
      'ats-gupy-acme same_company',
      'shine platform',
    ]);
  });

  it('drops the sources of a company that lost its card, but not when every card is gone', () => {
    const t = openCompanySourceDb();
    for (const key of ['a', 'b', 'c']) {
      t.company(key);
      t.card(key, [job('shine', `https://shine.com/${key}`)]);
    }
    run(t.db);
    t.db.exec(`INSERT INTO company_source VALUES
      ('b', 'ats-gupy-b', 'same_company', NULL, NULL, 'placement+name');
      UPDATE freehire_source_cards SET company_key = NULL WHERE slug = 'b';
      UPDATE freehire_company_source_candidates SET evidence = '{"name":"Other"}' WHERE slug = 'b'`);
    expect(run(t.db)).toMatchObject({ written: 0, removed: 1 });
    expect(t.rows().map(({ company, source }) => `${company} ${source}`)).toEqual([
      'a shine',
      'b ats-gupy-b',
      'c shine',
    ]);
    expect(run(t.db)).toMatchObject({ written: 0, removed: 0 });
    t.db.exec('DELETE FROM freehire_source_cards');
    expect(run(t.db)).toMatchObject({ removed: 0 });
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
