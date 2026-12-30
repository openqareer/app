import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { buildSitePageQueue, queueSitePageCheck } from './sitePageQueue';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const SITE = 'src-company-site-acme';
const HOUR = 3_600_000;
const cleanup: Array<() => void> = [];

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup.splice(0).forEach((close) => close());
});

function vacancy(id: string): UnifiedVacancy {
  const now = new Date().toISOString();
  return {
    id,
    fingerprint: `fp-${id}`,
    title: `Engineer ${id}`,
    company: `Company ${id}`,
    description: '',
    requiredSkills: [],
    url: `https://careers.example.com/jobs/${id}`,
    provenance: {
      sourceType: 'json_api',
      sourceId: SITE,
      sourceUrl: `https://careers.example.com/jobs/${id}`,
      observedAt: now,
    },
    publishedAt: now,
    status: 'active',
  };
}

/** Обе карточки только что виденные в списке; страница `closed` отвечает 404. */
async function setup() {
  vi.useFakeTimers({ toFake: ['Date'] });
  const info = vi.spyOn(console, 'info').mockImplementation(() => {});
  const directory = mkdtempSync(join(tmpdir(), 'walk-only-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanup.push(() => {
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const engine = new MultiSourceVacancyEngine({
    sources: [
      {
        id: SITE,
        name: 'Acme',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://careers.example.com',
        refreshIntervalMinutes: 60,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    pool,
    fetcher: async () => [vacancy('open'), vacancy('closed')],
    linkProbe: async (url) => ({ status: url.endsWith('closed') ? 404 : 200 }),
  });
  await engine.syncSource(SITE);
  const ids = () =>
    pool
      .loadSourceLinks(SITE)
      .map(({ id }) => id)
      .sort();
  const queued = () =>
    pool.transactionDatabase().prepare('SELECT id, lane, noes FROM site_page_check').all();
  const walkTwice = async () => {
    await engine.runSitePageChecks();
    const afterFirst = ids();
    vi.setSystemTime(Date.now() + 2 * HOUR);
    await engine.runSitePageChecks();
    return afterFirst;
  };
  const checks = () =>
    info.mock.calls
      .map(([line]) => String(line))
      .filter((line) => line.includes('vacancy_gone_evidence'))
      .map((line) => (JSON.parse(line) as { check: string }).check);
  return { engine, pool, ids, queued, walkTwice, checks };
}

describe('вакансию сайта компании снимает только обход с двумя «нет»', () => {
  it('404 в сверке подборок: карточка в очереди обхода, снимают два «нет» обхода', async () => {
    const { engine, ids, queued, walkTwice, checks } = await setup();
    engine.requestSelectionLiveness(['closed']);

    await engine.runSelectionLivenessStep(() => false);

    expect(ids()).toEqual(['closed', 'open']);
    expect(queued()).toEqual([{ id: 'closed', lane: 0, noes: 0 }]);
    expect(checks()).toEqual([]);
    expect(await walkTwice()).toEqual(['closed', 'open']);
    expect(ids()).toEqual(['open']);
  });

  it('404 в выборке источника: так же', async () => {
    const { engine, ids, queued, walkTwice, checks } = await setup();

    await engine.probeDueLinks();

    expect(ids()).toEqual(['closed', 'open']);
    expect(queued()).toEqual([{ id: 'closed', lane: 0, noes: 0 }]);
    expect(checks()).toEqual([]);
    expect(await walkTwice()).toEqual(['closed', 'open']);
    expect(ids()).toEqual(['open']);
  });

  it('суточная сборка и повторная постановка присланную назад не отодвигают', async () => {
    const { pool } = await setup();
    const database = pool.transactionDatabase();
    vi.setSystemTime(Date.now() + 48 * HOUR);
    const queuedAt = Date.now();
    queueSitePageCheck(database, 'closed', queuedAt);
    queueSitePageCheck(database, 'closed', queuedAt + HOUR);

    await buildSitePageQueue(database, queuedAt + HOUR, () => false);

    expect(
      database.prepare(`SELECT lane, due_ms AS due FROM site_page_check WHERE id = 'closed'`).get(),
    ).toEqual({ lane: 0, due: queuedAt });
  });

  it('проверка возврата ничего не снимает и пишет свой вид проверки', async () => {
    const { engine, pool, checks } = await setup();
    pool.markExpired(['closed'], new Date().toISOString());

    await engine.syncSource(SITE);

    expect(checks()).toEqual(['relist']);
  });
});
