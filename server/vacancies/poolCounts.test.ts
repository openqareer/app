import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { VACANCY_POOL_INDEX_TABLE } from '../data/sqliteSchema';
import {
  ensurePoolCounts,
  isPoolCountsReady,
  readPoolCounts,
  readPoolCountsTable,
  reconcilePoolCounts,
  scanPoolCounts,
  seedPoolCountsBatch,
} from './poolCounts';

function openDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_POOL_INDEX_TABLE);
  return db;
}

let counter = 0;
function insert(
  db: DatabaseSync,
  source: string,
  over: { remote?: number | null; active?: number; expired?: number } = {},
) {
  counter += 1;
  db.prepare(
    `INSERT INTO vacancy_pool_index (id, source_id, is_active, is_remote, url, search_text, expired)
     VALUES (?, ?, ?, ?, 'u', '', ?)`,
  ).run(`v${counter}`, source, over.active ?? 1, over.remote ?? 0, over.expired ?? 0);
  return `v${counter}`;
}

const upsert = (db: DatabaseSync, id: string, source: string, active: number, remote: number) =>
  db
    .prepare(
      `INSERT INTO vacancy_pool_index (id, source_id, is_active, is_remote, url, search_text)
       VALUES (?1, ?2, ?3, ?4, 'u', '')
       ON CONFLICT(id) DO UPDATE SET source_id = excluded.source_id, is_active = excluded.is_active,
         is_remote = excluded.is_remote`,
    )
    .run(id, source, active, remote);

function seedAll(db: DatabaseSync, limit = 3): number {
  let batches = 0;
  while (!seedPoolCountsBatch(db, limit).completed) batches += 1;
  return batches;
}

const same = (db: DatabaseSync) => {
  expect(readPoolCountsTable(db)).toEqual(scanPoolCounts(db));
  expect(reconcilePoolCounts(db)).toMatchObject({
    ready: true,
    activeDiff: 0,
    remoteDiff: 0,
    sourcesDiffering: 0,
  });
};

afterEach(() => {
  delete process.env.OPENQAREER_POOL_COUNTS_READ;
});

describe('счётчики пула по источникам (B840)', () => {
  it('заполнение порциями даёт тот же итог, что скан, и завершается', () => {
    const db = openDb();
    for (let i = 0; i < 20; i += 1) insert(db, i % 2 ? 'a' : 'b', { remote: i % 3 === 0 ? 1 : 0 });
    insert(db, 'a', { active: 0 });
    insert(db, 'a', { expired: 1 });
    ensurePoolCounts(db);
    expect(isPoolCountsReady(db)).toBe(false);
    expect(seedAll(db)).toBeGreaterThan(1);
    expect(isPoolCountsReady(db)).toBe(true);
    same(db);
  });

  it('записи во время заполнения (до и после курсора) не дают дрейфа', () => {
    const db = openDb();
    const ids = Array.from({ length: 12 }, (_, i) => insert(db, i % 2 ? 'a' : 'b'));
    ensurePoolCounts(db);
    seedPoolCountsBatch(db, 4); // курсор после первых четырёх строк
    insert(db, 'c'); // новая строка выше курсора
    upsert(db, ids[0]!, 'z', 1, 1); // ниже курсора: источник и удалёнка меняются
    upsert(db, ids[10]!, 'z', 0, 0); // выше курсора: становится неактивной
    db.prepare('UPDATE vacancy_pool_index SET expired = 1 WHERE id = ?').run(ids[1]!);
    db.prepare('UPDATE vacancy_pool_index SET expired = 1 WHERE id = ?').run(ids[11]!);
    db.prepare('DELETE FROM vacancy_pool_index WHERE id = ?').run(ids[2]!);
    db.prepare('DELETE FROM vacancy_pool_index WHERE id = ?').run(ids[9]!);
    seedAll(db, 5);
    insert(db, 'c', { remote: 1 }); // после завершения считают триггеры
    db.prepare('UPDATE vacancy_pool_index SET expired = 0 WHERE id = ?').run(ids[1]!);
    same(db);
  });

  it('повторная запись той же строки счётчик не двигает; снова видимая строка — двигает', () => {
    const db = openDb();
    const id = insert(db, 'a');
    ensurePoolCounts(db);
    seedAll(db);
    upsert(db, id, 'a', 1, 0);
    upsert(db, id, 'a', 1, 0);
    expect(readPoolCountsTable(db).bySource.get('a')).toBe(1);
    upsert(db, id, 'a', 0, 0);
    expect(readPoolCountsTable(db).bySource.has('a')).toBe(false);
    upsert(db, id, 'a', 1, 0);
    same(db);
  });

  it('INSERT OR REPLACE пул не использует; если бы использовал, сверка бы это показала', () => {
    const db = openDb();
    const id = insert(db, 'a');
    ensurePoolCounts(db);
    seedAll(db);
    db.prepare(
      `INSERT OR REPLACE INTO vacancy_pool_index (id, source_id, is_active, is_remote, url, search_text)
       VALUES (?, 'b', 1, 0, 'u', '')`,
    ).run(id);
    // Без recursive_triggers удаление при замене триггеры не вызывает: счётчик «a» остался завышен.
    expect(reconcilePoolCounts(db).sourcesDiffering).toBeGreaterThan(0);
  });

  it('читает из счётчиков только по флагу и после заполнения', () => {
    const db = openDb();
    insert(db, 'a');
    ensurePoolCounts(db);
    process.env.OPENQAREER_POOL_COUNTS_READ = '1';
    insert(db, 'a'); // заполнение не завершено: счётчики неполные, чтение идёт сканом
    expect(readPoolCounts(db).active).toBe(2);
    seedAll(db);
    expect(readPoolCounts(db).active).toBe(2);
    db.exec('UPDATE pool_source_counts SET active = active + 100');
    expect(readPoolCounts(db).active).toBeGreaterThan(100);
    delete process.env.OPENQAREER_POOL_COUNTS_READ;
    expect(readPoolCounts(db).active).toBe(2);
  });

  it('сверка до готовности ничего не утверждает', () => {
    const db = openDb();
    insert(db, 'a');
    ensurePoolCounts(db);
    expect(reconcilePoolCounts(db)).toMatchObject({ ready: false });
  });
});
