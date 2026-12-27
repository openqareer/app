import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const DAY = 24 * 60 * 60 * 1000;
const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

function vacancy(sourceId: string, id: string, publishedAgo: number): UnifiedVacancy {
  const at = new Date(Date.now() - publishedAgo * DAY).toISOString();
  return {
    id: `${sourceId}:${id}`,
    fingerprint: `${sourceId}:${id}`,
    title: `Вакансия ${id}`,
    company: 'Acme',
    description: '',
    requiredSkills: [],
    url: `https://acme.example/jobs/${id}`,
    provenance: { sourceType: 'career_site', sourceId, sourceUrl: '', observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}

async function setup(sourceId: string) {
  const directory = mkdtempSync(join(tmpdir(), 'seen-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const database = (pool as unknown as { database: DatabaseSync }).database;
  let reading = {
    vacancies: [vacancy(sourceId, 'known', 1), vacancy(sourceId, 'closed', 1)],
    partial: false,
  };
  const engine = new MultiSourceVacancyEngine({
    pool,
    sources: [
      {
        id: sourceId,
        name: 'Acme',
        type: 'career_site',
        enabled: true,
        targetUrl: 'https://acme.example',
        refreshIntervalMinutes: 20,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    fetcher: (async () => reading) as never,
  });
  await engine.syncSource(sourceId);
  pool.markExpired([`${sourceId}:closed`], new Date().toISOString());
  const longAgo = Date.now() - 20 * DAY;
  database.prepare('UPDATE vacancy_pool_index SET observed_ms = ?').run(longAgo);
  const row = (id: string) =>
    database
      .prepare('SELECT observed_ms AS seen, expired FROM vacancy_pool_index WHERE id = ?')
      .get(`${sourceId}:${id}`) as { seen: number; expired: number } | undefined;
  const readPartial = async () => {
    reading = {
      vacancies: ['known', 'closed', 'new'].map((id) => vacancy(sourceId, id, 90)),
      partial: true,
    };
    await engine.syncSource(sourceId);
  };
  return { pool, row, readPartial, longAgo };
}

describe('неполное чтение: старая вакансия, названная площадкой, видена (B911)', () => {
  it('открытая у нас отмечается виденной, снятая и незнакомая не трогаются', async () => {
    const { row, readPartial, longAgo } = await setup('ats-oracle-acme');
    const before = Date.now();

    await readPartial();

    expect(row('known')!.seen).toBeGreaterThanOrEqual(before);
    expect(row('closed')).toEqual({ seen: longAgo, expired: 1 });
    expect(row('new')).toBeUndefined();
  });

  it('виденную меньше суток назад повторно не пишет', async () => {
    const { pool, row, readPartial } = await setup('ats-oracle-acme');
    await readPartial();
    const first = row('known')!.seen;
    const marks = vi.spyOn(pool, 'markSeen');

    await readPartial();

    expect(row('known')!.seen).toBe(first);
    expect(marks.mock.results.map(({ value }) => value)).toEqual([0]);
  });

  it('агрегатор открытость списком не подтверждает', async () => {
    const { row, readPartial, longAgo } = await setup('src-himalayas-api');

    await readPartial();

    expect(row('known')!.seen).toBe(longAgo);
  });
});
