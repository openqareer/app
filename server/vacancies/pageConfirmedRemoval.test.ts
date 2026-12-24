import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { closesByPageOnly } from './pageConfirmedRemoval';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const DAY = 24 * 60 * 60 * 1000;
const cleanup: Array<() => void> = [];
afterEach(() => {
  cleanup.splice(0).forEach((done) => done());
  vi.useRealTimers();
});

function vacancy(sourceId: string, id: string, path = id): UnifiedVacancy {
  return {
    id,
    fingerprint: `fp-${id}`,
    title: `CFO ${path}`,
    company: 'Acme',
    isRemote: true,
    description: 'Executive search.',
    requiredSkills: [],
    url: `https://careers.example.com/jobs/${path}`,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: `https://careers.example.com/jobs/${path}`,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date(Date.now() - DAY).toISOString(),
    status: 'active',
  };
}

function setup(sourceId: string, readings: ReadonlyArray<() => UnifiedVacancy[]>) {
  const directory = mkdtempSync(join(tmpdir(), 'by-page-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanup.push(() => {
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const source: VacancySourceConfig = {
    id: sourceId,
    name: 'Acme',
    type: 'json_api',
    enabled: true,
    targetUrl: 'https://careers.example.com',
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  };
  const queue = [...readings];
  const engine = new MultiSourceVacancyEngine({
    sources: [source],
    pool,
    fetcher: async () => queue.shift()!(),
    linkProbe: async (url) => ({ status: url.endsWith('closed') ? 404 : 200 }),
  });
  const ids = () =>
    pool
      .loadSourceLinks(sourceId)
      .map(({ id }) => id)
      .sort();
  return { engine, pool, ids };
}

describe('карточку снимает только её страница (B911)', () => {
  it('какие источники: сайты компаний, Teamtailor и Factorial', () => {
    expect(
      ['src-company-site-acme', 'ats-teamtailor-a', 'src-fh-factorial-a'].every(closesByPageOnly),
    ).toBe(true);
    expect(['ats-greenhouse-a', 'src-indeed', 'hh'].some(closesByPageOnly)).toBe(false);
  });

  it.each(['src-company-site-acme', 'ats-teamtailor-acme'])(
    '%s: пропавшая из списка остаётся; 404 снимает, открытая живёт и после недели',
    async (id) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const all = () => ['open', 'closed', 'listed'].map((key) => vacancy(id, key));
      const short = () => [vacancy(id, 'listed')];
      const { engine, pool, ids } = setup(id, [all, short, short]);
      await engine.syncSource(id);
      vi.setSystemTime(Date.now() + 2 * DAY);
      await engine.syncSource(id);
      expect(ids()).toEqual(['closed', 'listed', 'open']);

      await engine.probeUnseenEmployerLinks();
      expect(ids()).toEqual(['listed', 'open']);

      vi.setSystemTime(Date.now() + 8 * DAY);
      await engine.syncSource(id);
      pool.prune([id], new Date(Date.now() - 30 * DAY).toISOString());
      expect(ids()).toEqual(['listed', 'open']);
    },
  );

  it('тот же адрес под новым номером: старая запись не остаётся двойником', async () => {
    const id = 'src-company-site-acme';
    const { engine, ids } = setup(id, [
      () => [vacancy(id, 'old', 'one'), vacancy(id, 'gone')],
      () => [vacancy(id, 'new', 'one')],
    ]);
    await engine.syncSource(id);
    await engine.syncSource(id);
    expect(ids()).toEqual(['gone', 'new']);
  });

  it('обычная доска ATS по-прежнему снимает пропавшую сразу', async () => {
    const id = 'ats-greenhouse-acme';
    const { engine, ids } = setup(id, [
      () => [vacancy(id, 'a'), vacancy(id, 'b')],
      () => [vacancy(id, 'a')],
    ]);
    await engine.syncSource(id);
    await engine.syncSource(id);
    expect(ids()).toEqual(['a']);
  });
});
