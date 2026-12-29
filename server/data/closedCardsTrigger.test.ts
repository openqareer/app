import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { replaceSlowClosedTrigger } from './closedCardsSchema';
import { SqliteVacancyPoolStore } from '../vacancies/sqliteVacancyPoolStore';

/** B996, 29.12: триггер закрытия перебирал все ключи `member` на каждой новой карточке. */

const GIANT = 'cluster-giant';
const KEYS_OF_EACH_KIND = 55_000;
/** Прежний порядок занимал здесь 1,7 с, закреплённый меньше миллисекунды. */
const INSERT_LIMIT_MS = 200;

/** Триггер из #2576, как он лежит в базе прода. */
const OLD_TRIGGER = `CREATE TRIGGER vacancy_clusters_closed_new
AFTER INSERT ON vacancy_clusters
WHEN EXISTS (SELECT 1 FROM closed_cards)
BEGIN
  INSERT OR IGNORE INTO closed_card_new (cluster_id, created_at)
    SELECT NEW.id, CAST(unixepoch('subsec') * 1000 AS INTEGER)
     WHERE EXISTS (
       SELECT 1 FROM json_each(NEW.cluster_json, '$.sources') s
         JOIN vacancy_cluster_keys k ON k.kind = 'member'
          AND k.key = json_extract(s.value, '$.sourceId') || ':' || json_extract(s.value, '$.externalId')
         JOIN closed_cards c ON c.cluster_id = k.cluster_id);
END`;

let folder: string;
let path: string;

const open = () => new SqliteVacancyPoolStore({ databasePath: path });
const triggerSql = (db: DatabaseSync) =>
  (
    db
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name = 'vacancy_clusters_closed_new'",
      )
      .get() as { sql: string }
  ).sql;
const schemaVersion = (db: DatabaseSync) => db.prepare('PRAGMA schema_version').get();

function withRaw<T>(work: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(path);
  try {
    return work(db);
  } finally {
    db.close();
  }
}

const installOld = () =>
  withRaw((db) => db.exec(`DROP TRIGGER vacancy_clusters_closed_new; ${OLD_TRIGGER};`));

function closeGiant(db: DatabaseSync, keys: number): void {
  const add = db.prepare('INSERT INTO vacancy_cluster_keys VALUES (?, ?, ?)');
  db.exec('BEGIN');
  for (let i = 0; i < keys; i += 1) {
    add.run('member', `ats-adp-${i % 3_710}:${i}`, GIANT);
    add.run('url', `https://adp.example/${i}`, GIANT);
  }
  db.prepare('INSERT INTO closed_cards VALUES (?, 1, 0)').run(GIANT);
  db.exec('COMMIT');
}

function insertCard(db: DatabaseSync, id: string, members: readonly (readonly [string, string])[]) {
  const sources = members.map(([sourceId, externalId]) => ({ sourceId, externalId }));
  const startedAt = performance.now();
  db.prepare('INSERT INTO vacancy_clusters VALUES (?, ?, ?, ?, ?, ?, 1, NULL)').run(
    id,
    id,
    'Title',
    'Company',
    JSON.stringify({ sources }),
    sources.length,
  );
  return performance.now() - startedAt;
}
/** План запроса из тела триггера: `EXPLAIN QUERY PLAN INSERT` тела триггеров не показывает. */
function planOf(db: DatabaseSync, trigger: string): string[] {
  const body = /SELECT NEW\.id[\s\S]*?(?=;\s*END)/u.exec(trigger)?.[0] ?? '';
  const query = body.replaceAll('NEW.cluster_json', '?1').replaceAll('NEW.id', '?2');
  const rows = db.prepare(`EXPLAIN QUERY PLAN ${query}`).all() as { detail: string }[];
  return rows.map((row) => row.detail);
}
/** Схема трёх остальных триггеров закрытия и всё, что лежит в его таблицах. */
const restOfClosing = (db: DatabaseSync) => ({
  triggers: db
    .prepare(
      `SELECT name, sql FROM sqlite_master WHERE type = 'trigger' AND name LIKE '%\\_closed\\_%' ESCAPE '\\'
          AND name <> 'vacancy_clusters_closed_new' ORDER BY name`,
    )
    .all(),
  closed: db.prepare('SELECT * FROM closed_cards').all(),
  created: db.prepare('SELECT * FROM closed_card_new').all(),
  moves: db.prepare('SELECT * FROM closed_card_moves').all(),
});
const strangers = (count: number) =>
  Array.from({ length: count }, (_, i) => ['ats-other', `n${i}`] as const);
const marked = (db: DatabaseSync) =>
  (db.prepare('SELECT cluster_id AS id FROM closed_card_new ORDER BY 1').all() as { id: string }[]).map(
    (row) => row.id,
  );

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'closed-trigger-'));
  path = join(folder, 'pool.db');
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(folder, { recursive: true, force: true });
});

describe('пометка карточек, заведённых из-за закрытия', () => {
  it('при закрытой карточке с 110 тыс. ключей обычная новая карточка пишется быстро', () => {
    const store = open();
    const db = store.transactionDatabase();
    closeGiant(db, KEYS_OF_EACH_KIND);
    expect(insertCard(db, 'cluster-one', strangers(1))).toBeLessThan(INSERT_LIMIT_MS);
    expect(insertCard(db, 'cluster-many', strangers(20))).toBeLessThan(INSERT_LIMIT_MS);
    expect(marked(db)).toEqual([]);
    store.close();
  });

  it('пока закрытых нет, при тех же ключах вставка быстрая и ничего не помечает', () => {
    const store = open();
    const db = store.transactionDatabase();
    closeGiant(db, KEYS_OF_EACH_KIND);
    db.prepare('DELETE FROM closed_cards').run();
    expect(insertCard(db, 'cluster-many', strangers(20))).toBeLessThan(INSERT_LIMIT_MS);
    insertCard(db, 'cluster-of-giant', [['ats-adp-7', '7']]);
    expect(marked(db)).toEqual([]);
    store.close();
  });

  it('ключ ищется по виду и значению, а не перебором вида; статистики планировщика нет', () => {
    const store = open();
    const db = store.transactionDatabase();
    const stats = "SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'sqlite_stat%'";
    expect(db.prepare(stats).get()).toEqual({ n: 0 });
    const keySearch = (trigger: string) =>
      planOf(db, trigger).find((step) => step.startsWith('SEARCH k '));
    expect(keySearch(OLD_TRIGGER)).toContain('(kind=?)');
    expect(keySearch(triggerSql(db))).toContain('(kind=? AND key=?)');
    store.close();
  });

  it('карточка с записью из закрытой помечена на любом месте в списке, чужая нет', () => {
    const store = open();
    const db = store.transactionDatabase();
    closeGiant(db, 10);
    db.prepare("INSERT INTO vacancy_cluster_keys VALUES ('member', 'ats-open:1', 'cluster-z')").run();
    insertCard(db, 'cluster-stranger', strangers(3));
    insertCard(db, 'cluster-of-open', [['ats-open', '1']]);
    insertCard(db, 'cluster-moved', [...strangers(3), ['ats-adp-7', '7']]);
    expect(marked(db)).toEqual(['cluster-moved']);
    store.close();
  });
});

describe('замена прежнего триггера', () => {
  it('старая база получает новый триггер, повторное открытие схему не меняет', () => {
    open().close();
    const fresh = withRaw(triggerSql);
    expect(fresh).toContain('CROSS JOIN');
    installOld();
    open().close();
    expect(withRaw(triggerSql)).toBe(fresh);
    const version = withRaw(schemaVersion);
    open().close();
    expect(withRaw(schemaVersion)).toEqual(version);
  });

  it('остальные триггеры закрытия и записанное в его таблицах замена не меняет', () => {
    open().close();
    installOld();
    const before = withRaw((db) => {
      closeGiant(db, 10);
      insertCard(db, 'cluster-moved', [['ats-adp-7', '7']]);
      db.prepare(
        "INSERT INTO vacancy_cluster_keys VALUES ('member', 'ats-adp-7:7', 'cluster-moved')",
      ).run();
      return restOfClosing(db);
    });
    expect(before.triggers).toHaveLength(3);
    expect([before.closed, before.created, before.moves].map((rows) => rows.length)).toEqual([
      1, 1, 1,
    ]);
    open().close();
    expect(withRaw(triggerSql)).toContain('CROSS JOIN');
    expect(withRaw(restOfClosing)).toEqual(before);
  });

  it('вторая служба, открытая до замены, продолжает писать и помечает по-новому', () => {
    open().close();
    installOld();
    withRaw((earlier) => {
      closeGiant(earlier, 10);
      insertCard(earlier, 'cluster-before', [['ats-adp-1', '1']]);
      const store = open();
      insertCard(earlier, 'cluster-after', [['ats-adp-2', '2']]);
      expect(triggerSql(earlier)).toContain('CROSS JOIN');
      expect(marked(earlier)).toEqual(['cluster-after', 'cluster-before']);
      store.close();
    });
  });

  it('пока базу пишет другая служба, замена ждёт недолго и не роняет старт', () => {
    open().close();
    installOld();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    withRaw((writer) => {
      writer.exec('BEGIN IMMEDIATE');
      const startedAt = performance.now();
      withRaw(replaceSlowClosedTrigger);
      expect(performance.now() - startedAt).toBeLessThan(3_000);
      writer.exec('ROLLBACK');
      expect(triggerSql(writer)).not.toContain('CROSS JOIN');
    });
    expect(warn.mock.calls.flat().join()).toContain('closed_trigger_not_replaced');
    withRaw(replaceSlowClosedTrigger);
    expect(withRaw(triggerSql)).toContain('CROSS JOIN');
  });
});
