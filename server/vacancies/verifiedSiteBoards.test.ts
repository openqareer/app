import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { atsBoardSourceId, type AtsProvider } from './atsBoardAdapters';
import { VERIFIED_COMPANY_SOURCES_ENV, planCompanyChannels } from './companyDirectorySources';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import {
  NEW_BOARDS_PER_DAY_ENV,
  PLACEMENT_READ_FINGERPRINT,
  readRolloutPlacementBoards,
} from './placementBoardRollout';
import verdicts from './verifiedSiteBoards.json';
import {
  SITE_BOARD_FINGERPRINT,
  SITE_BOARD_ROLLOUT_START_MS,
  SITE_BOARDS_PER_DAY,
  admittedSiteBoards,
} from './verifiedSiteBoards';

const DAY = 86_400_000;
const [PLACEMENT, COMPANY, PROVIDER, SLUG] = verdicts.confirmed[0] as [string, string, string, string];
const BOARD = `${PROVIDER}:${SLUG}`;
const AFTER_START = SITE_BOARD_ROLLOUT_START_MS + 1;

interface Placement {
  companyKey?: string;
  type?: string;
  sourceId?: string | null;
  discoveredBy?: string;
  status?: string;
  slug?: string;
}

function database(placement: Placement = {}): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE company_directory (
      company_key TEXT PRIMARY KEY, company_name TEXT, status TEXT, evidence TEXT, careers_url TEXT
    );
    CREATE TABLE company_placement (
      placement_id TEXT PRIMARY KEY, company_key TEXT, type TEXT, provider TEXT, slug TEXT,
      source_id TEXT, evidence TEXT, url TEXT, discovered_by TEXT, updated_at INTEGER
    );`);
  const companyKey = placement.companyKey ?? COMPANY;
  db.prepare('INSERT INTO company_directory VALUES (?, ?, ?, ?, NULL)').run(
    companyKey,
    'Acme Robotics',
    placement.status ?? 'dormant',
    '{}',
  );
  db.prepare('INSERT INTO company_placement VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?, 0)').run(
    PLACEMENT,
    companyKey,
    placement.type ?? 'ats_candidate',
    PROVIDER,
    placement.slug ?? SLUG,
    placement.sourceId ?? null,
    placement.discoveredBy ?? 'external_repo_candidate',
  );
  return db;
}

const boards = (db: DatabaseSync, nowMs = AFTER_START, env: NodeJS.ProcessEnv = {}) =>
  readRolloutPlacementBoards(db, nowMs, env).map((row) => `${row.atsProvider}:${row.atsSlug}`);

describe('B910 verified site and candidate boards', () => {
  it.each([{}, { [VERIFIED_COMPANY_SOURCES_ENV]: '1' }])(
    'admits a verified candidate of a dormant company and plans it as a source %j',
    (env: NodeJS.ProcessEnv) => {
      const db = database();
      expect(boards(db)).toEqual([BOARD]);
      const plan = planCompanyChannels(DEFAULT_VACANCY_SOURCES, readRolloutPlacementBoards(db, AFTER_START, {}), env);
      expect(plan.sources.filter((s) => s.enabled).map((s) => s.id)).toContain(atsBoardSourceId(PROVIDER as AtsProvider, SLUG));
    },
  );

  it('admits nothing before 24.12', () => {
    expect(boards(database(), SITE_BOARD_ROLLOUT_START_MS - 1)).toEqual([]);
  });

  it('admits at most 1 000 boards a day', () => {
    expect(admittedSiteBoards(SITE_BOARD_ROLLOUT_START_MS - 1)).toHaveLength(0);
    expect(admittedSiteBoards(AFTER_START)).toHaveLength(Math.min(SITE_BOARDS_PER_DAY, verdicts.confirmed.length));
    expect(admittedSiteBoards(AFTER_START + DAY)).toHaveLength(Math.min(2 * SITE_BOARDS_PER_DAY, verdicts.confirmed.length));
    expect(SITE_BOARDS_PER_DAY).toBe(1_000);
  });

  it('leaves a board that now belongs to another company', () => {
    expect(boards(database({ companyKey: 'somebody-else' }))).toEqual([]);
  });

  it('leaves a board that is already tied to another source', () => {
    expect(boards(database({ sourceId: 'ats-greenhouse-other' }))).toEqual([]);
  });

  it('keeps the board after linkage writes its own source id', () => {
    expect(boards(database({ sourceId: atsBoardSourceId(PROVIDER as AtsProvider, SLUG) }))).toEqual([BOARD]);
  });

  it('lists a board once when the older rule admits it too', () => {
    const db = database({ type: 'ats', discoveredBy: 'freehire', status: 'active' });
    expect(boards(db)).toEqual([BOARD]);
  });

  it('is switched off together with the other new boards', () => {
    expect(boards(database(), AFTER_START, { [NEW_BOARDS_PER_DAY_ENV]: '0' })).toEqual([]);
  });

  it('does not read a board that changed after the check', () => {
    expect(boards(database({ slug: 'evil.example/x' }))).toEqual([]);
  });

  it('leaves a board an administrator switched off before it had a source', () => {
    const db = database();
    db.exec('CREATE TABLE company_link_admin (placement_id TEXT PRIMARY KEY, polled INTEGER NOT NULL)');
    db.prepare('INSERT INTO company_link_admin VALUES (?, 0)').run(PLACEMENT);
    expect(boards(db)).toEqual([]);
  });

  it('slows down with the other new boards', () => {
    const env = { [NEW_BOARDS_PER_DAY_ENV]: '1' };
    expect(admittedSiteBoards(AFTER_START, 1)).toHaveLength(1);
    expect(boards(database(), AFTER_START, env)).toEqual([BOARD]);
    expect(admittedSiteBoards(AFTER_START, 5_000)).toHaveLength(SITE_BOARDS_PER_DAY);
  });

  it('drops old registry snapshots when the list changes', () => {
    expect(PLACEMENT_READ_FINGERPRINT).toContain(JSON.stringify(SITE_BOARD_FINGERPRINT).slice(1, -1));
  });

  it.each([
    'breezy:agileone', // the vacancies are a staffing agency's, not the Gates Foundation's
    'ashby:jellyfish', // a namesake: jellyfish.co, the directory company is jellyfish.com
    'pinpoint:fiveguys', // a trial board with the platform's sample postings
    'smartrecruiters:SR-Tests', // a test account
    'smartrecruiters:hopeservices', // offers money for writing reviews
  ])('does not connect %s', (board) => {
    expect(verdicts.confirmed.map(([, , provider, slug]) => `${provider}:${slug}`)).not.toContain(board);
  });

  it('records each board once, either confirmed or refused with a reason', () => {
    const confirmed = verdicts.confirmed.map(([placement]) => placement);
    const refused = verdicts.refused.map(([placement]) => placement);
    expect(new Set([...confirmed, ...refused]).size).toBe(confirmed.length + refused.length);
    expect(verdicts.refused.every(([, , reason]) => Boolean(reason))).toBe(true);
  });
});
