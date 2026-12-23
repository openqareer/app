import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { boardFromJobUrl } from '../companyDirectory/freehire/freehireImport';
import { atsBoardSource } from './atsBoardSources';
import { planCompanyChannels, type DirectoryCompany } from './companyDirectorySources';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import { pacedPlatformOf } from './pacedPlatforms';
import { companyLanePerHost } from './syncWave';
import {
  UKG_PRO_BOARDS_PER_DAY,
  UKG_PRO_ROLLOUT_START_MS,
  isUkgProHost,
  isUkgProRecBoardAdmitted,
} from './ukgProBoards';
import { readVerifiedRequestedAts } from './verifiedRequestedAts';
import verdicts from './ukgProBoards.json';

// The test tenant does not exist: the private-network check must not ask real DNS.
vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const HOST = 'acme.rec.pro.ukg.net';
const BOARD = `${HOST}/acm1000/11111111-2222-3333-4444-555555555555`;
const AFTER_RAMP = UKG_PRO_ROLLOUT_START_MS + 400 * 86_400_000;

function company(over: Partial<DirectoryCompany> = {}): DirectoryCompany {
  return {
    companyKey: 'acme',
    companyName: 'Acme',
    websiteUrl: null,
    careersUrl: null,
    linkedinOrgId: null,
    atsProvider: 'ukg',
    atsSlug: BOARD,
    ...over,
  };
}

describe('B910 UKG Pro boards on *.rec.pro.ukg.net', () => {
  it('accepts the new domain next to ultipro and nothing that only looks like it', () => {
    expect(isUkgProHost(HOST)).toBe(true);
    expect(isUkgProHost('recruiting.ultipro.com')).toBe(true);
    expect(isUkgProHost('recruiting.ultipro.ca')).toBe(true);
    expect(isUkgProHost('rec.pro.ukg.net')).toBe(false);
    expect(isUkgProHost('attackerrec.pro.ukg.net')).toBe(false);
    expect(isUkgProHost('acme.rec.pro.ukg.net.evil.com')).toBe(false);
    expect(isUkgProHost('ukg.net')).toBe(false);
    // A board string from imported data must not move the request to another host.
    expect(isUkgProHost('evil.com#.rec.pro.ukg.net')).toBe(false);
    expect(isUkgProHost('evil.com?.ultipro.com')).toBe(false);
    expect(isUkgProHost('user@evil.com:1.rec.pro.ukg.net')).toBe(false);
  });

  it('reads the board from a job link on the new domain', () => {
    expect(
      boardFromJobUrl(
        `https://${HOST}/ACM1000/JobBoard/11111111-2222-3333-4444-555555555555/OpportunityDetail?opportunityId=1`,
      ),
    ).toEqual({ provider: 'ukg', slug: `${HOST}/ACM1000/11111111-2222-3333-4444-555555555555` });
  });

  it('counts every tenant host of the platform as one platform and one single-host service', () => {
    expect(pacedPlatformOf(`https://${HOST}/acm1000/JobBoard/x`)).toBe('rec.pro.ukg.net');
    expect(companyLanePerHost(HOST)).toBe(8);
  });

  it('keeps each recorded verdict unambiguous', () => {
    const confirmed = verdicts.confirmed.map(([board]) => board!);
    const refused = verdicts.refused.map(([board]) => board!);
    expect(new Set(confirmed).size).toBe(confirmed.length);
    expect(confirmed.filter((board) => refused.includes(board))).toEqual([]);
    expect(confirmed.every((board) => board === board.toLowerCase())).toBe(true);
    // The same board answers on the client's subdomain and on a platform node: read it once.
    const paths = confirmed.map((board) => board.slice(board.indexOf('/') + 1));
    expect(new Set(paths).size).toBe(paths.length);
    expect(verdicts.refused.every(([, , reason]) => Boolean(reason))).toBe(true);
  });

  it('admits a confirmed board only for the company it was checked against', () => {
    const [board, companyKey] = verdicts.confirmed[0]!;
    expect(isUkgProRecBoardAdmitted(board!, companyKey!, AFTER_RAMP)).toBe(true);
    expect(isUkgProRecBoardAdmitted(board!.toUpperCase(), companyKey!, AFTER_RAMP)).toBe(true);
    expect(isUkgProRecBoardAdmitted(board!, 'somebody-else', AFTER_RAMP)).toBe(false);
    expect(isUkgProRecBoardAdmitted(BOARD, 'acme', AFTER_RAMP)).toBe(false);
  });

  it('opens at most a thousand confirmed boards a day', () => {
    const admitted = (nowMs: number) =>
      verdicts.confirmed.filter(([board, key]) => isUkgProRecBoardAdmitted(board!, key!, nowMs))
        .length;
    expect(UKG_PRO_BOARDS_PER_DAY).toBe(1_000);
    expect(admitted(UKG_PRO_ROLLOUT_START_MS - 1)).toBe(0);
    expect(admitted(UKG_PRO_ROLLOUT_START_MS)).toBe(Math.min(1_000, verdicts.confirmed.length));
    expect(admitted(UKG_PRO_ROLLOUT_START_MS + 86_400_000)).toBe(
      Math.min(2_000, verdicts.confirmed.length),
    );
  });

  it('turns a confirmed placement into a company source and leaves an unchecked one out', () => {
    vi.useFakeTimers({ now: AFTER_RAMP });
    try {
      const [board, companyKey] = verdicts.confirmed[0]!;
      const env = { OPENQAREER_VERIFIED_COMPANY_SOURCES: '1' } as NodeJS.ProcessEnv;
      const confirmed = planCompanyChannels(
        [],
        [company({ companyKey: companyKey!, atsSlug: board! })],
        env,
      );
      expect(confirmed.sources.map((source) => source.id)).toContain(`ats-ukg-${board}`);
      const unchecked = planCompanyChannels([], [company()], env);
      expect(unchecked.sources).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not treat the new domain as the company own career site', () => {
    const plan = planCompanyChannels(
      [],
      [company({ atsProvider: null, atsSlug: null, careersUrl: `https://${HOST}/` })],
      { OPENQAREER_VERIFIED_COMPANY_SOURCES: '1' } as NodeJS.ProcessEnv,
    );
    expect(plan.sources).toEqual([]);
  });

  it('leaves ultipro boards admitted as before', () => {
    const slug = 'recruiting.ultipro.com/ACM1000/11111111-2222-3333-4444-555555555555';
    const plan = planCompanyChannels([], [company({ atsSlug: slug })], {
      OPENQAREER_VERIFIED_COMPANY_SOURCES: '1',
    } as NodeJS.ProcessEnv);
    expect(plan.sources.map((source) => source.id)).toEqual([`ats-ukg-${slug}`]);
  });
});

describe('B910 reading a board on the new domain', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lists the board and takes the full text from each posting page', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      const url = String(input);
      asked.push(url);
      if (url.endsWith('/JobBoardView/LoadSearchResults')) {
        return Response.json({
          totalCount: 1,
          opportunities: [{ Id: 'job-1', Title: 'Nurse', BriefDescription: 'Short.' }],
        });
      }
      const detail = JSON.stringify({
        Id: 'job-1',
        Description: '<p>Full duties and benefits.</p>',
      });
      return new Response(
        `<script>new US.Opportunity.CandidateOpportunityDetail(${detail});</script>`,
      );
    });
    const refuse = async () => {
      throw new Error('not expected');
    };
    const fetcher = buildMultiSourceFetcher(refuse, refuse, undefined, { sleep: async () => {} });
    const source = atsBoardSource({
      provider: 'ukg',
      board: BOARD,
      company: 'Acme',
      jobs: 0,
      lists: [],
      observedAt: '',
    });

    const reading = await fetcher(source);
    const vacancies = Array.isArray(reading) ? reading : reading.vacancies;

    expect(asked[0]).toBe(
      `https://${HOST}/acm1000/JobBoard/11111111-2222-3333-4444-555555555555/JobBoardView/LoadSearchResults`,
    );
    expect(vacancies).toHaveLength(1);
    expect(vacancies[0]?.fullDescription).toContain('Full duties and benefits');
  });
});

describe('B910 a board asked for by its source id', () => {
  afterEach(() => vi.useRealTimers());

  function requested(board: string, companyKey: string) {
    const dir = mkdtempSync(join(tmpdir(), 'oq-ukg-requested-'));
    const path = join(dir, 'test.db');
    const db = new DatabaseSync(path);
    try {
      db.exec(`
        CREATE TABLE company_directory (company_key, company_name, ats_provider, ats_slug, status);
        CREATE TABLE company_placement (company_key, source_id UNIQUE, type, provider, slug, evidence);
      `);
      db.prepare("INSERT INTO company_directory VALUES (?, 'Acme', 'ukg', ?, 'active')").run(
        companyKey,
        board,
      );
      db.prepare("INSERT INTO company_placement VALUES (?, ?, 'ats', 'ukg', ?, '{}')").run(
        companyKey,
        `ats-ukg-${board}`,
        board,
      );
      return readVerifiedRequestedAts(path, `ats-ukg-${board}`);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  }

  it('obeys the same checked list as the company registry', () => {
    vi.useFakeTimers({ now: AFTER_RAMP });
    const [board, companyKey] = verdicts.confirmed[0]!;
    expect(requested(board!, companyKey!)?.id).toBe(`ats-ukg-${board}`);
    expect(requested(BOARD, 'acme')).toBeUndefined();
    const ultipro = 'recruiting.ultipro.com/ACM1000/11111111-2222-3333-4444-555555555555';
    expect(requested(ultipro, 'acme')?.id).toBe(`ats-ukg-${ultipro}`);
  });
});
