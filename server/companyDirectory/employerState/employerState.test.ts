import type { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  openBoardLinkDb,
  addSecondCard,
  type BoardLinkTestDb,
} from '../boardLinks/boardLinkTestDb';
import { BoardLinkBackfill } from '../boardLinks/boardLinkBackfill';
import { atsBoardSourceId } from '../../vacancies/atsBoardAdapters';
import { boardSourceIdSql, EMPLOYER_STATES, employerStateSql } from './employerStateSql';
import { readEmployerState } from './employerState';

const stateOf = (t: BoardLinkTestDb, key: string): string | undefined =>
  readEmployerState(t.db, key)?.state;

function link(db: DatabaseSync): void {
  const backfill = new BoardLinkBackfill(db, { mode: 'on' });
  while (!backfill.step().done);
}

function other(t: BoardLinkTestDb, key: string, type: string, provider: string | null): void {
  t.db
    .prepare(
      `INSERT INTO company_placement (placement_id, company_key, type, provider, url, priority, discovered_by, updated_at)
       VALUES (?, ?, ?, ?, 'https://x.test', 4, 'freehire', 1)`,
    )
    .run(`${type}:${key}`, key, type, provider);
}

function own(t: BoardLinkTestDb, key: string, over: Record<string, string | number | null>): void {
  t.company(key, key);
  t.source(`ats-lever-${key}`, over);
  t.placement(key, 'lever', key, `ats-lever-${key}`);
}

describe('employer state', () => {
  it('tells how the own source reads', () => {
    const t = openBoardLinkDb();
    own(t, 'full', {});
    own(t, 'empty', { items_active_total: 0 });
    own(t, 'new', { last_sync_at: null, last_status: null, items_active_total: 0 });
    own(t, 'broken', { last_status: 'error' });
    expect(['full', 'empty', 'new', 'broken'].map((key) => stateOf(t, key))).toEqual([
      'reading_open',
      'reading_empty',
      'connected_unread',
      'connected_error',
    ]);
  });

  it('counts a source without a state row as connected and not read yet', () => {
    const t = openBoardLinkDb();
    t.company('fresh', 'Fresh');
    t.placement('fresh', 'lever', 'fresh', 'ats-lever-fresh');
    expect(stateOf(t, 'fresh')).toBe('connected_unread');
  });

  it('takes the best of several sources', () => {
    const t = openBoardLinkDb();
    own(t, 'two', { last_status: 'error' });
    t.source('ats-gupy-two');
    t.placement('two', 'gupy', 'two', 'ats-gupy-two');
    expect(stateOf(t, 'two')).toBe('reading_open');
  });

  it('reads the board through the link and changes nothing for a shared board', () => {
    const t = openBoardLinkDb();
    addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex');
    addSecondCard(t, 'pjs-algiers', "PJ's Algiers", 'careerplug', 'pjs-careers');
    t.company('pjs-berlin', "PJ's Berlin");
    t.card('pjs-berlin', 'careerplug', 'pjs-careers');
    expect(stateOf(t, 'aurex')).toBe('owner_unconfirmed');
    link(t.db);
    expect(stateOf(t, 'aurex')).toBe('reading_open');
    expect(stateOf(t, 'pjs-algiers')).toBe('board_shared');
    expect(stateOf(t, 'pjs-berlin')).toBe('board_shared');
  });

  it('separates a board without a source, hh.ru, a site, job sites and nothing', () => {
    const t = openBoardLinkDb();
    for (const key of ['board', 'hh', 'li', 'none']) t.company(key, key);
    t.placement('board', 'paycom', 'board');
    other(t, 'hh', 'aggregator', 'hh');
    other(t, 'li', 'linkedin', 'linkedin');
    t.company('site', 'Site', { website_url: 'https://site.test/' });
    t.company('gone', 'Gone', { status: 'hidden', website_url: 'https://gone.test/' });
    t.company('carded', 'Carded');
    t.card('carded', 'icims', 'carded');
    t.db.exec(
      "INSERT INTO freehire_source_cards (slug, company_key, links) VALUES ('none','none',0)",
    );
    t.company('listed', 'Listed');
    t.db.exec(
      "INSERT INTO freehire_source_cards (slug, company_key, links) VALUES ('listed','listed',2)",
    );
    expect(stateOf(t, 'listed')).toBe('platforms_only');
    expect(
      ['board', 'hh', 'site', 'li', 'none', 'gone', 'carded'].map((key) => stateOf(t, key)),
    ).toEqual([
      'board_not_started',
      'via_hh',
      'site_only',
      'platforms_only',
      'no_address',
      'hidden',
      'board_not_started',
    ]);
  });

  it('gives every directory row exactly one known state with a reason and a next step', () => {
    const t = openBoardLinkDb();
    own(t, 'full', {});
    addSecondCard(t, 'aurex', 'Aurex', 'hrmdirect', 'aurex', 'Someone Else');
    for (const key of ['a', 'b', 'c']) t.company(key, key);
    const rows = t.db
      .prepare(`SELECT state, COUNT(*) AS n FROM (${employerStateSql({ cards: true })}) GROUP BY 1`)
      .all({ from: '', to: '\u{10ffff}' }) as unknown as { state: string; n: number }[];
    const total = t.db.prepare('SELECT COUNT(*) AS n FROM company_directory').get()?.n;
    expect(rows.reduce((sum, row) => sum + row.n, 0)).toBe(total);
    for (const { state } of rows)
      expect(EMPLOYER_STATES[state as keyof typeof EMPLOYER_STATES]).toMatchObject({
        title: expect.stringMatching(/\S/u),
        reason: expect.stringMatching(/\S/u),
        next: expect.stringMatching(/\S/u),
      });
  });

  it('names the source of a board the way the reader does', () => {
    const { db } = openBoardLinkDb();
    const id = db.prepare(`SELECT ${boardSourceIdSql('?1', '?2')} AS id`);
    for (const [provider, slug] of [
      ['ukgready', 'saashr.com/6199997'],
      ['gusto', '100-degrees-ec8f0e9c-d6b4-4a32-8544-9c213ca6bc90'],
      ['dayforce', '4refuel/candidateportal'],
      ['dayforce', '4refuel/candidateportal/en-US'],
      ['lever', 'aurex'],
    ] as const)
      expect(id.get(provider, slug)?.id).toBe(atsBoardSourceId(provider, slug));
  });

  it('works before the FreeHire tables exist and says nothing about an unknown key', () => {
    const t = openBoardLinkDb(false);
    t.company('a', 'A');
    expect(stateOf(t, 'a')).toBe('no_address');
    expect(readEmployerState(t.db, 'nobody')).toBeUndefined();
  });
});
