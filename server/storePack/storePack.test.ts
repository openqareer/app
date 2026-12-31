import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { CLUSTER_SPLIT_TABLES } from '../data/clusterSplitSchema';
import { isPackedEvidence, isPackedJournal, packEvidence, type JournalState } from './packedFields';
import {
  createStorePack,
  forgetFinishedStorePack,
  StorePackRowidError,
  type StorePackActive,
  type StorePackState,
} from './storePack';

const CARDS = `CREATE TABLE freehire_company_source_candidates (
  slug TEXT PRIMARY KEY, evidence TEXT NOT NULL, fetched_at TEXT NOT NULL) STRICT`;
const SQL_CARDS =
  'SELECT rowid, slug, CAST(evidence AS BLOB) AS e, fetched_at FROM freehire_company_source_candidates ORDER BY rowid';
const SQL_JOURNAL = 'SELECT * FROM cluster_split_journal ORDER BY id';

const opened: DatabaseSync[] = [];
const folders: string[] = [];
afterEach(() => {
  for (const db of opened.splice(0)) db.close();
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

function open(path = ':memory:'): DatabaseSync {
  const db = new DatabaseSync(path);
  opened.push(db);
  db.exec(`${CARDS};${CLUSTER_SPLIT_TABLES}`);
  return db;
}

/** Правдоподобная карточка: повторяющиеся ключи и разные адреса, 1–5 КБ. */
const card = (index: number): string =>
  JSON.stringify({
    slug: `company-${index}`,
    name: `Компания ${index}`,
    jobs: Array.from({ length: 8 + ((index * 7) % 30) }, (_, job) => ({
      source: 'greenhouse',
      url: `https://company-${index}.example/jobs/${(index * 7919 + job * 104729) % 1_000_003}`,
      title: 'Engineer',
    })),
    boards: index % 2 ? [{ provider: 'greenhouse', slug: `c${index}` }] : [],
  });

function addCard(db: DatabaseSync, slug: string, evidence: string | Uint8Array): void {
  db.prepare(
    "INSERT INTO freehire_company_source_candidates VALUES (?, CAST(? AS TEXT), '2026-12-15')",
  ).run(slug, evidence);
}

function addJournal(db: DatabaseSync, id: number, representative: string | null): void {
  db.prepare(
    `INSERT INTO cluster_split_journal VALUES (?, 'split-1', ?, 5, 'fp', 'Название', 'Компания', ?, ?, 2, 9, ?, ?, '["p"]', 1)`,
  ).run(
    id,
    `cluster-${id}`,
    JSON.stringify({ id, text: 'описание вакансии '.repeat(60) }),
    representative,
    JSON.stringify([{ kind: 'member', key: `a${id}`.repeat(30) }]),
    JSON.stringify({ catalog_entries: [{ entry_key: `k${id}` }] }),
  );
}

function runAll(db: DatabaseSync, mode: StorePackActive, limit = 7): StorePackState {
  const pack = createStorePack(db, mode);
  for (let guard = 0; guard < 10_000; guard += 1) {
    const { state } = pack.step(limit);
    if (state.done) return state;
  }
  throw new Error('store pack did not finish');
}

function seed(db: DatabaseSync, cards = 60): void {
  for (let index = 0; index < cards; index += 1) addCard(db, `company-${index}`, card(index));
  for (const [index, value] of [null, '', '{"a":1}'].entries())
    addJournal(db, index * 3 + 1, value);
}
/** Байты строкой: `toEqual` обходит `Uint8Array` по одному элементу, на 5 МБ это 7 секунд. */
const everything = (db: DatabaseSync) => [
  (db.prepare(SQL_CARDS).all() as { e: Uint8Array }[]).map((row) => ({
    ...row,
    e: Buffer.from(row.e).toString('latin1'),
  })),
  db.prepare(SQL_JOURNAL).all(),
];
const journal = (db: DatabaseSync) => db.prepare(SQL_JOURNAL).all() as unknown as JournalState[];
const evidence = (db: DatabaseSync) =>
  (
    db.prepare('SELECT evidence FROM freehire_company_source_candidates ORDER BY rowid').all() as {
      evidence: string;
    }[]
  ).map((row) => row.evidence);

describe('перевод служебных хранилищ (B878)', () => {
  it('dry только считает', () => {
    const db = open();
    seed(db);
    const before = everything(db);
    const [cards, records] = runAll(db, 'dry').tallies;
    expect(everything(db)).toEqual(before);
    expect(cards).toMatchObject({ rows: 60, converted: 60, mismatched: 0, large: 0 });
    expect(cards!.bytesAfter).toBeLessThan(cards!.bytesBefore / 2);
    expect(cards!.pagesAfter).toBeLessThan(cards!.pagesBefore);
    expect(records).toMatchObject({ rows: 3, converted: 3 });
  });

  it('on сжимает всё, back возвращает побайтно с теми же номерами', () => {
    const db = open();
    seed(db);
    const before = everything(db);
    const dry = runAll(db, 'dry').tallies;
    const packed = runAll(db, 'on').tallies;
    expect(evidence(db).every(isPackedEvidence)).toBe(true);
    expect(journal(db).every(isPackedJournal)).toBe(true);
    expect(packed.map((tally) => tally.bytesAfter)).toEqual(dry.map((tally) => tally.bytesAfter));

    const back = createStorePack(db, 'back');
    let state = back.step(1_000).state;
    while (state.measuring) state = back.step(1_000).state;
    expect(evidence(db).every(isPackedEvidence)).toBe(true);
    const grown = dry.reduce((sum, tally) => sum + tally.pagesBefore - tally.pagesAfter, 0);
    // Счёт порциями расходится с одной порцией на страницу-другую.
    expect(Math.abs(state.needPages - grown)).toBeLessThanOrEqual(10);
    expect(runAll(db, 'back').tallies.map((tally) => tally.converted)).toEqual([60, 3]);
    expect(everything(db)).toEqual(before);
  });

  it('прерванный проход продолжает с места, повторный начинается после off', () => {
    const db = open();
    seed(db);
    createStorePack(db, 'on').step(5);
    expect(evidence(db).filter(isPackedEvidence)).toHaveLength(5);
    forgetFinishedStorePack(db);
    expect(createStorePack(db, 'on').state().after).toBe(5);
    expect(runAll(db, 'on').tallies[0]!.converted).toBe(60);
    addCard(db, 'late', card(99));
    expect(runAll(db, 'on').tallies[0]!.rows).toBe(60);
    forgetFinishedStorePack(db);
    expect(runAll(db, 'on').tallies[0]).toMatchObject({ rows: 61, converted: 1, already: 60 });
  });

  it('проход в другую сторону отменяет законченный', () => {
    const db = open();
    seed(db);
    for (const mode of ['on', 'back', 'on'] as const) runAll(db, mode);
    expect(evidence(db).every(isPackedEvidence)).toBe(true);
  });

  it('нечитаемое, короткое, чужие байты и слишком большое остаются и сосчитаны', () => {
    const db = open();
    const broken = Buffer.concat([
      Buffer.from(card(1).slice(0, -1)),
      Buffer.from([0x2c, 0x22, 0x78, 0x22, 0x3a, 0x22, 0xff, 0x22, 0x7d]),
    ]);
    addCard(db, 'broken-json', '{');
    addCard(db, 'short', '{"name":"A"}');
    addCard(db, 'bad-utf8', broken);
    addCard(db, 'large', JSON.stringify({ name: 'x'.repeat(5 * 1024 * 1024) }));
    addCard(db, 'packed', packEvidence(card(2)));
    addCard(db, 'fine', card(3));
    const before = everything(db)[0]!.slice(0, 5);
    const [tally] = runAll(db, 'on').tallies;
    expect(tally).toMatchObject({
      rows: 6,
      kept: 2,
      mismatched: 1,
      large: 1,
      already: 1,
      converted: 1,
    });
    expect(tally!.largeBytes).toBeGreaterThan(5 * 1024 * 1024);
    expect(everything(db)[0]!.slice(0, 5)).toEqual(before);
  });

  it('порция ограничена байтами: длинные строки идут по несколько', () => {
    const db = open();
    for (let index = 0; index < 5; index += 1)
      addCard(db, `c${index}`, JSON.stringify({ name: `${index}`.repeat(700_000) }));
    expect(createStorePack(db, 'on').step(1_000).state.tallies[0]!.rows).toBe(1);
  });

  it('строку, изменённую между чтением и записью, не трогает', () => {
    const folder = mkdtempSync(join(tmpdir(), 'oq-store-pack-'));
    folders.push(folder);
    const path = join(folder, 'a.db');
    const db = open(path);
    seed(db, 3);
    const pack = createStorePack(db, 'on');
    const other = new DatabaseSync(path);
    opened.push(other);
    const exec = db.exec.bind(db);
    // Правка другого соединения ложится перед самым замком порции.
    db.exec = (sql: string) => {
      if (sql === 'BEGIN IMMEDIATE')
        other
          .prepare(
            'UPDATE freehire_company_source_candidates SET evidence = \'{"n":1}\' WHERE rowid = 2',
          )
          .run();
      exec(sql);
    };
    expect(pack.step(3).state.tallies[0]).toMatchObject({ rows: 3, converted: 2, changed: 1 });
    expect(evidence(db)[1]).toBe('{"n":1}');
  });

  it('строка с неположительным номером останавливает проход, порция откатана', () => {
    const db = open();
    seed(db, 3);
    db.exec(
      "INSERT INTO freehire_company_source_candidates (rowid, slug, evidence, fetched_at) VALUES (-4, 'x', '{}', '')",
    );
    const before = everything(db);
    expect(() => createStorePack(db, 'on').step(10)).toThrow(StorePackRowidError);
    expect(everything(db)).toEqual(before);
    expect(db.isTransaction).toBe(false);
  });

  it('таблицы карточек нет — журнал всё равно пройден', () => {
    const db = open();
    addJournal(db, 1, null);
    db.exec('DROP TABLE freehire_company_source_candidates');
    expect(runAll(db, 'on').tallies[1]!.converted).toBe(1);
  });

  it('освобождает страницы, а не оставляет их полупустыми; база остаётся целой', () => {
    const db = open();
    for (let index = 0; index < 3_000; index += 1) addCard(db, `company-${index}`, card(index));
    const used = () =>
      (db.prepare('PRAGMA page_count').get() as { page_count: number }).page_count -
      (db.prepare('PRAGMA freelist_count').get() as { freelist_count: number }).freelist_count;
    const before = used();
    const [tally] = runAll(db, 'on', 100).tallies;
    const freed = before - used();
    expect(freed).toBeGreaterThan((tally!.pagesBefore - tally!.pagesAfter) * 0.85);
    expect(db.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
  });

  it('запросы прохода идут по rowid, без обхода таблицы', () => {
    const db = open();
    const plan = (sql: string) =>
      (db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all() as { detail: string }[]).map((r) => r.detail);
    for (const table of ['freehire_company_source_candidates', 'cluster_split_journal']) {
      for (const sql of [
        `SELECT rowid FROM ${table} WHERE rowid > 1 ORDER BY rowid LIMIT 5`,
        `SELECT 1 FROM ${table} WHERE rowid <= 0 LIMIT 1`,
        `UPDATE ${table} SET rowid = -rowid WHERE rowid = 1`,
      ])
        expect(plan(sql).join()).toMatch(/^SEARCH \S+ USING INTEGER PRIMARY KEY/);
    }
  });

  it('на таблицах нет триггеров и внешних ссылок', () => {
    const db = open();
    const names = ['freehire_company_source_candidates', 'cluster_split_journal'];
    expect(db.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger'").all()).toEqual([]);
    for (const { sql } of db
      .prepare("SELECT sql FROM sqlite_master WHERE type = 'table'")
      .all() as {
      sql: string | null;
    }[])
      for (const name of names) expect(sql ?? '').not.toContain(`REFERENCES ${name}`);
  });
});
