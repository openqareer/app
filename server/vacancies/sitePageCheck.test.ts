import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HostPace } from './hostPace';
import { runSitePageCheck, siteChecksPerTick } from './sitePageCheck';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const NOW = Date.parse('2026-12-25T10:00:00Z');
const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((done) => done()));

interface Row {
  readonly id: string;
  readonly source?: string;
  readonly url?: string;
  /** Дней с публикации и с последнего «видели». */
  readonly age?: number;
  readonly unseen?: number;
}

function pool(rows: readonly Row[]) {
  const directory = mkdtempSync(join(tmpdir(), 'site-check-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  const database: DatabaseSync = store.transactionDatabase();
  cleanup.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const insert = database.prepare(
    `INSERT INTO vacancy_pool_index
       (id, source_id, published_ms, observed_ms, is_active, url, search_text, expired)
     VALUES (?, ?, ?, ?, 1, ?, '', 0)`,
  );
  for (const row of rows) {
    insert.run(
      row.id,
      row.source ?? 'src-company-site-acme',
      NOW - (row.age ?? 5) * DAY,
      NOW - (row.unseen ?? 2) * DAY,
      row.url ?? `https://careers.example.com/jobs/${row.id}`,
    );
  }
  return database;
}

function run(database: DatabaseSync, status: (url: string) => number, at = NOW, limit = 300) {
  const retire = vi.fn();
  const markSeen = vi.fn();
  const probe = vi.fn(async (url: string) => ({ status: status(url) }));
  const report = runSitePageCheck({ database, probe, markSeen, retire, now: () => at }, limit);
  return { report, probe, retire, markSeen };
}

describe('обход страниц сайтов компаний (B911)', () => {
  it('сначала старые давно невиденные, потом осиротевшие старые, потом видимые людям', async () => {
    const database = pool([
      { id: 'rest' },
      { id: 'seen-by-people' },
      { id: 'orphan', source: 'src-company-site-gone', age: 40 },
      { id: 'stale', age: 40, unseen: 40 },
      { id: 'board', source: 'ats-greenhouse-acme', age: 40, unseen: 40 },
    ]);
    database
      .prepare('INSERT INTO vacancy_source_state (source_id) VALUES (?)')
      .run('src-company-site-acme');
    const first = run(database, () => 200, NOW, 1);
    await first.report;
    const second = run(database, () => 200, NOW, 1);
    await second.report;
    database.exec(
      `INSERT INTO selection_liveness (vacancy_id, rank, requested_ms) VALUES ('seen-by-people', 1, 1)`,
    );
    const rest = run(database, () => 200);
    await rest.report;
    const asked = [first, second, rest].flatMap(({ probe }) =>
      probe.mock.calls.map(([url]) => url.split('/').at(-1)),
    );
    expect(asked).toEqual(['stale', 'orphan', 'seen-by-people', 'rest']);
  });

  it('снимает второй «нет» не раньше часа; 429 и переход не снимают', async () => {
    const database = pool([{ id: 'closed' }, { id: 'refused' }]);
    const status = (url: string) => (url.endsWith('closed') ? 404 : 429);
    const first = run(database, status);
    expect(await first.report).toMatchObject({ goneOnce: 1, gone: 0, unknown: 1 });
    const soon = run(database, status, NOW + HOUR / 2);
    await soon.report;
    expect(soon.retire).not.toHaveBeenCalled();
    const later = run(database, status, NOW + 2 * HOUR);
    expect(await later.report).toMatchObject({ gone: 1 });
    expect(later.retire.mock.calls[0]![0]).toMatchObject([{ id: 'closed' }]);
  });

  it('у источника «закрыты» почти все — снятие по нему стоит и названо в отчёте', async () => {
    const database = pool(Array.from({ length: 12 }, (_, index) => ({ id: `n${index}` })));
    await run(database, () => 404).report;
    const later = run(database, () => 404, NOW + 2 * HOUR);
    expect(await later.report).toMatchObject({ gone: 0, heldSources: ['src-company-site-acme'] });
    expect(later.retire).not.toHaveBeenCalled();
  });

  it('число за такт задаётся переменной, 0 выключает', async () => {
    expect(siteChecksPerTick({})).toBe(300);
    expect(siteChecksPerTick({ OPENQAREER_PAGE_CHECK_PER_TICK: '650' })).toBe(650);
    const off = run(pool([{ id: 'a' }]), () => 200, NOW, 0);
    expect(await off.report).toBeUndefined();
    expect(off.probe).not.toHaveBeenCalled();
  });
});

describe('темп на хост (B911)', () => {
  it('один запрос в 2 с на хост; 429 с Retry-After ставит хост на паузу', async () => {
    let now = NOW;
    const starts: Array<[string, number]> = [];
    const pace = new HostPace({
      now: () => now,
      sleep: async (ms) => {
        now += ms;
      },
      fetchImpl: (async (input: string) => {
        starts.push([new URL(input).host, now - NOW]);
        return input.endsWith('busy')
          ? new Response(null, { status: 429, headers: { 'retry-after': '1200' } })
          : new Response(null, { status: 200 });
      }) as unknown as typeof fetch,
    });
    await pace.fetch('https://boards.example.com/a');
    await pace.fetch('https://boards.example.com/b');
    await pace.fetch('https://other.example.com/busy');
    expect(starts).toEqual([
      ['boards.example.com', 0],
      ['boards.example.com', 2_000],
      ['other.example.com', 2_000],
    ]);
    await expect(pace.fetch('https://other.example.com/c')).rejects.toThrow('host_paused');
    expect(pace.paused('other.example.com')).toBe(true);
    now += 1_201_000;
    expect(pace.paused('other.example.com')).toBe(false);
  });
});
