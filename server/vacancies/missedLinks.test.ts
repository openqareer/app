import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readWorkerStats } from '../data/readInWorker';
import { MISSED_AGAIN_AFTER_MS, missedStore, type MissedStore } from './freehire/missedStore';
import { withMissedLinks, type MissedLinksPool } from './missedLinks';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

const SOURCE = 'src-fh-mycareersfuture';
const OTHER = 'src-fh-jobtechdev';
const AT = '2026-12-30T00:00:00.000Z';

function vacancy(sourceId: string, key: string): UnifiedVacancy {
  const url = `https://example.com/${sourceId}/${key}`;
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `${sourceId}:${key}`,
    title: 'Engineer',
    company: 'Example',
    description: 'Go',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      externalId: key,
      sourceUrl: url,
      observedAt: AT,
    },
    publishedAt: AT,
    status: 'active',
  };
}

const id = (key: string) => `${SOURCE}:${key}`;
const keys = Array.from({ length: 12 }, (_, i) => String(i).padStart(2, '0'));

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
});

function filled(): SqliteVacancyPoolStore {
  const dir = mkdtempSync(join(tmpdir(), 'oq-missed-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(dir, 'main.db') });
  closers.push(
    () => rmSync(dir, { recursive: true, force: true }),
    () => pool.close(),
  );
  pool.replaceSourceSlice(
    SOURCE,
    keys.map((key) => vacancy(SOURCE, key)),
  );
  pool.replaceSourceSlice(OTHER, [vacancy(OTHER, '00')]);
  pool.markExpired([id('11')], AT);
  return pool;
}

const walk = (
  pool: MissedLinksPool,
  store: MissedStore,
  startedMs: number,
  seen: ReadonlySet<string>,
  chunk?: number,
) =>
  withMissedLinks(pool, SOURCE, seen, (links) => store.finishWalk(startedMs, links, seen), chunk);

const sorted = (store: MissedStore) => [...store.due()].sort((a, b) => a.id.localeCompare(b.id));

describe('пометки «не увидели» без чтения списка на главном потоке', () => {
  it('те же пометки, что у чтения списка одним вызовом', async () => {
    const pool = filled();
    const seen = new Set(['00', '03', '07'].map(id));
    const before = missedStore();
    const after = missedStore();
    for (const startedMs of [0, MISSED_AGAIN_AFTER_MS]) {
      const expected = before.finishWalk(startedMs, pool.loadSourceLinks(SOURCE), seen);
      expect(await walk(pool, after, startedMs, seen, 3)).toEqual(expected);
    }
    expect(sorted(after)).toEqual(sorted(before));
    expect(sorted(after)).toHaveLength(8);
  });

  it('список читается в потоке чтения, а проверка уступает поток между частями', async () => {
    const pool = filled();
    const started = readWorkerStats().started;
    let turns = 0;
    let running = true;
    const tick = (): void => {
      turns += 1;
      if (running) setImmediate(tick);
    };
    setImmediate(tick);
    const sizes: number[] = [];
    const at: number[] = [];
    await walk(
      {
        loadSourceLinks: () => {
          throw new Error('синхронное чтение всего списка');
        },
        loadSourceLinksAsync: (source) => pool.loadSourceLinksAsync(source),
        liveAmong: (source, ids) => {
          sizes.push(ids.length);
          at.push(turns);
          return pool.liveAmong(source, ids);
        },
      },
      {
        ...missedStore(),
        finishWalk: (...args) => {
          at.push(turns);
          return missedStore().finishWalk(...args);
        },
      },
      0,
      new Set(),
      4,
    );
    running = false;
    expect(readWorkerStats().started).toBe(started + 1);
    // Три части по 4 из 11 живых, затем одна мгновенная сверка целиком.
    expect(sizes).toEqual([4, 4, 3, 11]);
    // Между частями цикл событий делает оборот; между сверкой целиком и пометкой — нет.
    const [first, second, third, check, marked] = at as [number, number, number, number, number];
    expect(second).toBeGreaterThan(first);
    expect(third).toBeGreaterThan(second);
    expect(check).toBeGreaterThan(third);
    expect(marked).toBe(check);
  });

  it('снятая и добавленная между частями пометок не получают', async () => {
    const pool = filled();
    const store = missedStore();
    let calls = 0;
    const changing: MissedLinksPool = {
      loadSourceLinks: (source) => pool.loadSourceLinks(source),
      loadSourceLinksAsync: async (source) => {
        const links = await pool.loadSourceLinksAsync(source);
        pool.markExpired([id('10')], AT);
        pool.mergeSourceSlice(SOURCE, [vacancy(SOURCE, 'late')]);
        return links;
      },
      liveAmong: (source, ids) => {
        const live = pool.liveAmong(source, ids);
        // Снята после того, как её часть уже проверена.
        calls += 1;
        if (calls === 2) pool.markExpired([id('00')], AT);
        return live;
      },
    };
    await walk(changing, store, 0, new Set(), 4);
    expect(await walk(changing, store, MISSED_AGAIN_AFTER_MS, new Set(), 4)).toEqual({
      once: 1,
      due: 9,
    });
    expect(store.due().map((link) => link.id)).not.toContain(id('00'));
    expect(store.due().map((link) => link.id)).not.toContain(id('10'));
  });
});
