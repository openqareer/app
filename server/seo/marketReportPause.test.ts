import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE, VACANCY_CLUSTERS_TABLE } from '../data/sqliteSchema';
import { createWalPressure, resetWalPressureForTest } from '../maintenance/walPressure';
import { computeMarketReport } from './marketReport';
import {
  createReportPause,
  MarketReportPostponed,
  MarketReportStopped,
  REPORT_PAUSE_LIMIT_MS,
  REPORT_PAUSE_POLL_MS,
} from './marketReportPause';
import { openRoleTable } from './marketReportRoles';

const AT = new Date('2026-11-01T03:00:00Z');
const ROWS = 1_000;
const quiet = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const pressure = () => createWalPressure({ limitMb: 1_536, log: quiet });

let folder: string;
const opened: DatabaseSync[] = [];

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'market-report-pause-'));
  // setImmediate остаётся настоящим: на нём стоят такты обхода.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});
afterEach(() => {
  vi.useRealTimers();
  resetWalPressureForTest();
  for (const database of opened.splice(0)) database.close();
  rmSync(folder, { recursive: true, force: true });
});

function open(name: string): DatabaseSync {
  const database = new DatabaseSync(join(folder, name));
  database.exec('PRAGMA journal_mode = WAL');
  opened.push(database);
  return database;
}

function seeded(name: string): DatabaseSync {
  const database = open(name);
  database.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  database.exec(VACANCY_CLUSTERS_TABLE);
  const entry = database.prepare(
    `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, is_remote, summary,
      skills_json, source_url, published_at, last_seen_at, source_count, status, role_slug, role_label,
      published_ms, last_seen_ms) VALUES (?1, ?1, ?1, 't', 'c', ?2, '', '[]', 'u', '', '', 2, 'active', ?3, ?3, ?4, ?4)`,
  );
  const cluster = database.prepare(
    `INSERT INTO vacancy_clusters VALUES (?, 'f', 't', 'c', ?, 1, 0)`,
  );
  for (let index = 0; index < ROWS; index += 1) {
    const id = `c${String(index).padStart(4, '0')}`;
    entry.run(id, index % 3 === 0 ? 1 : 0, index % 2 === 0 ? 'cto' : 'cfo', Date.UTC(2026, 9, 10));
    const salary = {
      from: 100_000 + index,
      to: 150_000 + index,
      currency: 'USD',
      period: 'year',
      periodEvidence: { field: 'lever.salaryRange.interval', value: 'per-year-salary' },
    };
    cluster.run(id, JSON.stringify({ salary }));
  }
  return database;
}

/** Зовёт `then` сразу после k-го чтения порции и считает чтения. */
function afterRead(database: DatabaseSync, step: number, then: () => void): { reads: number } {
  const seen = { reads: 0 };
  const prepare = database.prepare.bind(database);
  database.prepare = ((sql: string) => {
    const statement = prepare(sql);
    if (!sql.includes('e.role_label, e.source_count')) return statement;
    const all = statement.all.bind(statement);
    statement.all = ((...params: Parameters<typeof all>) => {
      seen.reads += 1;
      if (seen.reads === step) then();
      return all(...params);
    }) as typeof statement.all;
    return statement;
  }) as typeof database.prepare;
  return seen;
}

const turns = async (count = 50) => {
  for (let turn = 0; turn < count; turn += 1) await new Promise((done) => setImmediate(done));
};
const changes = (database: DatabaseSync) =>
  (database.prepare('SELECT total_changes() AS n').get() as { n: number }).n;
const savedCursor = (database: DatabaseSync) =>
  (
    JSON.parse(
      (
        database
          .prepare("SELECT value FROM maintenance_cursors WHERE name = 'market-report-2026'")
          .get() as { value: string }
      ).value,
    ) as { cursor: string }
  ).cursor;

function pauseWith(sitemapsRunning = () => false, stop = new AbortController()) {
  const log = { info: vi.fn() };
  return { pause: createReportPause({ sitemapsRunning, signal: stop.signal, log }), log, stop };
}

const expectedReport = () => computeMarketReport(seeded('whole.db'), '2026', AT);

describe('отчёт о рынке уступает WAL и карте сайта (B1000)', () => {
  it('WAL высокий: ни чтений, ни записей, снимок отпущен; после сброса итог тот же', async () => {
    const expected = await expectedReport();
    const database = seeded('report.db');
    const wal = pressure();
    const seen = afterRead(database, 2, () => wal.note(3_000));
    const { pause, log } = pauseWith();
    const done = computeMarketReport(database, '2026', AT, { pause });
    await turns();

    expect(seen.reads).toBe(2);
    expect(savedCursor(database)).toBe('c0399');
    const before = changes(database);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    await turns();
    expect(seen.reads).toBe(2);
    expect(changes(database)).toBe(before);
    expect(database.isTransaction).toBe(false);
    const checkpoint = open('report.db').prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
    expect(checkpoint).toMatchObject({ busy: 0, log: 0 });

    wal.note(0);
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_POLL_MS);
    expect(await done).toEqual(expected);
    expect(log.info.mock.calls.map((call) => call[1])).toEqual([
      'market-report-paused',
      'market-report-resumed',
    ]);
    expect(log.info.mock.calls[0]?.[0]).toMatchObject({ reason: 'wal' });
  });

  it('карта началась посреди обхода: отчёт ждёт её конца и даёт тот же итог', async () => {
    const expected = await expectedReport();
    const database = seeded('report.db');
    let writing = false;
    const seen = afterRead(database, 3, () => (writing = true));
    const { pause, log } = pauseWith(() => writing);
    const done = computeMarketReport(database, '2026', AT, { pause });
    await turns();
    await vi.advanceTimersByTimeAsync(12 * 60_000);
    await turns();
    expect(seen.reads).toBe(3);
    expect(log.info.mock.calls[0]?.[0]).toMatchObject({ reason: 'sitemaps' });

    writing = false;
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_POLL_MS);
    expect(await done).toEqual(expected);
  });

  it('остановка во время ожидания прерывает его сразу, следующий запуск идёт с позиции', async () => {
    const expected = await expectedReport();
    const database = seeded('report.db');
    const wal = pressure();
    afterRead(database, 2, () => wal.note(3_000));
    const { pause, stop } = pauseWith();
    const done = computeMarketReport(database, '2026', AT, { pause });
    const stopped = expect(done).rejects.toBeInstanceOf(MarketReportStopped);
    await turns();
    const before = changes(database);
    stop.abort();
    await stopped;
    expect(changes(database)).toBe(before);
    expect(vi.getTimerCount()).toBe(0);

    wal.note(0);
    expect(savedCursor(database)).toBe('c0399');
    expect(await computeMarketReport(database, '2026', AT)).toEqual(expected);
  });

  it('пауза перед выбором ролей: досчитанное не теряется при остановке', async () => {
    const expected = await expectedReport();
    const database = seeded('report.db');
    const wal = pressure();
    // 1000 строк: шестое чтение пустое, после него остались роли и уборка.
    afterRead(database, 6, () => wal.note(3_000));
    const { pause, stop } = pauseWith();
    const done = computeMarketReport(database, '2026', AT, { pause });
    const stopped = expect(done).rejects.toBeInstanceOf(MarketReportStopped);
    await turns();
    stop.abort();
    await stopped;
    expect(savedCursor(database)).toBe('c0999');
    wal.note(0);
    expect(await computeMarketReport(database, '2026', AT)).toEqual(expected);
  });

  it('уборка остатков прежнего обхода тоже ждёт сброса WAL', async () => {
    const expected = await expectedReport();
    const database = seeded('report.db');
    openRoleTable(database, '2026').add(
      new Map(Array.from({ length: 12_000 }, (_, i) => [`old-${i}`, { label: 'old', count: 9 }])),
    );
    const left = () =>
      (database.prepare('SELECT count(*) AS n FROM market_report_roles').get() as { n: number }).n;
    const wal = pressure();
    wal.note(3_000);
    const { pause } = pauseWith();
    const done = computeMarketReport(database, '2026', AT, { pause });
    await turns();
    expect(left()).toBe(7_000);

    wal.note(0);
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_POLL_MS);
    expect(await done).toEqual(expected);
  });

  it('предел вышел: отчёт отложен, следующий запуск продолжает и даёт тот же итог', async () => {
    const expected = await expectedReport();
    const database = seeded('report.db');
    const wal = pressure();
    afterRead(database, 2, () => wal.note(3_000));
    const { pause } = pauseWith();
    const done = computeMarketReport(database, '2026', AT, { pause });
    const postponed = expect(done).rejects.toBeInstanceOf(MarketReportPostponed);
    await turns();
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_LIMIT_MS);
    await postponed;

    wal.note(0);
    const later = new Date(AT.getTime() + 25 * 3_600_000);
    const report = await computeMarketReport(database, '2026', later);
    expect(report).toEqual({ ...expected, generatedAt: '2026-11-02' });
  });

  it('предел ожидания общий на весь запуск, а не на каждую паузу', async () => {
    let writing = true;
    const { pause } = pauseWith(() => writing);
    const first = pause();
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_LIMIT_MS - 60_000);
    writing = false;
    await vi.advanceTimersByTimeAsync(REPORT_PAUSE_POLL_MS);
    await first;

    writing = true;
    const second = expect(pause()).rejects.toBeInstanceOf(MarketReportPostponed);
    await vi.advanceTimersByTimeAsync(60_000);
    await second;
  });
});
