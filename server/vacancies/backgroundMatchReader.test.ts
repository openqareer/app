import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MatchedPoolSnapshots } from './matchedPoolSnapshot';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { VacancyMatchReader, type ReadIntent, type ReadTag } from './vacancyMatchReader';

vi.mock('node:child_process', async (importOriginal) => {
  const original = await importOriginal<typeof import('node:child_process')>();
  return { ...original, spawn: vi.fn(original.spawn) };
});

const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).reverse().forEach((close) => close()));

function databasePath(): string {
  const directory = mkdtempSync(join(tmpdir(), 'background-reader-'));
  cleanup.push(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, 'pool.db');
  const db = new DatabaseSync(path);
  db.exec('CREATE TABLE sample (value TEXT)');
  db.close();
  return path;
}

function fakeReader(hangs = false) {
  const tags: (ReadTag | undefined)[] = [];
  return {
    tags,
    read: vi.fn((_sql: string, _params: SQLInputValue[], tag?: ReadTag) => {
      tags.push(tag);
      return hangs ? new Promise<never>(() => undefined) : Promise.resolve([]);
    }),
    close: vi.fn(),
  };
}

function storeWith(screen = fakeReader(), background = fakeReader()) {
  const path = join(mkdtempSync(join(tmpdir(), 'background-store-')), 'pool.db');
  new SqliteVacancyPoolStore({ databasePath: path }).close();
  const store = new SqliteVacancyPoolStore({
    databasePath: path,
    matchReader: screen,
    backgroundMatchReader: background,
  });
  cleanup.push(() => rmSync(join(path, '..'), { recursive: true, force: true }));
  cleanup.push(() => store.close());
  return { store, screen, background };
}

const PROFILE = {
  candidateId: 'c1',
  targetRoles: ['VP Engineering'],
  semanticRoleFunctions: ['eng-mgmt' as const],
  confirmedSkills: [],
  confirmedFacts: [],
};
const BACKGROUND: ReadIntent = { background: true, kind: 'main' };
const SCREEN: ReadIntent = { background: false, kind: 'role' };

describe('a background build reads through its own reader', () => {
  it('a screen read of another key returns while the background read hangs', async () => {
    const { store, screen, background } = storeWith(fakeReader(), fakeReader(true));
    void store.queryMatchCandidatesAsync(PROFILE, { intent: BACKGROUND });

    await expect(store.queryMatchCandidatesAsync(PROFILE, { intent: SCREEN })).resolves.toEqual([]);

    expect(background.tags).toEqual([{ kind: 'main', background: true, path: 'semantic' }]);
    expect(screen.tags).toEqual([{ kind: 'role', background: false, path: 'semantic' }]);
  });

  it('the read of cluster siblings follows the same flag', async () => {
    const { store, screen, background } = storeWith();

    await store.clusterSiblingsAsync(['seed'], BACKGROUND);

    expect(background.tags).toEqual([{ kind: 'siblings', background: true }]);
    expect(screen.read).not.toHaveBeenCalled();
  });

  it('closing the store closes both readers', async () => {
    const { store, screen, background } = storeWith();
    await store.clusterSiblingsAsync(['seed'], BACKGROUND);
    await store.clusterSiblingsAsync(['seed'], SCREEN);

    store.close();

    expect(screen.close).toHaveBeenCalled();
    expect(background.close).toHaveBeenCalled();
  });
});

describe('the reader processes of a store', () => {
  it('starts exactly one for background builds, and only when one reads', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'background-one-')), 'pool.db');
    const store = new SqliteVacancyPoolStore({ databasePath: path });
    cleanup.push(() => rmSync(join(path, '..'), { recursive: true, force: true }));
    cleanup.push(() => store.close());
    vi.mocked(spawn).mockClear();

    await store.clusterSiblingsAsync(['seed'], SCREEN);
    expect(spawn).toHaveBeenCalledTimes(1);
    await Promise.all(
      Array.from({ length: 6 }, () => store.clusterSiblingsAsync(['seed'], BACKGROUND)),
    );
    await store.clusterSiblingsAsync(['seed'], BACKGROUND);

    expect(spawn).toHaveBeenCalledTimes(2);
  });
});

describe('what a snapshot build tells its compute', () => {
  const run = async (options: Parameters<MatchedPoolSnapshots['readAsync']>[3]) => {
    const compute = vi.fn(async (_intent: ReadIntent) => []);
    await new MatchedPoolSnapshots().readAsync('c1', 'key', compute, options);
    return compute.mock.calls[0]![0];
  };

  it('a screen that waits is not background', async () => {
    expect(await run({})).toEqual({ background: false, kind: 'main' });
    expect(await run({ lane: 'role', waitMs: 100 })).toEqual({ background: false, kind: 'role' });
  });

  it('the pass, the list warmer and the role warmer are background', async () => {
    expect(await run({ awaitRebuild: true })).toEqual({ background: true, kind: 'main' });
    expect(await run({ background: true, lane: 'role' })).toEqual({
      background: true,
      kind: 'role',
    });
  });

  it('a rebuild behind an old snapshot is background: nobody waits for it', async () => {
    let now = 0;
    const snapshots = new MatchedPoolSnapshots({ clock: () => now });
    const compute = vi.fn(async (_intent: ReadIntent) => []);
    await snapshots.readAsync('c1', 'key', compute);
    now = 11 * 60_000;

    await snapshots.readAsync('c1', 'key', compute);
    await vi.waitFor(() => expect(compute).toHaveBeenCalledTimes(2));

    expect(compute.mock.calls[1]![0]).toEqual({ background: true, kind: 'main' });
  });
});

describe('VacancyMatchReader', () => {
  it('logs a slow read without its parameters or its text', async () => {
    const log = vi.fn();
    const reader = new VacancyMatchReader(databasePath(), 5_000, 8, undefined, {
      slowReadMs: 0,
      log,
    });
    cleanup.push(() => reader.close());

    await reader.read('SELECT ? AS payload', ['private-parameter'], {
      kind: 'role',
      background: true,
      path: 'legacy',
    });

    expect(log).toHaveBeenCalledTimes(1);
    const entry = log.mock.calls[0]![0] as Record<string, unknown>;
    expect(Object.keys(entry).sort()).toEqual(
      ['background', 'event', 'fsRead', 'kind', 'path', 'queueMs', 'rows', 'sqlMs'].sort(),
    );
    expect(entry).toMatchObject({ event: 'vacancy-match-read', kind: 'role', rows: 1 });
    expect(JSON.stringify(entry)).not.toMatch(/private-parameter|SELECT/);
  });

  it('a fast read is not logged', async () => {
    const log = vi.fn();
    const reader = new VacancyMatchReader(databasePath(), 5_000, 8, undefined, { log });
    cleanup.push(() => reader.close());

    await reader.read('SELECT 1 AS payload', [], { kind: 'main', background: false });

    expect(log).not.toHaveBeenCalled();
  });

  it('stops its process after the idle time and starts it again on the next read', async () => {
    const reader = new VacancyMatchReader(databasePath(), 5_000, 8, undefined, { idleMs: 50 });
    cleanup.push(() => reader.close());
    await reader.read('SELECT 1 AS payload', []);
    expect(reader.running).toBe(true);

    await vi.waitFor(() => expect(reader.running).toBe(false));

    await expect(reader.read('SELECT 2 AS payload', [])).resolves.toEqual([{ payload: 2 }]);
  });
});
