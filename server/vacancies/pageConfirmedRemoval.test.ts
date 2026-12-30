import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { openCollectorIntake } from './collectorIntake';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { closesByPageOnly } from './pageConfirmedRemoval';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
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

function setup(
  sourceId: string,
  readings: ReadonlyArray<() => UnifiedVacancy[]>,
  mode: 'sync' | 'keyed' = 'sync',
) {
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
    ...(mode === 'keyed' ? { recluster: { mode, batchSize: 100 } } : {}),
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
  return { engine, pool, ids, directory };
}

describe('карточку снимает только её страница (B911)', () => {
  it('только сайты компаний и страницы компаний LinkedIn', () => {
    expect(closesByPageOnly('src-company-site-acme')).toBe(true);
    expect(closesByPageOnly('src-company-li-acme')).toBe(true);
    expect(
      ['ats-greenhouse-a', 'ats-teamtailor-a', 'src-indeed'].some((id) => closesByPageOnly(id)),
    ).toBe(false);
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

      await engine.runSitePageChecks();
      // Один «нет» не снимает: нужен второй не раньше чем через час.
      expect(ids()).toEqual(['closed', 'listed', 'open']);
      vi.setSystemTime(Date.now() + 2 * HOUR);
      await engine.runSitePageChecks();
      expect(ids()).toEqual(['listed', 'open']);

      vi.setSystemTime(Date.now() + 8 * DAY);
      await engine.syncSource(id);
      pool.prune([id]);
      expect(ids()).toEqual(['listed', 'open']);
    },
  );

  it('строка индекса без записи: закрытая снимается и отцепляется, открытая остаётся', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const id = 'src-company-site-acme';
    // Прод сводит карточки по ключам членов: этот режим и проверяется.
    const listed = () => ['open', 'closed'].map((key) => vacancy(id, key));
    const { engine, pool } = setup(id, [listed], 'keyed');
    await engine.syncSource(id);
    // Уборка до B911 удалила записи, а строки индекса остались открытыми.
    const database = pool.transactionDatabase();
    database.exec(`DELETE FROM vacancy_pool WHERE source_id = '${id}'`);
    const members = () =>
      JSON.stringify(
        database.prepare(`SELECT * FROM vacancy_cluster_keys WHERE kind = 'member'`).all(),
      );
    expect(members()).toContain('closed');
    vi.setSystemTime(Date.now() + 2 * DAY);
    const seen = () =>
      database.prepare(`SELECT observed_ms FROM vacancy_pool_index WHERE id = 'open'`).get();
    const before = seen();
    await engine.runSitePageChecks();
    vi.setSystemTime(Date.now() + 2 * HOUR);
    await engine.runSitePageChecks();
    expect(members()).not.toContain('closed');
    // Открытая без записи не освежается: она в списке возврата.
    expect(seen()).toEqual(before);
    const verdicts = database.prepare('SELECT id, verdict FROM site_page_check ORDER BY id').all();
    expect(verdicts).toMatchObject([
      { id: 'closed', verdict: 'gone' },
      { id: 'open', verdict: 'open_missing' },
    ]);
  });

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
    await engine.runSitePageChecks();
    vi.setSystemTime(Date.now() + 2 * DAY);
    await engine.runSitePageChecks();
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
    await engine.runSitePageChecks();
    vi.setSystemTime(Date.now() + 2 * HOUR);
    await engine.runSitePageChecks();
    expect(ids()).toEqual(['added', 'closed', 'listed']);
  });

  it('пропали все записи сайта, чтение непустое: ни одна не удалена и не снята', async () => {
    const id = 'src-company-site-acme';
    const { engine, pool, ids } = setup(id, [
      () => [vacancy(id, 'a'), vacancy(id, 'b')],
      () => [vacancy(id, 'other')],
    ]);
    const buried = vi.spyOn(pool, 'markExpired');
    await engine.syncSource(id);
    await engine.syncSource(id);
    expect(ids()).toEqual(['a', 'b', 'other']);
    expect(buried).not.toHaveBeenCalled();
  });

  it('сменились все номера при тех же адресах: старые строки живы и через буфер', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const id = 'src-company-site-acme';
    const { engine, pool, ids, directory } = setup(id, [
      () => [vacancy(id, 'old', 'one')],
      () => [vacancy(id, 'new', 'one')],
    ]);
    const intake = openCollectorIntake({
      database: pool.transactionDatabase(),
      path: join(directory, 'collector.db'),
      enabled: true,
      log: { warn: vi.fn(), info: vi.fn() },
    })!;
    cleanup.unshift(() => intake.close());
    engine.attachCollector({ queue: intake });
    for (let reading = 0; reading < 2; reading += 1) {
      await engine.syncDue(Date.now());
      await intake.drain(engine);
      vi.setSystemTime(Date.now() + 2 * DAY);
    }
    expect(ids()).toEqual(['new', 'old']);
  });

  it('LinkedIn: пропажа из списка на 50 никого не снимает, в том числе через буфер', async () => {
    const id = 'src-company-li-acme';
    const all = Array.from({ length: 50 }, (_, index) => `n${index}`);
    const { engine, pool, ids } = setup(id, [
      () => all.map((key) => vacancy(id, key)),
      () => [vacancy(id, 'other')],
    ]);
    const buried = vi.spyOn(pool, 'markExpired');
    await engine.syncSource(id);
    await engine.syncSource(id);
    expect(ids()).toHaveLength(51);
    expect(buried).not.toHaveBeenCalled();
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
