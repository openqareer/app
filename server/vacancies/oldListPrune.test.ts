import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { prunePoolInBatches } from './poolPruneBatches';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const DAY = 24 * 60 * 60 * 1000;
const OLD = 'src-fh-jobvite-acme';
const BOARD = 'ats-jobvite-acme';

const vacancy = (sourceId: string): UnifiedVacancy => {
  const url = `https://jobs.jobvite.com/acme/job/${sourceId}`;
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
  vi.unstubAllEnvs();
});

/** Старый список прочитан целиком, потом строка 8 дней не показывалась. */
function openAfterPrune(known: readonly string[]): number {
  const pool = new SqliteVacancyPoolStore({
    databasePath: join(mkdtempSync(join(tmpdir(), 'oq-old-prune-')), 'main.db'),
  });
  closers.push(() => pool.close());
  pool.replaceSourceSlice(OLD, [vacancy(OLD)]);
  const database = pool.transactionDatabase();
  database.prepare('UPDATE vacancy_pool_index SET observed_ms = ?').run(Date.now() - 8 * DAY);
  database
    .prepare(
      `INSERT INTO company_placement
         (placement_id, type, priority, source_id, last_full_read_at, discovered_by, updated_at)
       VALUES ('p1', 'ats', 1, ?, ?, 'test', 0)`,
    )
    .run(OLD, Date.now() - 7 * DAY);
  prunePoolInBatches(database, known, { chunkRows: 100, budgetMs: 50 });
  return pool.loadSourceLinks(OLD).length;
}

describe('B911: старый список под доской не снимается по «не видели 7 дней»', () => {
  it('очередь включена и доска есть: строка остаётся открытой', () => {
    vi.stubEnv('OPENQAREER_SOURCE_QUEUE', 'on');
    expect(openAfterPrune([OLD, BOARD])).toBe(1);
  });

  it('доски нет: список читается сам, правило прежнее', () => {
    vi.stubEnv('OPENQAREER_SOURCE_QUEUE', 'on');
    expect(openAfterPrune([OLD])).toBe(0);
  });

  it('очередь выключена: правило прежнее', () => {
    vi.stubEnv('OPENQAREER_SOURCE_QUEUE', 'off');
    expect(openAfterPrune([OLD, BOARD])).toBe(0);
  });
});
