import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { loadPublicSalaryIndex, loadPublicSalarySnapshot } from '../routes/salaryMarketRoutes';
import { runWebRefresh } from '../webRefresh/runWebRefresh';
import type { WebRefreshPart } from '../webRefresh/refreshParts';
import {
  cachedPublicSalaryIndex,
  readPublicSalarySnapshots,
  resetPublicSalaryCache,
  setPublicSalaryCache,
  toPublicSnapshot,
} from './publicSalaryCache';
import { computeSalaryMarketSnapshots, writeSalaryMarketSnapshots } from './salaryMarketSnapshot';

let dir = '';
afterEach(() => {
  resetPublicSalaryCache();
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = '';
});

function seeded(): string {
  dir = mkdtempSync(join(tmpdir(), 'oq-salary-cache-'));
  const path = join(dir, 'db.sqlite');
  const db = new DatabaseSync(path);
  db.exec('CREATE TABLE vacancy_clusters (id TEXT PRIMARY KEY, cluster_json TEXT)');
  db.exec(
    'CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, role_slug TEXT, role_label TEXT, skills_json TEXT, published_ms INTEGER, status TEXT, title TEXT, location TEXT, is_remote INTEGER NOT NULL DEFAULT 0)',
  );
  const now = Date.parse('2026-10-23T00:00:00Z');
  db.prepare(
    'INSERT INTO catalog_entries (cluster_id, role_slug, role_label, skills_json, published_ms, status, title) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run('a', 'developer', 'Developer', '["SQL"]', now, 'active', 'Developer');
  writeSalaryMarketSnapshots(db, computeSalaryMarketSnapshots(db, new Date(now)));
  db.close();
  return path;
}

describe('срезы зарплат в памяти для /salaries/:role (прод 10.12)', () => {
  it('поток отдаёт индекс и срезы без срезов стран, страница берёт их без базы', async () => {
    const path = seeded();
    const parts: WebRefreshPart[] = [];
    await runWebRefresh({ path, job: 'salary', sitemapSeen: null }, (part) => parts.push(part), {
      workerFile: join(tmpdir(), 'no-such-worker.mjs'),
    });
    const index = parts.find((part) => part.kind === 'salary-index');
    const snapshots = parts.filter((part) => part.kind === 'salary-snapshot');
    expect(snapshots).toHaveLength(1);
    const role = snapshots[0]!.role;
    expect('countrySlices' in snapshots[0]!.snapshot).toBe(false);
    expect(parts.at(-1)?.kind).toBe('salary-done');

    setPublicSalaryCache(
      new Map(snapshots.map((part) => [part.role, part.snapshot])),
      index?.kind === 'salary-index' ? index.index : [],
    );
    rmSync(path); // базы больше нет: ответ идёт из памяти
    expect(loadPublicSalarySnapshot(path, role)?.role).toBe(role);
    expect(loadPublicSalaryIndex(path)).toEqual(cachedPublicSalaryIndex());
  });

  it('роли нет в памяти — прежнее чтение из базы; пустая выборка памяти не стирает', () => {
    const path = seeded();
    setPublicSalaryCache(new Map(), []);
    const role = [
      ...readPublicSalarySnapshots(new DatabaseSync(path, { readOnly: true })).keys(),
    ][0]!;
    expect(loadPublicSalarySnapshot(path, role)?.role).toBe(role);
    expect(loadPublicSalarySnapshot(path, 'unknown-role')).toBeNull();
  });

  it('toPublicSnapshot убирает срезы стран и не трогает остальное', () => {
    const shown = toPublicSnapshot({ role: 'x', countrySlices: [] } as never);
    expect(shown).toEqual({ role: 'x' });
  });
});
