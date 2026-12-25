import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { SEMANTIC_MATCH_CANDIDATE_LIMIT } from './vacancyPoolQuery';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  for (const store of stores.splice(0)) store.close();
  for (const directory of directories.splice(0))
    rmSync(directory, { recursive: true, force: true });
});

describe('SqliteVacancyPoolStore · semantic match limit (B338)', () => {
  it('reads up to SEMANTIC_MATCH_CANDIDATE_LIMIT rows for a semantic campaign', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'vacancy-pool-store-'));
    directories.push(directory);
    const path = join(directory, 'pool.db');
    new SqliteVacancyPoolStore({ databasePath: path }).close();
    const limits: unknown[] = [];
    const store = new SqliteVacancyPoolStore({
      databasePath: path,
      matchReader: {
        read: (_sql, params) => {
          limits.push(params[params.length - 1]);
          return Promise.resolve([]);
        },
        close: () => undefined,
      },
    });
    stores.push(store);
    await store.queryMatchCandidatesAsync(
      {
        candidateId: 'c1',
        targetRoles: ['VP Engineering'],
        semanticRoleFunctions: ['eng-mgmt'],
        confirmedSkills: [],
        confirmedFacts: [],
      },
      { nowMs: Date.parse('2026-09-02T10:00:00.000Z') },
    );
    expect(limits).toEqual([SEMANTIC_MATCH_CANDIDATE_LIMIT]);
    expect(SEMANTIC_MATCH_CANDIDATE_LIMIT).toBeGreaterThanOrEqual(3000);
  });

  it('B878: without the remote preference it walks the shared freshness index', () => {
    const directory = mkdtempSync(join(tmpdir(), 'vacancy-pool-store-'));
    directories.push(directory);
    const path = join(directory, 'pool.db');
    const store = new SqliteVacancyPoolStore({ databasePath: path });
    stores.push(store);
    const db = new DatabaseSync(path);
    const add = db.prepare(
      `INSERT INTO vacancy_pool_index (id, source_id, published_ms, observed_ms, is_active, url, search_text, expired)
       VALUES (?, 's', ?, ?, ?, 'https://x', ?, ?)`,
    );
    const input = db.prepare('INSERT INTO vacancy_cluster_input (id, cluster_json) VALUES (?, ?)');
    const record = db.prepare("INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload) VALUES (?, 's', '', '', '{}')");
    const now = Date.parse('2026-09-02T10:00:00.000Z');
    // Одна дата у трёх записей: внутри неё порядок по id, как при прежнем индексе.
    const rows: [string, number, number, string, number][] = [
      ['c', now - 1_000, 1, 'плотник', 0],
      ['a', now - 1_000, 1, 'плотник', 0],
      ['b', now - 1_000, 1, 'плотник', 0],
      ['newest', now, 1, 'плотник', 0],
      ['inactive', now, 0, 'плотник', 0],
      ['expired', now, 1, 'плотник', 1],
    ];
    for (const [id, ms, active, text, expired] of rows) {
      add.run(id, ms, ms, active, text, expired);
      record.run(id);
      input.run(id, JSON.stringify({ id, title: text, publishedAt: '2026-09-02', provenance: { sourceId: 's' } }));
    }
    const names = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'vacancy_pool_index'")
      .all()
      .map((row) => row.name);
    db.close();
    const found = store.queryMatchCandidates(
      { candidateId: 'c1', targetRoles: ['плотник'], confirmedSkills: [], confirmedFacts: [] },
      { nowMs: now, limit: 3 },
    );
    expect(found.map((row) => row.id)).toEqual(['newest', 'a', 'b']);
    expect(names).toContain('vacancy_pool_index_fresh');
    expect(names).not.toContain('vacancy_pool_match_recent');
  });
});
