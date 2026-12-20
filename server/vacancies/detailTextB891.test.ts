import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { detailTextSourceFor, isDetailTextSource } from './detailTextSources';
import { WorkdayDescriptionBackfill, type WorkdayDescriptionPool } from './workdayDescriptions';
import { createWalGate } from './textFillGuard';

const ORACLE_ID = 'ats-oracle-eluq.fa.us2.oraclecloud.com/jobsearch';
const TALEO_ID = 'ats-taleo-agnicoeagle.taleo.net/2';
const TALEO_URL =
  'https://agnicoeagle.taleo.net/careersection/2/jobdetail.ftl?job=MEL01660&lang=en';

function vacancy(id: string, sourceId: string, url: string): UnifiedVacancy {
  return {
    id,
    fingerprint: id,
    title: 'Supervisor',
    company: 'Acme',
    description: '',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      observedAt: '2026-12-17T00:00:00Z',
    },
    publishedAt: '2026-12-17T00:00:00Z',
    status: 'active',
  };
}

const enc = (html: string) => encodeURIComponent(html).replaceAll("'", '%27');
/** Как отдаёт Taleo: текст вакансии — URL-кодированные куски `'!*!…'` внутри `fillList`. */
function taleoPage(...parts: string[]): string {
  const chunks = parts.map((part) => `'!*!${enc(part)}'`).join(',');
  return `<html><script>api.fillList('requisitionDescriptionInterface','descRequisition',['147584',${chunks},'x']);</script></html>`;
}

describe('B891: detail text for ATS Oracle and Taleo boards', () => {
  it('registers both families as detail text sources', () => {
    expect(isDetailTextSource(ORACLE_ID)).toBe(true);
    expect(isDetailTextSource(TALEO_ID)).toBe(true);
  });

  it('Oracle ATS board: requisition details by the id in the public link', () => {
    const source = detailTextSourceFor(ORACLE_ID)!;
    const url =
      'https://eluq.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/jobsearch/job/242201';
    expect(source.format).toBe('json');
    expect(source.detailUrl(ORACLE_ID, { url })).toBe(
      'https://eluq.fa.us2.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails' +
        '?expand=all&onlyData=true&finder=ById;Id=%22242201%22,siteNumber=jobsearch',
    );
    expect(
      source.detailUrl(ORACLE_ID, {
        url: 'https://evil.example/hcmUI/CandidateExperience/en/sites/a/job/1',
      }),
    ).toBeUndefined();
    expect(
      source.readText({ items: [{ ExternalDescriptionStr: '<p>Guard the <b>stores</b>.</p>' }] }),
    ).toContain('Guard the');
  });

  it('Taleo: asks the public job page only on the board host', () => {
    const source = detailTextSourceFor(TALEO_ID)!;
    expect(source.format).toBe('html');
    expect(source.detailUrl(TALEO_ID, { url: TALEO_URL })).toBe(TALEO_URL);
    expect(
      source.detailUrl(TALEO_ID, {
        url: 'https://evil.example/careersection/2/jobdetail.ftl?job=1',
      }),
    ).toBeUndefined();
    expect(
      source.detailUrl(TALEO_ID, {
        url: 'http://agnicoeagle.taleo.net/careersection/2/jobdetail.ftl?job=1',
      }),
    ).toBeUndefined();
  });

  it('Taleo: reads the encoded description chunks once each, as plain text', () => {
    const source = detailTextSourceFor(TALEO_ID)!;
    const body =
      '<div><p>Lead the <b>maintenance</b> crew at the mine.</p><ul><li>Plan shutdowns</li></ul></div>';
    const text = source.readText(
      taleoPage(body, body, "<p>Agnico Eagle is Canada's largest mining company.</p>"),
    );
    expect(text).toContain('Lead the maintenance crew at the mine.');
    expect(text).toContain('Plan shutdowns');
    expect(text.match(/Lead the maintenance/g)).toHaveLength(1);
    expect(text).toContain("Agnico Eagle is Canada's largest mining company.");
    expect(text).not.toContain('<');
  });

  it('Taleo: a page without description chunks gives empty text', () => {
    const source = detailTextSourceFor(TALEO_ID)!;
    expect(source.readText('<html>Page not Found</html>')).toBe('');
    expect(source.readText(undefined)).toBe('');
  });
});

describe('B891: backfill is polite and disk-aware', () => {
  function pool(ids: readonly string[], merged: UnifiedVacancy[] = []): WorkdayDescriptionPool {
    return {
      loadVacanciesWithoutFullText: async (sourceId) =>
        ids
          .filter((id) => id.startsWith(`${sourceId}:`))
          .map((id) => vacancy(id, sourceId, TALEO_URL)),
      mergeSourceSlice: (_sourceId, vacancies) => {
        merged.push(...vacancies);
        return undefined as never;
      },
      markExpired: () => 0,
    };
  }
  const boards = Array.from(
    { length: 40 },
    (_, i) => `ats-oracle-h${i}.fa.us2.oraclecloud.com/jobsearch`,
  );
  const oraclePool = (): WorkdayDescriptionPool => ({
    loadVacanciesWithoutFullText: async (sourceId) => {
      const host = sourceId.slice('ats-oracle-'.length).split('/')[0];
      return [
        vacancy(
          `${sourceId}:1`,
          sourceId,
          `https://${host}/hcmUI/CandidateExperience/en/sites/jobsearch/job/1`,
        ),
      ];
    },
    mergeSourceSlice: () => undefined as never,
    markExpired: () => 0,
  });
  const ok = async () => ({
    status: 200,
    payload: { items: [{ ExternalDescriptionStr: '<p>Text</p>' }] },
  });

  it('asks at most a few ATS Oracle boards per tick, not all 2 700 at once', async () => {
    const asked: string[] = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: oraclePool(),
      sourceIds: () => boards,
      fetchDetail: async (url, format) => {
        asked.push(url);
        return ok().then((r) => (format === 'json' ? r : r));
      },
      sleep: async () => undefined,
    });
    const report = await backfill.step();
    expect(report.requested).toBeLessThanOrEqual(8);
    expect(report.requested).toBeGreaterThan(0);
    expect(asked.length).toBe(report.requested);
  });

  it('does not touch the family while the disk has no room, and goes on when room returns', async () => {
    let room = false;
    const asked: string[] = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: oraclePool(),
      sourceIds: () => boards,
      fetchDetail: async (url) => {
        asked.push(url);
        return ok();
      },
      sleep: async () => undefined,
      hasRoom: () => room,
    });
    await backfill.step();
    expect(asked).toHaveLength(0);
    room = true;
    await backfill.step();
    expect(asked.length).toBeGreaterThan(0);
  });

  it('a shut room gate stops the ATS Oracle family but not an ordinary source', async () => {
    const merged: UnifiedVacancy[] = [];
    const asked: string[] = [];
    const base = pool(['ats-workday-nvidia:1'], merged);
    const oracle = oraclePool();
    const backfill = new WorkdayDescriptionBackfill({
      pool: {
        ...base,
        loadVacanciesWithoutFullText: (sourceId, limit, exclude) =>
          sourceId.startsWith('ats-oracle-')
            ? oracle.loadVacanciesWithoutFullText(sourceId, limit, exclude)
            : [
                vacancy(
                  'ats-workday-nvidia:1',
                  sourceId,
                  'https://nvidia.wd5.myworkdayjobs.com/en-US/site/job/x_1',
                ),
              ],
      },
      sourceIds: () => ['ats-workday-nvidia', boards[0]!],
      fetchDetail: async (url) => {
        asked.push(url);
        return { status: 200, payload: { jobPostingInfo: { jobDescription: '<p>Body</p>' } } };
      },
      sleep: async () => undefined,
      hasRoom: () => false,
    });
    await backfill.step();
    expect(merged).toHaveLength(1);
    expect(
      asked.every((url) => url.includes('myworkdayjobs') || !url.includes('oraclecloud')),
    ).toBe(true);
    expect(asked.some((url) => url.includes('oraclecloud'))).toBe(false);
  });
});

describe('B891: mass fill flag, hosts, duplicates, 403, WAL', () => {
  const host = (n: number) => `h${n}.fa.us2.oraclecloud.com`;
  const board = (n: number, site = 'jobsearch') => `ats-oracle-${host(n)}/${site}`;
  const jobUrl = (n: number, id: number) =>
    `https://${host(n)}/hcmUI/CandidateExperience/en/sites/jobsearch/job/${id}`;
  const ok = async () => ({
    status: 200,
    payload: { items: [{ ExternalDescriptionStr: '<p>Text</p>' }] },
  });
  const poolOf = (priority: ReadonlySet<string> = new Set()) => {
    const merged: UnifiedVacancy[] = [];
    const pool: WorkdayDescriptionPool = {
      loadVacanciesWithoutFullText: async (sourceId) => {
        const n = Number(/ats-oracle-h(\d+)\./.exec(sourceId)?.[1]);
        return [vacancy(`${sourceId}:7`, sourceId, jobUrl(n, 7))];
      },
      mergeSourceSlice: (_s, vacancies) => {
        merged.push(...vacancies);
        return undefined as never;
      },
      markExpired: () => 0,
      sourcesWithPriority: () => [...priority],
    };
    return { pool, merged };
  };

  it('with the mass flag off only boards with an opened card are read', async () => {
    const asked: string[] = [];
    const { pool } = poolOf(new Set([board(3)]));
    const backfill = new WorkdayDescriptionBackfill({
      pool,
      sourceIds: () => [board(1), board(2), board(3)],
      fetchDetail: async (url) => (asked.push(url), ok()),
      sleep: async () => undefined,
      massFill: () => false,
    });
    await backfill.step();
    expect(asked).toEqual([expect.stringContaining('h3.fa')]);
  });

  it('an opened card is read even when the disk or WAL gate is shut', async () => {
    const asked: string[] = [];
    const { pool } = poolOf(new Set([board(3)]));
    const backfill = new WorkdayDescriptionBackfill({
      pool,
      sourceIds: () => [board(1), board(3)],
      fetchDetail: async (url) => (asked.push(url), ok()),
      sleep: async () => undefined,
      hasRoom: () => false,
    });
    await backfill.step();
    expect(asked).toHaveLength(1);
  });

  it('two boards of one host never go in the same tick, different hosts go together', async () => {
    const asked: string[] = [];
    const { pool } = poolOf();
    const backfill = new WorkdayDescriptionBackfill({
      pool,
      sourceIds: () => [board(1, 'cx_1'), board(1, 'jobsearch'), board(2), board(3)],
      fetchDetail: async (url) => (asked.push(url), ok()),
      sleep: async () => undefined,
      familyPerTick: 16,
    });
    await backfill.step();
    expect(asked.map((url) => new URL(url).host).sort()).toEqual([host(1), host(2), host(3)]);
  });

  it('one request per card: a twin board row gets the same text from memory', async () => {
    let now = 0;
    const asked: string[] = [];
    const { pool, merged } = poolOf();
    const backfill = new WorkdayDescriptionBackfill({
      pool,
      sourceIds: () => [board(1, 'cx_1'), board(1, 'jobsearch')],
      fetchDetail: async (url) => (asked.push(url), ok()),
      sleep: async () => undefined,
      now: () => now,
      random: () => 0,
    });
    await backfill.step();
    now += 60_000;
    await backfill.step();
    expect(asked).toHaveLength(1);
    expect(merged).toHaveLength(2);
    expect(merged.every((row) => row.fullDescription?.includes('Text'))).toBe(true);
  });

  it('403 stops the board like 429 and counts as throttled, not as a failure', async () => {
    const { pool } = poolOf();
    const backfill = new WorkdayDescriptionBackfill({
      pool,
      sourceIds: () => [board(1)],
      fetchDetail: async () => ({ status: 403 }),
      sleep: async () => undefined,
    });
    expect(await backfill.step()).toMatchObject({ throttled: 1, failed: 0 });
  });

  it('WAL gate: stops above 600 MB, resumes only below 400 MB', () => {
    const gate = createWalGate(600, 400);
    expect(gate(300)).toBe(true);
    expect(gate(650)).toBe(false);
    expect(gate(500)).toBe(false);
    expect(gate(399)).toBe(true);
    expect(gate(550)).toBe(true);
  });
});

describe('B891: one pool query per tick, not one per board', () => {
  it('2 700 boards with the mass flag off cost one priority query and no board reads', async () => {
    const many = Array.from(
      { length: 2700 },
      (_, i) => `ats-oracle-h${i}.fa.us2.oraclecloud.com/jobsearch`,
    );
    let priorityCalls = 0;
    let loads = 0;
    const backfill = new WorkdayDescriptionBackfill({
      pool: {
        loadVacanciesWithoutFullText: async () => ((loads += 1), []),
        mergeSourceSlice: () => undefined as never,
        markExpired: () => 0,
        sourcesWithPriority: () => ((priorityCalls += 1), []),
      },
      sourceIds: () => many,
      fetchDetail: async () => ({ status: 404 }),
      sleep: async () => undefined,
      massFill: () => false,
    });
    await backfill.step();
    await backfill.step();
    expect(priorityCalls).toBe(2);
    expect(loads).toBe(0);
  });
});

describe('B891: priority boards are bounded', () => {
  it('500 boards with an opened card: at most the cap per tick, one per host', async () => {
    const many = Array.from(
      { length: 500 },
      (_, i) => `ats-oracle-h${i}.fa.us2.oraclecloud.com/jobsearch`,
    );
    const asked: string[] = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: {
        loadVacanciesWithoutFullText: async (sourceId) => {
          const host = sourceId.slice('ats-oracle-'.length).split('/')[0];
          return [
            vacancy(
              `${sourceId}:1`,
              sourceId,
              `https://${host}/hcmUI/CandidateExperience/en/sites/jobsearch/job/1`,
            ),
          ];
        },
        mergeSourceSlice: () => undefined as never,
        markExpired: () => 0,
        sourcesWithPriority: () => many,
      },
      sourceIds: () => many,
      fetchDetail: async (url) => (
        asked.push(url),
        { status: 200, payload: { items: [{ ExternalDescriptionStr: '<p>Text</p>' }] } }
      ),
      sleep: async () => undefined,
      massFill: () => false,
      hasRoom: () => false,
    });
    await backfill.step();
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.length).toBeLessThanOrEqual(8);
  });
});

describe('B891: OPENQAREER_TEXT_FILL_PER_TICK', () => {
  it('never becomes NaN or out of range', async () => {
    const { textFillPerTick } = await import('./multiSourceVacancyEngine');
    expect(textFillPerTick(undefined)).toEqual({});
    expect(textFillPerTick('')).toEqual({});
    expect(textFillPerTick('abc')).toEqual({});
    expect(textFillPerTick('0')).toEqual({});
    expect(textFillPerTick('17')).toEqual({});
    expect(textFillPerTick('16')).toEqual({ familyPerTick: 16 });
    expect(textFillPerTick('5')).toEqual({ familyPerTick: 5 });
  });
});

describe('B891: the pass reports itself, by family and gate', () => {
  const job = (n: number) =>
    `https://h${n}.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/jobsearch/job/${n}`;
  const boardOf = (n: number) => `ats-oracle-h${n}.fa.us2.oraclecloud.com/jobsearch`;
  const poolOf = (expired: string[] = [], gate?: { wal: boolean; room: boolean }) => {
    const pool: WorkdayDescriptionPool = {
      loadVacanciesWithoutFullText: async (sourceId) => {
        const n = Number(/h(\d+)\./.exec(sourceId)?.[1]);
        return [vacancy(`${sourceId}:1`, sourceId, job(n))];
      },
      mergeSourceSlice: () => undefined as never,
      markExpired: (ids) => {
        expired.push(...ids);
        return ids.length;
      },
      ...(gate ? { textFillGateState: () => ({ open: false, walMb: 700, ...gate }) } : {}),
    };
    return pool;
  };

  it('Oracle answers 200 with no items for a removed posting: gone, not a failure', async () => {
    const expired: string[] = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: poolOf(expired),
      sourceIds: () => [boardOf(1)],
      fetchDetail: async () => ({ status: 200, payload: { items: [] } }),
      sleep: async () => undefined,
    });
    expect(await backfill.step()).toMatchObject({ gone: 1, failed: 0 });
    expect(expired).toEqual([`${boardOf(1)}:1`]);
  });

  it('an Oracle item with no description stays a failure, not a removal', async () => {
    const expired: string[] = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: poolOf(expired),
      sourceIds: () => [boardOf(1)],
      fetchDetail: async () => ({ status: 200, payload: { items: [{ Id: '1' }] } }),
      sleep: async () => undefined,
    });
    expect(await backfill.step()).toMatchObject({ gone: 0, failed: 1 });
    expect(expired).toEqual([]);
  });

  it('counts requested, loaded, gone and failed per family and says why the gate is shut', async () => {
    const backfill = new WorkdayDescriptionBackfill({
      pool: poolOf([], { wal: false, room: true }),
      sourceIds: () => [boardOf(1), boardOf(2)],
      fetchDetail: async (url) =>
        url.includes('%221%22') || url.includes('Id=%221')
          ? { status: 200, payload: { items: [{ ExternalDescriptionStr: '<p>Text</p>' }] } }
          : { status: 200, payload: { items: [] } },
      sleep: async () => undefined,
      massFill: () => true,
      hasRoom: () => true,
    });
    const report = await backfill.step();
    expect(report.gate).toEqual({ flag: true, wal: false, room: true, walMb: 700 });
    expect(report.byFamily?.['ats-oracle']).toMatchObject({ requested: 2 });
  });

  it('the WAL gate resumes soon after the stop threshold, not hours later', () => {
    const gate = createWalGate();
    expect(gate(650)).toBe(false);
    expect(gate(560)).toBe(false);
    expect(gate(540)).toBe(true);
  });
});
