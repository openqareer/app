import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { vacancyFitFingerprint } from '../domain/vacancyFit';
import { readVacancyFitTarget } from '../routes/vacancyFitContext';
import { matchPayload, parseMatchPayload } from './matchRowTable';
import { runRemoteScopeBackfillBatch } from './remoteScopeBackfill';

function vacancy(id: string, location: string, isRemote: boolean, description = '') {
  return {
    id,
    fingerprint: id,
    title: 'Infrastructure Manager',
    company: 'TIDI Products, LLC',
    location,
    isRemote,
    description,
    requiredSkills: [],
    url: `https://example.test/${id}`,
    provenance: { sourceId: 'src-indeed', observedAt: '2026-11-01T00:00:00.000Z' },
    publishedAt: '2026-11-01T00:00:00.000Z',
    status: 'active',
  };
}

function seeded(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL); CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB);
    CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, is_remote INTEGER, expired INTEGER NOT NULL);
    CREATE TABLE vacancy_cluster_input (id TEXT PRIMARY KEY, cluster_json TEXT NOT NULL); CREATE TABLE vacancy_match_row (id TEXT PRIMARY KEY, pack TEXT NOT NULL);
  `);
  const rows = [
    vacancy('tidi', 'Remote', true, 'This role can work remotely anywhere in the US.'),
    vacancy('office', 'Berlin', false),
    vacancy('moscow', 'Москва', true),
    vacancy('expired', 'Remote', true),
  ];
  for (const row of rows) {
    database
      .prepare('INSERT INTO vacancy_pool (id, payload) VALUES (?, ?)')
      .run(row.id, JSON.stringify(row));
    database
      .prepare('INSERT INTO vacancy_pool_index VALUES (?, ?, ?)')
      .run(row.id, row.isRemote ? 1 : 0, row.id === 'expired' ? 1 : 0);
    database
      .prepare('INSERT INTO vacancy_cluster_input VALUES (?, ?)')
      .run(row.id, JSON.stringify({ id: row.id, location: row.location }));
  }
  return database;
}

const projectionOf = (database: DatabaseSync, id: string) => {
  const { payload } = database.prepare(`SELECT ${matchPayload('?1')} AS payload`).get(id) as {
    payload: string;
  };
  return parseMatchPayload(payload) as { remoteScope?: string };
};
const scopeOf = (database: DatabaseSync, id: string) => projectionOf(database, id).remoteScope;

describe('remote scope backfill', () => {
  it('rewrites only live remote projections, in batches, and then stops', () => {
    const database = seeded();
    expect(runRemoteScopeBackfillBatch(database, 1)).toEqual({
      scanned: 1,
      updated: 1,
      completed: false,
    });
    expect(runRemoteScopeBackfillBatch(database, 1)).toEqual({
      scanned: 1,
      updated: 1,
      completed: false,
    });
    expect(runRemoteScopeBackfillBatch(database, 1).completed).toBe(true);
    expect(scopeOf(database, 'tidi')).toBe('US');
    expect(scopeOf(database, 'moscow')).toBe('RU');
    expect(scopeOf(database, 'office')).toBeUndefined();
    expect(scopeOf(database, 'expired')).toBeUndefined();
    expect(runRemoteScopeBackfillBatch(database, 1)).toEqual({
      scanned: 0,
      updated: 0,
      completed: true,
    });
  });

  it('rewrites a stored scope only when the rules now read it differently', () => {
    const database = seeded();
    // v1 read «Remote» + «anywhere in the US» right, and «Москва» as worldwide wrongly.
    database
      .prepare('UPDATE vacancy_cluster_input SET cluster_json = ? WHERE id = ?')
      .run(JSON.stringify({ id: 'tidi', location: 'Remote', remoteScope: 'US' }), 'tidi');
    database
      .prepare('UPDATE vacancy_cluster_input SET cluster_json = ? WHERE id = ?')
      .run(JSON.stringify({ id: 'moscow', location: 'Москва', remoteScope: 'global' }), 'moscow');
    expect(runRemoteScopeBackfillBatch(database, 10)).toEqual({
      scanned: 2,
      updated: 1,
      completed: false,
    });
    expect(scopeOf(database, 'tidi')).toBe('US');
    expect(scopeOf(database, 'moscow')).toBe('RU');
  });

  it('B794: writes the scope alone and leaves the percent key as it was', () => {
    const database = seeded();
    const stored = {
      id: 'tidi',
      location: 'Remote',
      isRemote: true,
      canonicalTitle: 'Old title',
      remoteScope: 'global',
    };
    database
      .prepare('UPDATE vacancy_cluster_input SET cluster_json = ? WHERE id = ?')
      .run(JSON.stringify(stored), 'tidi');
    const read = (table: string, column: string) =>
      (
        database.prepare(`SELECT ${column} AS value FROM ${table} WHERE id = 'tidi'`).get() as {
          value: string;
        }
      ).value;
    const fitKey = () => {
      const target = readVacancyFitTarget(
        {
          multiSourceEngine: {
            getActiveCluster: () => projectionOf(database, 'tidi'),
            getVacancy: () => JSON.parse(read('vacancy_pool', 'payload')),
          },
        } as never,
        'tidi',
      )!;
      const unknown = { status: 'unknown', reason: '' } as const;
      return vacancyFitFingerprint({
        candidateId: 'c',
        vacancyId: target.vacancyId,
        description: target.description,
        requirements: [],
        facts: [],
        gates: {
          role: unknown,
          level: unknown,
          region: { ...unknown, reason: target.location ?? '' },
          workFormat: { ...unknown, reason: String(target.isRemote) },
          workAuthorization: unknown,
        },
      });
    };
    const [payload, key] = [read('vacancy_pool', 'payload'), fitKey()];
    expect(runRemoteScopeBackfillBatch(database, 10).updated).toBeGreaterThan(0);
    expect(projectionOf(database, 'tidi')).toEqual({
      ...stored,
      remoteScope: 'US',
    });
    expect(read('vacancy_pool', 'payload')).toBe(payload);
    expect(fitKey()).toEqual(key);
  });
});
