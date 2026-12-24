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
    linkProbe: async (url) => {
      if (url.endsWith('closed')) return { status: 404 };
      if (url.endsWith('denied')) return { status: 403 };
      if (url.endsWith('moved'))
        return { status: 302, location: 'https://careers.example.com/jobs' };
      return { status: 200 };
    },
  });
  const ids = () =>
    pool
      .loadSourceLinks(sourceId)
      .map(({ id }) => id)
      .sort();
  return { engine, pool, ids };
}

describe('карточку снимает только её страница (B911)', () => {
  it('только сайты компаний', () => {
    expect(closesByPageOnly('src-company-site-acme')).toBe(true);
    expect(['ats-greenhouse-a', 'ats-teamtailor-a', 'src-indeed'].some(closesByPageOnly)).toBe(
      false,
    );
  });

  it.each(['src-company-site-acme'])(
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
      pool.prune([id]);
      expect(ids()).toEqual(['listed', 'open']);
    },
  );

  it('403 и переход на список не снимают', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const id = 'src-company-site-acme';
    const { engine, ids } = setup(id, [
      () => ['denied', 'moved', 'listed'].map((key) => vacancy(id, key)),
      () => [vacancy(id, 'listed')],
    ]);
    await engine.syncSource(id);
    vi.setSystemTime(Date.now() + 2 * DAY);
    await engine.syncSource(id);
    await engine.probeUnseenEmployerLinks();
    expect(ids()).toEqual(['denied', 'listed', 'moved']);
  });

  it('выключатель останавливает снятие, чтение идёт', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('OPENQAREER_SITE_PAGE_REMOVAL', 'off');
    cleanup.push(() => vi.unstubAllEnvs());
    const id = 'src-company-site-acme';
    const { engine, ids } = setup(id, [
      () => [vacancy(id, 'closed'), vacancy(id, 'listed')],
      () => [vacancy(id, 'listed'), vacancy(id, 'added')],
    ]);
    await engine.syncSource(id);
    vi.setSystemTime(Date.now() + 2 * DAY);
    await engine.syncSource(id);
    await engine.probeUnseenEmployerLinks();
    expect(ids()).toEqual(['added', 'closed', 'listed']);
  });

  it('номер, на который ссылаются люди, не пропадает при смене номера', async () => {
    const id = 'src-company-site-acme';
    const { engine, pool, ids } = setup(id, [
      () => [vacancy(id, 'old', 'one')],
      () => [vacancy(id, 'new', 'one')],
    ]);
    vi.spyOn(pool, 'peopleReferenced').mockReturnValue(new Set(['old']));
    await engine.syncSource(id);
    await engine.syncSource(id);
    expect(ids()).toEqual(['new', 'old']);
  });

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
