import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { judgeLinkOutcome, type LinkProbe } from './linkLivenessProbe';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const PLUG = 'https://acme.careerplug.com/jobs';
const OTHER = 'https://boards.example/jobs';

afterEach(() => vi.restoreAllMocks());

function journal() {
  const info = vi.spyOn(console, 'info').mockImplementation(() => {});
  return () => info.mock.calls.map(([line]) => JSON.parse(String(line)) as Record<string, unknown>);
}

describe('B985: переход CareerPlug пока не считается закрытием', () => {
  it.each(['/', '/jobs', 'https://acme.careerplug.com/?utm=1'])(
    'переход на %s — неизвестно, и в журнале хост с путём',
    (location) => {
      const lines = journal();
      const url = `${PLUG}/3522394`;

      expect(judgeLinkOutcome({ status: 302, location }, url).verdict).toBe('unknown');

      const to = new URL(location, url);
      expect(lines()).toEqual([
        { event: 'careerplug_redirect_held', url, redirect: `${to.host}${to.pathname}` },
      ]);
    },
  );

  it.each([404, 410])('ответ %s снимает как прежде', (status) => {
    expect(judgeLinkOutcome({ status }, `${PLUG}/3522394`).verdict).toBe('gone');
  });

  it('другая площадка с тем же переходом снимается, адрес — в приговоре без параметров', () => {
    const judgement = judgeLinkOutcome(
      { status: 302, location: '/?ref=secret' },
      `${OTHER}/3522394`,
    );

    expect(judgement.verdict).toBe('gone');
    expect(judgement.redirect).toBe('boards.example/');
  });

  it('снятие по метке закрытия называет адрес перехода без параметров', () => {
    const judgement = judgeLinkOutcome(
      { status: 302, location: '/acme?error=true', pageSignal: 'closed' },
      'https://job-boards.greenhouse.io/acme/jobs/4001',
    );

    expect(judgement.redirect).toBe('job-boards.greenhouse.io/acme');
  });
});

function vacancy(sourceId: string, base: string, n: number): UnifiedVacancy {
  const url = `${base}/${3_522_000 + n}`;
  const now = new Date().toISOString();
  return {
    id: `${sourceId}:${n}`,
    fingerprint: `${sourceId}:${n}`,
    title: `Engineer ${n}`,
    company: `Company ${n}`,
    description: 'text',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, sourceUrl: url, observedAt: now },
    publishedAt: now,
    status: 'active',
  };
}

/** Доска прочитана, затем выборка спрашивает страницы её вакансий. */
async function sampleBoard(sourceId: string, base: string, probe: LinkProbe) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  const engine = new MultiSourceVacancyEngine({
    sources: [
      {
        id: sourceId,
        name: 'Acme',
        type: 'json_api',
        enabled: true,
        targetUrl: base,
        refreshIntervalMinutes: 60,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    pool,
    fetcher: async () => [1, 2, 3].map((n) => vacancy(sourceId, base, n)),
    linkProbe: probe,
  });
  await engine.syncSource(sourceId);
  const census = await engine.probeDueLinks();
  pool.close();
  return census;
}

describe('B985: выборка источника и переход CareerPlug', () => {
  const home: LinkProbe = async () => ({ status: 302, location: '/' });

  it('никого не снимает', async () => {
    journal();
    const census = await sampleBoard('ats-careerplug-acme', PLUG, home);

    expect(census).toMatchObject({ checked: 3, gone: 0, unknown: 3 });
  });

  it('404 снимает', async () => {
    journal();
    const census = await sampleBoard('ats-careerplug-acme', PLUG, async () => ({ status: 404 }));

    expect(census).toMatchObject({ gone: 3 });
  });

  it('на другой площадке тот же переход снимает и попадает в журнал с адресом', async () => {
    const lines = journal();
    const census = await sampleBoard('ats-lever-acme', OTHER, home);

    expect(census).toMatchObject({ gone: 3 });
    const removed = lines().filter((line) => line.event === 'vacancy_gone_evidence');
    expect(removed.map((line) => line.redirect)).toEqual(Array(3).fill('boards.example/'));
  });
});
