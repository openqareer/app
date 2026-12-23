import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync, StatementSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { VACANCY_CLUSTER_INPUT_TABLE, VACANCY_POOL_INDEX_TABLE } from '../../data/sqliteSchema';
import { AggregatorCompanyBackfill } from './aggregatorBackfill';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function openDb(companies: number, path = ':memory:'): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE company_directory (company_key TEXT PRIMARY KEY, company_name TEXT NOT NULL,
    website_url TEXT, ats_provider TEXT, ats_slug TEXT);`);
  db.exec(VACANCY_POOL_INDEX_TABLE + VACANCY_CLUSTER_INPUT_TABLE);
  const company = db.prepare(
    'INSERT INTO company_directory (company_key, company_name) VALUES (?, ?)',
  );
  db.exec('BEGIN');
  for (let i = 0; i < companies; i++)
    company.run(`c${String(i).padStart(6, '0')}`, `Filler Company ${i}`);
  // Одно имя у двух компаний, разнесённых по разным страницам справочника.
  company.run('aaa-twin', 'Twin Labs');
  company.run('zzz-twin', 'Twin Labs');
  company.run('acme', 'Acme Robotics');
  db.exec('COMMIT');
  [
    ['v1', 'Acme Robotics'],
    ['v2', 'Twin Labs'],
    ['v3', 'Filler Company 7'],
  ].forEach(([id, name]) => {
    db.prepare(
      `INSERT INTO vacancy_pool_index (id, source_id, is_active, url, search_text, expired) VALUES (?, 'src-remotive', 1, 'u', '', 0)`,
    ).run(id!);
    db.prepare('INSERT INTO vacancy_cluster_input (id, cluster_json) VALUES (?, ?)').run(
      id!,
      JSON.stringify({ company: name }),
    );
  });
  return db;
}

function runPass(backfill: AggregatorCompanyBackfill): number {
  for (let steps = 1; steps <= 100; steps++) if (backfill.step().done) return steps;
  throw new Error('pass did not finish');
}

const links = (db: DatabaseSync) =>
  db.prepare('SELECT vacancy_id, company_key FROM vacancy_company ORDER BY vacancy_id').all();

const EXPECTED = [
  { vacancy_id: 'v1', company_key: 'acme' },
  { vacancy_id: 'v3', company_key: 'c000007' },
];

describe('B761 linkage index outside the heap', () => {
  it('links the same rows and keeps no collection the size of the directory', () => {
    const db = openDb(12_000);
    const { set } = Map.prototype;
    const { add } = Set.prototype;
    let inserts = 0;
    Map.prototype.set = function (key, value) {
      inserts += 1;
      return set.call(this, key, value);
    };
    Set.prototype.add = function (value) {
      inserts += 1;
      return add.call(this, value);
    };
    try {
      runPass(new AggregatorCompanyBackfill(db, { chunk: 10 }));
    } finally {
      Map.prototype.set = set;
      Set.prototype.add = add;
    }
    expect(inserts).toBeLessThan(1_000);
    // «Twin Labs» носят две компании: связи нет.
    expect(links(db)).toEqual(EXPECTED);
  });

  it('reuses a complete index after a restart and rebuilds it for the next pass', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-linkage-'));
    dirs.push(dir);
    const db = openDb(6_000, join(dir, 'main.db'));
    const first = new AggregatorCompanyBackfill(db, { chunk: 2 });
    let report = first.step();
    while (report.processed === 0) report = first.step(); // индекс достроен
    expect(report).toMatchObject({ processed: 2 });

    const second = new AggregatorCompanyBackfill(db, { chunk: 2 });
    expect(second.step()).toMatchObject({ processed: 1, done: true });
    expect(links(db)).toEqual(EXPECTED);

    db.prepare(
      `UPDATE company_directory SET company_name = 'Renamed' WHERE company_key = 'acme'`,
    ).run();
    expect(runPass(second)).toBeGreaterThan(1);
    expect(links(db)).toEqual([EXPECTED[1]]);
  });

  it('discards an unfinished index', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-linkage-'));
    dirs.push(dir);
    const db = openDb(12_000, join(dir, 'main.db'));
    new AggregatorCompanyBackfill(db, { chunk: 10 }).step(); // первая страница справочника
    db.prepare(
      `UPDATE company_directory SET company_name = 'Twin Labs' WHERE company_key = 'c000001'`,
    ).run();
    db.prepare(
      `UPDATE company_directory SET company_name = 'Acme Robotics' WHERE company_key = 'c000002'`,
    ).run();
    runPass(new AggregatorCompanyBackfill(db, { chunk: 10 }));
    expect(links(db)).toEqual([EXPECTED[1]]);
  });

  it('rebuilds a lost or broken file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-linkage-'));
    dirs.push(dir);
    const db = openDb(10, join(dir, 'main.db'));
    writeFileSync(join(dir, 'main-linkage.sqlite'), 'not a database');
    runPass(new AggregatorCompanyBackfill(db, { chunk: 10 }));
    expect(links(db)).toEqual(EXPECTED);
  });

  it('drops the file when a page fails half way and builds it again', () => {
    // Сбой на второй странице: первая уже записана, и файл сам не пересоздаётся.
    const db = openDb(2_100);
    const backfill = new AggregatorCompanyBackfill(db, { chunk: 10 });
    const { run } = StatementSync.prototype;
    let inserts = 0;
    StatementSync.prototype.run = function (this: StatementSync, ...args: unknown[]) {
      if (this.sourceSQL.startsWith('INSERT INTO names') && ++inserts === 2_050) {
        throw new Error('database or disk is full');
      }
      return Reflect.apply(run, this, args);
    } as typeof run;
    try {
      backfill.step();
      expect(() => backfill.step()).toThrow('disk is full');
    } finally {
      StatementSync.prototype.run = run;
    }
    runPass(backfill);
    expect(links(db)).toEqual(EXPECTED);
  });
});
