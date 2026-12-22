import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIGRATION_35, VACANCY_POOL_INDEX_TABLE } from '../data/sqliteSchema';
import { SEMANTIC_COVER_INDEX } from '../data/titleParseSchema';
import { dropDuplicateIndexes, scheduleDuplicateIndexDrop } from './duplicateIndexDrop';

const OLD_INDEXES = `
  CREATE INDEX vacancy_semantic_match ON vacancy_semantic(function_code, published_ms DESC, id);
  CREATE INDEX vacancy_pool_match_recent ON vacancy_pool_index(published_ms DESC, id ASC)
    WHERE expired = 0 AND is_active = 1;`;

describe('удаление индексов-повторов (B878)', () => {
  let database: DatabaseSync;
  const log = { info: vi.fn(), error: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    database = new DatabaseSync(':memory:');
    database.exec(MIGRATION_35 + VACANCY_POOL_INDEX_TABLE + OLD_INDEXES);
    const semantic = database.prepare(
      'INSERT INTO vacancy_semantic (id, function_code, title_key, published_ms) VALUES (?, ?, ?, ?)',
    );
    const pool = database.prepare(
      `INSERT INTO vacancy_pool_index (id, source_id, published_ms, is_active, url, search_text)
       VALUES (?, 's', ?, 1, 'u', 't')`,
    );
    for (let n = 0; n < 900; n += 1) {
      // Треть строк делит одну дату: окно прогрева меньше такой группы.
      const ms = n % 3 === 0 ? 500 : n;
      semantic.run(`v${n}`, n % 2 ? 'eng' : 'sales', 't', n % 50 === 0 ? null : ms);
      pool.run(`v${n}`, ms);
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    database.close();
  });

  const indexes = () =>
    database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index'")
      .all()
      .map((row) => row.name);

  const run = (rows: number) => {
    let steps = 0;
    const pass = dropDuplicateIndexes(database, log, rows);
    while (!pass.next().done) steps += 1;
    return steps;
  };

  it('удаляет оба повтора окнами, возвращает страницы и оставляет замену и строки', () => {
    expect(run(20)).toBeGreaterThan(30);
    expect(indexes()).not.toContain('vacancy_semantic_match');
    expect(indexes()).not.toContain('vacancy_pool_match_recent');
    expect(indexes()).toEqual(
      expect.arrayContaining([SEMANTIC_COVER_INDEX, 'vacancy_pool_index_fresh']),
    );
    expect(log.info).toHaveBeenCalledTimes(2);
    for (const [details] of log.info.mock.calls) expect(details.freedPages).toBeGreaterThan(0);
    expect(database.prepare('SELECT count(*) AS n FROM vacancy_semantic').get()).toEqual({
      n: 900,
    });
    expect(database.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
  });

  it('второй проход ничего не делает', () => {
    run(100);
    vi.clearAllMocks();
    expect(run(100)).toBe(0);
    expect(log.info).not.toHaveBeenCalled();
  });

  it('без индекса-замены старый не трогает', () => {
    database.exec(`DROP INDEX ${SEMANTIC_COVER_INDEX}`);
    run(100);
    expect(indexes()).toContain('vacancy_semantic_match');
    expect(indexes()).not.toContain('vacancy_pool_match_recent');
    expect(log.error).toHaveBeenCalledWith(
      expect.objectContaining({ index: 'vacancy_semantic_match' }),
      'duplicate-index-kept',
    );
  });

  it('замена есть, но не читается — старый индекс остаётся', () => {
    const prepare = database.prepare.bind(database);
    vi.spyOn(database, 'prepare').mockImplementation((sql: string) => {
      if (sql.includes(`INDEXED BY ${SEMANTIC_COVER_INDEX}`)) throw new Error('disk I/O error');
      return prepare(sql);
    });
    expect(() => run(100)).toThrow('disk I/O error');
    expect(indexes()).toContain('vacancy_semantic_match');
    expect(log.info).not.toHaveBeenCalled();
  });

  it('за один ход проходит столько окон, сколько умещается в срок', () => {
    vi.useFakeTimers();
    const stop = scheduleDuplicateIndexDrop(database, log);
    vi.advanceTimersByTime(10 * 60_000);
    expect(indexes()).not.toContain('vacancy_semantic_match');
    expect(indexes()).not.toContain('vacancy_pool_match_recent');
    expect(vi.getTimerCount()).toBe(0);
    stop();
  });

  it('после срока отдаёт ход циклу событий и продолжает', () => {
    vi.useFakeTimers();
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 600));
    const stop = scheduleDuplicateIndexDrop(database, log);
    vi.advanceTimersByTime(10 * 60_000);
    expect(indexes()).toContain('vacancy_pool_match_recent');
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(1_000);
    expect(indexes()).not.toContain('vacancy_pool_match_recent');
    clock.mockRestore();
    stop();
  });

  it('прерванный прогрев индекс не теряет, сбой удаления повторяется позже', () => {
    vi.useFakeTimers();
    const exec = vi.spyOn(database, 'exec').mockImplementationOnce(() => {
      throw new Error('database is locked');
    });
    const stop = scheduleDuplicateIndexDrop(database, log);
    vi.advanceTimersByTime(11 * 60_000);
    expect(log.error).toHaveBeenCalledWith(
      expect.objectContaining({ errorName: 'Error' }),
      'duplicate-index-drop-failed',
    );
    expect(indexes()).toContain('vacancy_semantic_match');
    vi.advanceTimersByTime(11 * 60_000);
    expect(exec).toHaveBeenCalledTimes(3);
    expect(indexes()).not.toContain('vacancy_semantic_match');
    stop();
  });
});
