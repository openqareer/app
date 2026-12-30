import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HostPace } from './hostPace';
import { SELECTION_LIVENESS_TABLE } from './selectionLiveness';
import { runSitePageCheck, siteChecksPerTick } from './sitePageCheck';
import { buildSitePageQueue, prepareSitePageQueue } from './sitePageQueue';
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
  /** Строка индекса без записи в `vacancy_pool`. */
  readonly bare?: boolean;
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
  const record = database.prepare(
    `INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload)
     VALUES (?, ?, '', '', '{}')`,
  );
  for (const row of rows) {
    if (!row.bare) record.run(row.id, row.source ?? 'src-company-site-acme');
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

/** Ответ пробы: код или адрес перехода. */
type Status = (url: string) => number | string;

function run(database: DatabaseSync, status: Status, at = NOW, limit = 300) {
  const retire = vi.fn();
  const markSeen = vi.fn();
  const probe = vi.fn(async (url: string) => {
    const answer = status(url);
    return typeof answer === 'number' ? { status: answer } : { status: 301, location: answer };
  });
  const report = runSitePageCheck({ database, probe, markSeen, retire, now: () => at }, limit);
  return { report, probe, retire, markSeen };
}

describe('обход страниц сайтов компаний (B911)', () => {
  it('порядок: старые давно невиденные, без записи, осиротевшие в подборках, прочие', async () => {
    const database = pool([
      { id: 'rest' },
      { id: 'seen-by-people', source: 'src-company-site-gone' },
      { id: 'orphan', source: 'src-company-site-gone', unseen: 9 },
      { id: 'stale', age: 40, unseen: 40 },
      { id: 'no-record', bare: true },
      { id: 'board', source: 'ats-greenhouse-acme', age: 40, unseen: 40 },
    ]);
    database
      .prepare('INSERT INTO vacancy_source_state (source_id) VALUES (?)')
      .run('src-company-site-acme');
    database.exec(SELECTION_LIVENESS_TABLE);
    database.exec(
      `INSERT INTO selection_liveness (vacancy_id, rank, requested_ms) VALUES ('seen-by-people', 1, 1)`,
    );
    const asked: string[] = [];
    for (let tick = 0; tick < 5; tick += 1) {
      const one = run(database, () => 200, NOW, 1);
      await one.report;
      asked.push(...one.probe.mock.calls.map(([url]) => url.split('/').at(-1)!));
    }
    expect(asked).toEqual(['stale', 'no-record', 'seen-by-people', 'orphan', 'rest']);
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

  const dead = () => Array.from({ length: 12 }, (_, index) => ({ id: `n${index}` }));
  const held = { gone: 0, heldSources: ['src-company-site-acme'] };

  it('«закрыты» почти все — удержана; третий «нет» через сутки снимает, если хост отвечает', async () => {
    const database = pool(dead());
    const status = (url: string) => (url.endsWith('.com/') ? 200 : 404);
    await run(database, status).report;
    const second = run(database, status, NOW + 2 * HOUR);
    expect(await second.report).toMatchObject({ ...held, held: 12 });
    const soon = run(database, status, NOW + 4 * HOUR);
    await soon.report;
    expect(soon.probe).not.toHaveBeenCalled();
    const third = run(database, status, NOW + 25 * HOUR);
    expect(await third.report).toMatchObject({ gone: 12, held: 0 });
    expect(third.retire.mock.calls[0]![0]).toHaveLength(12);
  });

  it('мёртвый целиком сайт остаётся удержанным и называется в отчёте', async () => {
    const database = pool(dead());
    for (const at of [NOW, NOW + 2 * HOUR]) await run(database, () => 404, at).report;
    const third = run(database, () => 404, NOW + 25 * HOUR);
    expect(await third.report).toMatchObject({
      ...held,
      deadSources: ['src-company-site-acme'],
    });
    expect(third.retire).not.toHaveBeenCalled();
  });

  it('мёртвый сайт после первых суток спрашивается раз в сутки', async () => {
    const database = pool(dead());
    for (const at of [NOW, NOW + 2 * HOUR, NOW + 25 * HOUR]) {
      await run(database, () => 404, at).report;
    }
    const sameDay = run(database, () => 404, NOW + 30 * HOUR);
    await sameDay.report;
    expect(sameDay.probe).not.toHaveBeenCalled();
  });

  it.each([
    ['https://www.careers.example.com/de', 12],
    ['https://de.careers.example.com/', 12],
    ['/en', 12],
    ['https://parking.example.net/', 0],
  ])('главная переводит на %s — снято %i', async (location, gone) => {
    const database = pool(dead());
    const status: Status = (url) => (url.endsWith('.com/') ? location : 404);
    for (const at of [NOW, NOW + 2 * HOUR]) await run(database, status, at).report;
    const third = run(database, status, NOW + 25 * HOUR);
    expect(await third.report).toMatchObject({ gone });
  });

  it('повторы старшего класса не загораживают неспрошенные младшего', async () => {
    const database = pool([
      { id: 'orphan1', source: 'src-company-site-gone' },
      { id: 'orphan2', source: 'src-company-site-gone' },
      { id: 'listed' },
    ]);
    database
      .prepare('INSERT INTO vacancy_source_state (source_id) VALUES (?)')
      .run('src-company-site-acme');
    await run(database, () => 200, NOW, 2).report;
    const later = run(database, () => 200, NOW + 4 * 24 * HOUR, 2);
    await later.report;
    expect(later.probe.mock.calls.map(([url]) => url.split('/').at(-1))).toContain('listed');
  });

  it('снятая и снова открытая в базе спрашивается заново', async () => {
    const database = pool([{ id: 'back' }]);
    for (const at of [NOW, NOW + 2 * HOUR]) await run(database, () => 404, at).report;
    // Заново открытую возвращает суточная сборка.
    const rebuilt = run(database, () => 200, NOW + 25 * HOUR);
    expect(await rebuilt.report).toMatchObject({ asked: 1, open: 1 });
  });

  it('виденные после сборки не занимают места такта: берутся следующие', async () => {
    const database = pool(
      Array.from({ length: 700 }, (_, index) => ({ id: `v${index}`, unseen: 800 - index })),
    );
    prepareSitePageQueue(database);
    await buildSitePageQueue(database, NOW);
    database.exec(
      `UPDATE vacancy_pool_index SET observed_ms = ${NOW}
        WHERE CAST(substr(id, 2) AS INTEGER) < 300`,
    );
    database.exec(`UPDATE vacancy_pool_index SET expired = 1 WHERE id = 'v300'`);
    const probe = vi.fn(async () => ({ status: 200 }));
    const deps = { database, probe, markSeen: vi.fn(), retire: vi.fn(), now: () => NOW };
    const report = await runSitePageCheck(deps, 300);
    expect(report).toMatchObject({ asked: 300 });
    const removed = database.prepare(`SELECT verdict FROM site_page_check WHERE id = 'v300'`).get();
    expect(removed).toMatchObject({ verdict: 'removed' });
  });

  it('хост на паузе пропускается при наборе, непубличный адрес записан как «не ответила»', async () => {
    const database = pool([
      { id: 'paused', url: 'https://busy.example.com/1', age: 40, unseen: 40 },
      { id: 'local', url: 'http://localhost/1' },
      { id: 'fine' },
    ]);
    const probe = vi.fn(async () => ({ status: 200 }));
    const pace = { paused: () => false, pausedHosts: () => ['busy.example.com'], refusals: 0 };
    const report = await runSitePageCheck(
      {
        database,
        probe,
        pace: pace as unknown as HostPace,
        markSeen: vi.fn(),
        retire: vi.fn(),
        now: () => NOW,
      },
      2,
    );
    expect(report).toMatchObject({ asked: 2, open: 1, unknown: 1 });
    expect(probe.mock.calls).toHaveLength(1);
  });

  it('число за такт задаётся переменной, 0 выключает', async () => {
    expect(siteChecksPerTick({})).toBe(300);
    expect(siteChecksPerTick({ OPENQAREER_PAGE_CHECK_PER_TICK: '650' })).toBe(650);
    const off = run(pool([{ id: 'a' }]), () => 200, NOW, 0);
    expect(await off.report).toBeUndefined();
    expect(off.probe).not.toHaveBeenCalled();
  });
});

describe('B985: надпись «закрыто» на сайтах компаний', () => {
  it('журнал называет снятые и оставленные на площадках с надписью', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const role = (n: number) => `https://careers.example.com/job/Town-Role/146687833${n}/`;
    const database = pool([
      { id: 'closed', url: role(1) },
      { id: 'open', url: role(2) },
      { id: 'other' },
    ]);
    const status = (url: string) => (url === role(2) ? 200 : 404);
    await run(database, status).report;
    await run(database, status, NOW + 2 * HOUR).report;

    const lines = info.mock.calls.map(([line]) => JSON.parse(String(line)));
    expect(lines.filter((line) => line.event === 'page_removal_tally')).toEqual([
      { event: 'page_removal_tally', path: 'closed_text', via: 'site_page', removed: 1, kept: 0 },
    ]);
    info.mockRestore();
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

  const many = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ id: `q${index}`, unseen: 900 - index }));
  const changesIn = (database: DatabaseSync) =>
    Number((database.prepare('SELECT total_changes() AS n').get() as { n: number }).n);

  it('после перезапуска очередь моложе суток не собирается, такт сразу спрашивает', async () => {
    const database = pool(many(3));
    await run(database, () => 200, NOW, 1).report;
    const restarted = run(database, () => 200, NOW + HOUR, 1);
    const report = await restarted.report;
    expect(report).toMatchObject({ asked: 1 });
    expect(report).not.toHaveProperty('buildWritten');
  });

  it('прерванная сборка продолжается с места', async () => {
    const database = pool(many(350));
    prepareSitePageQueue(database);
    let steps = 0;
    const first = await buildSitePageQueue(database, NOW, () => (steps += 1) > 2);
    expect(first).toMatchObject({ complete: false, written: 200 });
    const second = await buildSitePageQueue(database, NOW + HOUR);
    expect(second).toMatchObject({ complete: true, written: 150 });
  });

  it('через сутки очередь собирается заново и неизменные строки не пишет', async () => {
    const database = pool(many(350));
    prepareSitePageQueue(database);
    await buildSitePageQueue(database, NOW);
    const before = changesIn(database);
    const again = await buildSitePageQueue(database, NOW + 25 * HOUR);
    expect(again).toMatchObject({ complete: true, written: 0 });
    // Одна запись — время сборки.
    expect(changesIn(database) - before).toBe(1);
  });

  it('остановка посреди обхода: продолжение без повторных запросов', async () => {
    const database = pool(many(5));
    const asked: string[] = [];
    const probe = vi.fn(async (url: string) => {
      asked.push(url);
      return { status: 200 };
    });
    const deps = { database, probe, markSeen: vi.fn(), retire: vi.fn(), now: () => NOW };
    await runSitePageCheck({ ...deps, stopped: () => asked.length >= 2 }, 5);
    expect(asked).toHaveLength(2);
    await runSitePageCheck(deps, 5);
    expect(asked).toHaveLength(5);
    expect(new Set(asked).size).toBe(5);
  });

  it('долгая сборка не съедает срок вопросов и продолжается в следующем такте', async () => {
    const database = pool(many(350));
    let clock = NOW;
    const deps = {
      database,
      probe: vi.fn(async () => ({ status: 200 })),
      markSeen: vi.fn(),
      retire: vi.fn(),
      // Каждый взгляд на часы — три минуты: сборка одной порции дольше своей доли.
      now: () => (clock += 3 * 60_000),
    };
    const first = await runSitePageCheck(deps, 300);
    expect(first).toMatchObject({ buildComplete: false });
    expect(first!.asked).toBeGreaterThan(0);
    const second = await runSitePageCheck(deps, 300);
    expect(second!.buildWritten).toBeGreaterThan(0);
  });

  it('ответы записываются по ходу такта', async () => {
    const database = pool(many(120));
    const written: number[] = [];
    const answered = () =>
      (
        database.prepare('SELECT count(*) AS n FROM site_page_check WHERE asked_ms > 0').get() as {
          n: number;
        }
      ).n;
    const probe = vi.fn(async () => {
      await new Promise((done) => setImmediate(done));
      written.push(answered());
      return { status: 200 };
    });
    await runSitePageCheck(
      { database, probe, markSeen: vi.fn(), retire: vi.fn(), now: () => NOW },
      120,
    );
    expect(written.at(-1)).toBeGreaterThanOrEqual(50);
    expect(answered()).toBe(120);
  });

  it('снятие решается по всем ответам такта, а не по первой пачке', async () => {
    const rows = Array.from({ length: 10 }, (_, site) =>
      Array.from({ length: 12 }, (_, index) => ({
        id: `s${site}n${index}`,
        source: `src-company-site-s${site}`,
        url: `https://s${site}.example.com/jobs/s${site}n${index}`,
      })),
    ).flat();
    const database = pool(rows);
    await run(database, () => 404, NOW).report;
    await run(database, () => 503, NOW + 2 * HOUR).report;
    const later = run(database, () => 404, NOW + 27 * HOUR);
    expect(await later.report).toMatchObject({ gone: 0, held: 120 });
    expect(later.retire).not.toHaveBeenCalled();
  });
});
