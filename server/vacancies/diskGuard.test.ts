import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { freeSpaceCritical } from './diskGuard';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const disk = (diskFreeMb: number) => () => ({
  dbSizeMb: 1,
  walSizeMb: 0,
  diskFreeMb,
  diskFreePct: 50,
  diskLow: false,
});

describe('B878 disk guard', () => {
  it('trips below 8 GB and rereads the disk once a minute', () => {
    const read = vi.fn(disk(9 * 1024));
    let now = 0;
    expect(freeSpaceCritical('/a', read, () => now)).toBe(false);
    read.mockImplementation(disk(7 * 1024));
    expect(freeSpaceCritical('/a', read, () => now)).toBe(false);
    now = 61_000;
    expect(freeSpaceCritical('/a', read, () => now)).toBe(true);
    expect(freeSpaceCritical(':memory:', read)).toBe(false);
  });

  it('refuses only unknown vacancies while the disk is full', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-guard-'));
    let critical = false;
    const store = new SqliteVacancyPoolStore({
      databasePath: join(dir, 'pool.db'),
      diskCritical: () => critical,
    });
    const known = {
      id: 'alpha:1',
      title: 'Engineer',
      company: 'Acme',
      url: 'https://example.com/1',
      publishedAt: new Date().toISOString(),
      provenance: { sourceId: 'alpha', observedAt: new Date().toISOString() },
    };
    store.replaceSourceSlice('alpha', [known as never]);
    expect(store.refusedIntake([known, { ...known, id: 'alpha:2' }] as never).noRoom.size).toBe(0);
    critical = true;
    expect([...store.refusedIntake([known, { ...known, id: 'alpha:2' }] as never).noRoom]).toEqual([
      'alpha:2',
    ]);
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
});
