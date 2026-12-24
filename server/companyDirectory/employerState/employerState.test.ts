import { describe, expect, it } from 'vitest';
import { atsBoardSourceId } from '../../vacancies/atsBoardAdapters';
import { CompanySourceBackfill } from '../companySources/companySourceBackfill';
import {
  addOwnSource,
  openCompanySourceDb,
  type CompanySourceTestDb,
} from '../companySources/companySourceTestDb';
import {
  BOARD_PLATFORMS,
  CLOSED_PLATFORMS,
  PLATFORM_READERS,
} from '../companySources/platformReaders';
import { readEmployerState } from './employerState';
import { EMPLOYER_STATES } from './employerStates';
import { boardSourceIdSql, EMPLOYER_STATE_SQL } from './employerStateSql';

const stateOf = (t: CompanySourceTestDb, key: string): string | undefined =>
  readEmployerState(t.db, key)?.state;

function mark(t: CompanySourceTestDb): void {
  const backfill = new CompanySourceBackfill(t.db, { mode: 'on' });
  while (!backfill.step().done);
}

function listed(t: CompanySourceTestDb, key: string, ...labels: string[]): void {
  t.company(key);
  t.card(
    key,
    labels.map((source) => ({ source, url: `https://${source}.test/${key}` })),
  );
}

function place(t: CompanySourceTestDb, key: string, type: string, provider: string | null): void {
  t.db
    .prepare(
      `INSERT INTO company_placement (placement_id, company_key, type, provider, url, priority, discovered_by, updated_at)
       VALUES (?, ?, ?, ?, 'https://x.test', 4, 'freehire', 1)`,
    )
    .run(`${type}:${key}`, key, type, provider);
}

const OLD = new Date(Date.now() - 5 * 86_400_000).toISOString();

describe('employer state', () => {
  it('tells how the own source reads and takes the best of several', () => {
    const t = openCompanySourceDb();
    addOwnSource(t, 'full');
    addOwnSource(t, 'empty', { items_active_total: 0 });
    addOwnSource(t, 'new', { last_sync_at: null, last_status: null, items_active_total: 0 });
    addOwnSource(t, 'broken', { last_status: 'error' });
    addOwnSource(t, 'two', { last_status: 'error' });
    t.source('ats-gupy-two');
    t.placement('two', 'gupy', 'two', 'ats-gupy-two');
    t.company('fresh');
    t.placement('fresh', 'lever', 'fresh', 'ats-lever-fresh');
    expect(
      ['full', 'empty', 'new', 'broken', 'two', 'fresh'].map((key) => stateOf(t, key)),
    ).toEqual([
      'reading_open',
      'reading_empty',
      'connected_unread',
      'connected_error',
      'reading_open',
      'connected_unread',
    ]);
  });

  it('reads only what is switched on and was read within a week', () => {
    const t = openCompanySourceDb();
    const daysAgo = (days: number): string =>
      new Date(Date.now() - days * 86_400_000).toISOString();
    addOwnSource(t, 'slow', { last_sync_at: daysAgo(6) });
    addOwnSource(t, 'stale', { last_sync_at: daysAgo(8) });
    addOwnSource(t, 'stale-empty', { last_sync_at: daysAgo(8), items_active_total: 0 });
    addOwnSource(t, 'stale-error', { last_sync_at: daysAgo(8), last_status: 'error' });
    addOwnSource(t, 'off');
    addOwnSource(t, 'link-off');
    t.db.exec(`INSERT INTO vacancy_source_switch (source_id, polled, actor, updated_at)
        SELECT source_id, 0, 'admin', 1 FROM company_placement WHERE company_key = 'off';
      INSERT INTO company_link_admin (placement_id, company_key, polled, actor, created_at, updated_at)
        SELECT placement_id, company_key, 0, 'admin', 1, 1 FROM company_placement WHERE company_key = 'link-off'`);
    expect(
      ['slow', 'stale', 'stale-empty', 'stale-error', 'off', 'link-off'].map((key) =>
        stateOf(t, key),
      ),
    ).toEqual([
      'reading_open',
      'connected_stale',
      'connected_stale',
      'connected_error',
      'connected_off',
      'connected_off',
    ]);
  });

  it('derives the state from the job sites of the card', () => {
    const t = openCompanySourceDb();
    t.source('src-fh-mycareersfuture');
    t.source('src-trudvsem');
    t.source('src-indeed', { last_sync_at: OLD });
    t.source('src-linkedin-guest', { last_status: 'error' });
    t.source('src-tg-itjobs');
    listed(t, 'whole', 'shine', 'mycareersfuture');
    listed(t, 'part', 'trudvsem', 'shine');
    listed(t, 'tg', 'telegram');
    listed(t, 'stale', 'indeed');
    listed(t, 'failed', 'linkedin', 'jobleads');
    listed(t, 'waiting', 'shine', 'jobleads');
    listed(t, 'shut', 'jobleads');
    listed(t, 'no-board', 'paylocity');
    mark(t);
    const keys = ['whole', 'part', 'tg', 'stale', 'failed', 'waiting', 'shut', 'no-board'];
    expect(keys.map((key) => stateOf(t, key))).toEqual([
      'reading_platform',
      'platform_partial',
      'platform_partial',
      'platform_stopped',
      'platform_stopped',
      'no_connector',
      'platform_closed',
      'board_unknown',
    ]);
  });

  it('lists every source of the company with its own state', () => {
    const t = openCompanySourceDb();
    addOwnSource(t, 'acme');
    t.card(
      'acme',
      [
        { source: 'lever', url: 'https://jobs.lever.co/acme/1' },
        { source: 'shine', url: 'https://shine.test/1' },
        { source: 'shine', url: 'https://shine.test/2' },
        { source: 'jobleads', url: 'https://jobleads.test/1' },
      ],
      [
        ['lever', 'acme'],
        ['gupy', 'acme'],
      ],
    );
    mark(t);
    expect(readEmployerState(t.db, 'acme')).toMatchObject({
      state: 'reading_open',
      sources: [
        { source: 'ats-lever-acme', kind: 'own', state: 'reading' },
        { source: 'shine', jobs: 2, example: 'https://shine.test/1', state: 'no_connector' },
        { source: 'jobleads', jobs: 1, state: 'closed' },
        { source: 'ats-gupy-acme', kind: 'board', jobs: null, state: 'not_started' },
      ],
    });
  });

  it('does not take a board read under another card for a connection', () => {
    const t = openCompanySourceDb();
    addOwnSource(t, 'holder');
    t.company('acme');
    t.card('acme', [{ source: 'lever' }], [['lever', 'holder']]);
    mark(t);
    expect(stateOf(t, 'acme')).toBe('owner_unconfirmed');
    t.db.exec("UPDATE company_source SET kind = 'same_company' WHERE company_key = 'acme'");
    expect(stateOf(t, 'acme')).toBe('reading_open');
  });

  it('tells a board of a network from a board of another owner', () => {
    const t = openCompanySourceDb();
    addOwnSource(t, 'network');
    t.company('north');
    t.card('north', [{ source: 'lever' }], [['lever', 'network']]);
    mark(t);
    t.db.exec("INSERT INTO company_board_shared VALUES ('ats-lever-network', 2, 1)");
    // Shared alone may be a staffing agency; only the confirmed kind makes it a network.
    expect(stateOf(t, 'north')).toBe('owner_unconfirmed');
    t.db.exec("UPDATE company_source SET kind = 'network' WHERE company_key = 'north'");
    expect(stateOf(t, 'north')).toBe('board_shared');
    expect(stateOf(t, 'network')).toBe('reading_open');
  });

  it('separates hh.ru, LinkedIn, a site, an empty card and a hidden row', () => {
    const t = openCompanySourceDb();
    t.source('src-hh-search');
    for (const key of ['board', 'hh', 'li', 'none']) t.company(key);
    t.placement('board', 'lever', 'board');
    place(t, 'hh', 'aggregator', 'hh');
    place(t, 'li', 'linkedin', null);
    t.company('li-url', { linkedin_url: 'https://www.linkedin.com/company/x' });
    // The importer gave this type to every company it found nothing for.
    t.company('guest', { source_type: 'linkedin_guest' });
    t.company('site', { website_url: 'https://site.test/' });
    t.company('gone', { status: 'hidden', website_url: 'https://gone.test/' });
    t.card('none', []);
    mark(t);
    const keys = ['board', 'hh', 'li', 'li-url', 'site', 'guest', 'none', 'gone'];
    expect(keys.map((key) => stateOf(t, key))).toEqual([
      'board_not_started',
      'platform_partial',
      'platform_stopped',
      'platform_stopped',
      'site_only',
      'no_source',
      'no_source',
      'hidden',
    ]);
    expect(readEmployerState(t.db, 'nobody')).toBeUndefined();
  });

  it('gives every directory row one known state and never sends to look for a site', () => {
    const t = openCompanySourceDb();
    addOwnSource(t, 'full');
    listed(t, 'waiting', 'shine');
    for (const key of ['a', 'b', 'c']) t.company(key);
    mark(t);
    const rows = t.db
      .prepare(`SELECT state, COUNT(*) AS n FROM (${EMPLOYER_STATE_SQL}) GROUP BY 1`)
      .all({ from: '', to: '\u{10ffff}' }) as unknown as { state: string; n: number }[];
    const total = t.db.prepare('SELECT COUNT(*) AS n FROM company_directory').get()?.n;
    expect(rows.reduce((sum, row) => sum + row.n, 0)).toBe(total);
    for (const { state } of rows) expect(Object.keys(EMPLOYER_STATES)).toContain(state);
    for (const { next } of Object.values(EMPLOYER_STATES))
      expect(next).not.toMatch(/(?:найти|искать) (?:сайт|доску)/iu);
  });

  it('names the source of a board the way the reader does', () => {
    const { db } = openCompanySourceDb();
    const id = db.prepare(`SELECT ${boardSourceIdSql('?1', '?2')} AS id`);
    for (const [provider, slug] of [
      ['ukgready', 'saashr.com/6199997'],
      ['gusto', '100-degrees-ec8f0e9c-d6b4-4a32-8544-9c213ca6bc90'],
      ['gusto', 'acme'],
      ['dayforce', '4refuel/candidateportal'],
      ['dayforce', '4refuel/candidateportal/en-US'],
      ['lever', 'aurex'],
    ] as const)
      expect(id.get(provider, slug)?.id).toBe(atsBoardSourceId(provider, slug));
  });

  it('keeps the lists of platforms apart', () => {
    const labels = [...PLATFORM_READERS.map(({ label }) => label), ...CLOSED_PLATFORMS];
    expect(new Set(labels).size).toBe(labels.length);
    expect(BOARD_PLATFORMS.filter((name) => labels.includes(name) || name.includes('-'))).toEqual(
      [],
    );
  });
});
