import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { prunePoolInBatches } from './poolPruneBatches';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const DAY = 24 * 60 * 60 * 1000;

const vacancy = (sourceId: string): UnifiedVacancy => {
  const url = `https://example.test/${sourceId}`;
  const at = new Date().toISOString();
  return {
    id: `${sourceId}:o1`,
    fingerprint: `${sourceId}:o1`,
    title: 'Engineer',
    company: 'Acme',
    description: 'Go',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
};

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
});

/** Источник прочитан целиком, потом строка 8 дней не показывалась. */
function openAfterPrune(sourceId: string): number {
  const directory = mkdtempSync(join(tmpdir(), 'oq-not-seen-hold-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'main.db') });
  closers.push(() => {
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  pool.replaceSourceSlice(sourceId, [vacancy(sourceId)]);
  const database = pool.transactionDatabase();
  database.prepare('UPDATE vacancy_pool_index SET observed_ms = ?').run(Date.now() - 8 * DAY);
  database
    .prepare(
      `INSERT INTO company_placement
         (placement_id, type, priority, source_id, last_full_read_at, discovered_by, updated_at)
       VALUES ('p1', 'ats', 1, ?, ?, 'test', 0)`,
    )
    .run(sourceId, Date.now() - 7 * DAY);
  prunePoolInBatches(database, [sourceId], { chunkRows: 100, budgetMs: 50 });
  return pool.loadSourceLinks(sourceId).length;
}

describe('B911: временный стоп уборки «не видели 7 дней»', () => {
  it.each(['ats-breezy-acme', 'ats-ashby-acme', 'ats-smartrecruiters-Acme', 'src-fh-breezy-acme'])(
    '%s: строка остаётся',
    (sourceId) => {
      expect(openAfterPrune(sourceId)).toBe(1);
    },
  );

  it('остальные площадки снимаются как раньше', () => {
    expect(openAfterPrune('ats-personio-acme')).toBe(0);
  });
});
