import { mkdtempSync, rmSync, truncateSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CATALOG_TEXT_HIDDEN_TABLE_SQL } from '../vacancies/catalogTextHidden';
import { readVacancyCounts } from './landingReach';
import { computeAndWriteLanding } from './landingResultWrite';
import {
  landingWindowOptions,
  landingWindowsOn,
  LANDING_WINDOW_TARGET_MS,
  WAL_NARROW_GAP_MS,
  WAL_WIDE_GAP_FROM_MB,
  WAL_WIDE_GAP_MS,
  walGapMs,
} from './landingWindows';

const NOW = new Date('2026-12-28T20:00:00Z');
const HOUR = 3_600_000;
const ROWS = 240;

let folder: string | undefined;
afterEach(() => {
  vi.unstubAllEnvs();
  if (folder) rmSync(folder, { recursive: true, force: true });
  folder = undefined;
});

/** Каталог с дырами в rowid, снятыми, без адреса, скрытыми и повторами компаний между окнами. */
function fill(db: DatabaseSync): DatabaseSync {
  db.exec(`CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB);
    CREATE TABLE vacancy_pool_index (id TEXT PRIMARY KEY, source_id TEXT, published_ms INTEGER,
      is_active INTEGER, is_remote INTEGER, expired INTEGER);
    CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, entry_key TEXT, path TEXT, title TEXT,
      company TEXT, status TEXT, is_remote INTEGER, published_ms INTEGER, salary_label TEXT,
      summary TEXT, location TEXT, place_label TEXT, place_slug TEXT, role_slug TEXT);
    CREATE TABLE vacancy_source_state (source_id TEXT PRIMARY KEY, items_active_total INTEGER);`);
  db.exec(CATALOG_TEXT_HIDDEN_TABLE_SQL);
  const entry =
    db.prepare(`INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company,
    status, is_remote, published_ms, summary) VALUES (?, ?, ?, 'T', ?, ?, ?, ?, '')`);
  const source = db.prepare('INSERT INTO vacancy_source_state VALUES (?, ?)');
  const hidden = db.prepare('INSERT INTO catalog_text_hidden VALUES (?)');
  for (let i = 0; i < ROWS; i += 1) {
    const company = i % 13 === 0 ? null : i % 5 === 0 ? 'сбер' : `Company ${i % 37}`;
    const status = i % 7 === 0 ? 'archived' : 'active';
    const path = i % 11 === 0 ? '' : `/vacancies/job/${i}`;
    entry.run(
      `c${i}`,
      `k${i}`,
      path,
      company,
      status,
      i % 3 === 0 ? 1 : 0,
      NOW.getTime() - i * HOUR,
    );
    source.run(`s${i}`, i % 4);
    if (i % 17 === 0) hidden.run(`c${i}`);
  }
  db.exec(`DELETE FROM catalog_entries WHERE rowid BETWEEN 60 AND 95;
    DELETE FROM vacancy_source_state WHERE rowid BETWEEN 10 AND 40;`);
  return db;
}

const memory = () => fill(new DatabaseSync(':memory:'));

function onDisk(): string {
  folder = mkdtempSync(join(tmpdir(), 'landing-windows-'));
  return join(folder, 'db.sqlite');
}

describe('B1000: числа главной окнами', () => {
  it.each(['off', 'count', 'on'] as const)('равны одному запросу, скрытые=%s', (mode) => {
    const db = memory();
    const whole = readVacancyCounts(db, NOW, mode);
    expect(whole?.open).toBeGreaterThan(50);
    expect(whole?.reach.companies).toBeGreaterThan(10);
    for (const firstRows of [1, 7, 100, ROWS * 4]) {
      const windows = { firstRows, targetMs: 1e9, pause: () => undefined };
      expect(readVacancyCounts(db, NOW, mode, windows)).toEqual(whole);
    }
  });

  it('пустой каталог даёт нули', () => {
    const db = memory();
    db.exec('DELETE FROM catalog_entries; DELETE FROM vacancy_source_state');
    const windows = { pause: () => undefined };
    expect(readVacancyCounts(db, NOW, 'on', windows)).toEqual(readVacancyCounts(db, NOW, 'on'));
  });

  it('карточка, добавленная между окнами, ждёт следующего расчёта; ни одна не считается дважды', () => {
    const db = memory();
    const before = readVacancyCounts(db, NOW, 'off')!;
    let added = 0;
    // Всё в первой паузе: она точно внутри прохода по каталогу.
    const pause = () => {
      while (added < 5) {
        db.prepare(
          `INSERT INTO catalog_entries (cluster_id, path, title, company, status, is_remote, published_ms)
           VALUES (?, '/vacancies/job/n', 'T', 'New', 'active', 1, 0)`,
        ).run(`n${added}`);
        added += 1;
      }
      // Правка уже посчитанной карточки не переносит её в следующее окно.
      db.prepare("UPDATE catalog_entries SET title = 'U' WHERE cluster_id = 'c1'").run();
    };
    const during = readVacancyCounts(db, NOW, 'off', { firstRows: 20, targetMs: 1e9, pause })!;
    expect(added).toBe(5);
    expect(during.open).toBe(before.open);
    expect(readVacancyCounts(db, NOW, 'off')!.open).toBe(before.open + 5);
  });

  it('снятые за проход меняют число не больше чем на их количество', () => {
    const db = memory();
    const before = readVacancyCounts(db, NOW, 'off')!.open;
    let removed = 0;
    const pause = () => {
      if (removed > 0) return;
      // Две уже посчитанные и две, до которых окно ещё не дошло.
      const gone = db.prepare(`DELETE FROM catalog_entries WHERE cluster_id IN ('c1', 'c2',
        (SELECT cluster_id FROM catalog_entries WHERE status = 'active' AND path <> ''
          ORDER BY rowid DESC LIMIT 1),
        (SELECT cluster_id FROM catalog_entries WHERE status = 'active' AND path <> ''
          ORDER BY rowid DESC LIMIT 1 OFFSET 1))`);
      removed = Number(gone.run().changes);
    };
    const during = readVacancyCounts(db, NOW, 'off', { firstRows: 20, targetMs: 1e9, pause })!.open;
    expect(removed).toBe(4);
    expect(during).toBe(before - 2);
  });

  it('между окнами wal_checkpoint(TRUNCATE) проходит без busy', () => {
    const path = onDisk();
    const writer = new DatabaseSync(path);
    writer.exec('PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0;');
    fill(writer);
    const reader = new DatabaseSync(path, { readOnly: true });
    const busy: number[] = [];
    const pause = () => {
      writer.exec("UPDATE catalog_entries SET title = 'W' WHERE cluster_id = 'c2'");
      const row = writer.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get() as { busy: number };
      busy.push(Number(row.busy));
    };
    readVacancyCounts(reader, NOW, 'on', { firstRows: 30, targetMs: 1e9, pause });
    expect(busy.length).toBeGreaterThan(5);
    expect(busy.every((value) => value === 0)).toBe(true);
    reader.close();
    writer.close();
  });
});

describe('B1000: зазор и выключатель', () => {
  it('зазор широкий, только когда журнал от порога', () => {
    const path = onDisk();
    expect(walGapMs(null)).toBe(WAL_NARROW_GAP_MS);
    expect(walGapMs(path)).toBe(WAL_NARROW_GAP_MS);
    writeFileSync(`${path}-wal`, '');
    truncateSync(`${path}-wal`, WAL_WIDE_GAP_FROM_MB * 1_048_576 - 1);
    expect(walGapMs(path)).toBe(WAL_NARROW_GAP_MS);
    truncateSync(`${path}-wal`, WAL_WIDE_GAP_FROM_MB * 1_048_576);
    expect(walGapMs(path)).toBe(WAL_WIDE_GAP_MS);
  });

  it('выключает только off', () => {
    expect(landingWindowsOn(undefined)).toBe(true);
    expect(landingWindowsOn('on')).toBe(true);
    expect(landingWindowsOn('off')).toBe(false);
  });

  it('своя цель окна только у главной; заданное вызывающим важнее', () => {
    const db = memory();
    expect(landingWindowOptions(db, {}, 'on')?.targetMs).toBe(LANDING_WINDOW_TARGET_MS);
    expect(landingWindowOptions(db, { targetMs: 7 }, 'on')?.targetMs).toBe(7);
    expect(landingWindowOptions(db, {}, 'off')).toBeUndefined();
  });

  it('при большом журнале каждая фаза ждёт широкий зазор, а с off — прежний', () => {
    const path = onDisk();
    const db = new DatabaseSync(path);
    db.exec('PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0;');
    fill(db);
    truncateSync(`${path}-wal`, WAL_WIDE_GAP_FROM_MB * 1_048_576);
    const run = () =>
      computeAndWriteLanding(db, () => db, NOW.getTime(), undefined, { firstRows: 150 }).windows;
    const on = run();
    for (const phase of ['stats', 'salary', 'chips'] as const) {
      expect(on[phase].count).toBeGreaterThan(1);
      expect(on[phase].gapMs).toBeGreaterThanOrEqual(WAL_WIDE_GAP_MS - 5);
    }
    vi.stubEnv('OPENQAREER_LANDING_WINDOWS', 'off');
    const off = run();
    expect(off.stats.count).toBe(0);
    expect(off.chips.gapMs).toBeLessThan(WAL_WIDE_GAP_MS);
    db.close();
  });

  it('off считает те же числа одним запросом, а журнал несёт окна по фазам', () => {
    const run = (value: string) => {
      vi.stubEnv('OPENQAREER_LANDING_WINDOWS', value);
      const db = memory();
      const summary = computeAndWriteLanding(db, () => db, NOW.getTime());
      const row = db.prepare('SELECT payload FROM landing_stats').get() as { payload: string };
      return { summary, payload: JSON.parse(row.payload) as unknown };
    };
    const on = run('on');
    const off = run('off');
    expect(on.payload).toEqual(off.payload);
    expect(off.summary.windows.stats.count).toBe(0);
    // Каталог и источники: по одному окну на маленьких таблицах.
    expect(on.summary.windows.stats.count).toBe(2);
    expect(on.summary.windows.chips.count).toBe(1);
    expect(on.summary.windows.stats).toEqual({
      count: 2,
      maxMs: expect.any(Number),
      gapMs: expect.any(Number),
    });
  });
});
