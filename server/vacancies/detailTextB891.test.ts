import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { detailTextSourceFor, isDetailTextSource } from './detailTextSources';
import { WorkdayDescriptionBackfill, type WorkdayDescriptionPool } from './workdayDescriptions';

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

  it('with no room the step asks nobody, whatever the source', async () => {
    const merged: UnifiedVacancy[] = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: pool(['ats-workday-nvidia:1'], merged),
      sourceIds: () => ['ats-workday-nvidia'],
      fetchDetail: async () => ({
        status: 200,
        payload: { jobPostingInfo: { jobDescription: '<p>Body</p>' } },
      }),
      sleep: async () => undefined,
      hasRoom: () => false,
    });
    const report = await backfill.step();
    expect(report.requested).toBe(0);
  });
});
