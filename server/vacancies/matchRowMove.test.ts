import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MIGRATION_35,
  VACANCY_CLUSTER_INPUT_TABLE,
  VACANCY_POOL_INDEX_TABLE,
} from '../data/sqliteSchema';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { backfillMatchFactsBatch, ensureMatchFacts } from './matchFactsTable';
import { createMatchRowMove, matchRowMoveMode, type MatchRowMoveState } from './matchRowMove';
import { nextRows, scheduleMatchRowMove } from './matchRowMoveSchedule';
import { MATCH_ROW_SCANS, matchPayload, parseMatchPayload } from './matchRowTable';
import { matchRowWriter } from './matchRowWriter';

const ROWS = 230;
const vacancy = (n: number, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy => ({
  id: `src-a:${n}x`,
  fingerprint: `src-a:${n}x`,
  title: `Инженер ${n}`,
  company: 'ООО Ромашка',
  description: 'Описание '.repeat(60),
  requiredSkills: ['SQL'],
  url: `https://jobs.example/${n}x`,
  provenance: {
    sourceType: 'json_api',
    sourceId: 'src-a',
    sourceUrl: `https://jobs.example/${n}x`,
    externalId: `${n}x`,
    observedAt: '2026-12-17T15:08:30.678Z',
  },
  publishedAt: '2026-12-01T00:00:00.000Z',
  status: 'active',
  location: n % 2 ? 'Москва' : 'Berlin',
  ...(n % 3 ? {} : { isRemote: true, remoteScope: n % 2 ? 'RU' : 'US' }),
  ...over,
});

let directory: string;
let database: DatabaseSync;
const open = () => new DatabaseSync(join(directory, 'pool.db'));

function putOld(target: DatabaseSync, v: UnifiedVacancy): void {
  target
    .prepare(
      `INSERT INTO vacancy_cluster_input VALUES (?, ?)
       ON CONFLICT(id) DO UPDATE SET cluster_json = excluded.cluster_json`,
    )
    .run(v.id, JSON.stringify(v));
}

const count = (table: string): number =>
  (database.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
const all = (): unknown[] =>
  (
    database
      .prepare(`SELECT ${matchPayload('i.id')} AS payload FROM vacancy_pool_index i ORDER BY id`)
      .all() as { payload: string }[]
  ).map((row) => parseMatchPayload(row.payload));
const facts = () => database.prepare('SELECT * FROM vacancy_match_facts ORDER BY id').all();
const saved = () =>
  database
    .prepare(
      "SELECT value, updated_at_ms AS at FROM maintenance_cursors WHERE name = 'match-row-move'",
    )
    .get() as { value: string; at: number } | undefined;

function finish(mode: 'on' | 'back', limit = 40): MatchRowMoveState {
  const move = createMatchRowMove(database, mode);
  for (;;) {
    const { state } = move.step(limit);
    if (state.done) return state;
  }
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'oq-move-'));
  database = open();
  database.exec('PRAGMA journal_mode = WAL');
  database.exec(MIGRATION_35 + VACANCY_POOL_INDEX_TABLE + VACANCY_CLUSTER_INPUT_TABLE);
  // Для расписания: по росту этой таблицы видно, что идёт загрузка текстов.
  database.exec('CREATE TABLE vacancy_pool_text (id TEXT PRIMARY KEY, pack BLOB NOT NULL) STRICT');
  ensureMatchFacts(database);
  const index = database.prepare(
    `INSERT INTO vacancy_pool_index (id, source_id, is_active, is_remote, url, search_text)
     VALUES (?, 'src-a', 1, ?, '', '')`,
  );
  for (let n = 0; n < ROWS; n += 1) {
    index.run(vacancy(n).id, vacancy(n).isRemote ? 1 : null);
    putOld(database, vacancy(n));
  }
  while (!backfillMatchFactsBatch(database, 500).completed) {
    /* до конца пула */
  }
});

afterEach(() => {
  vi.useRealTimers();
  database.close();
  rmSync(directory, { recursive: true });
});

describe('перенос строк подбора (B878)', () => {
  it('переносит всё: те же вакансии и факты, прежняя таблица пуста, место в свободных страницах', () => {
    const [before, factsBefore] = [all(), facts()];
    const pages = () =>
      (database.prepare('PRAGMA page_count').get() as { page_count: number }).page_count;
    const size = pages();
    const state = finish('on');
    expect(state).toMatchObject({ done: true, moved: ROWS });
    expect(state.freedPages).toBeGreaterThan(20);
    expect(pages()).toBeLessThanOrEqual(size + 2);
    expect(count('vacancy_cluster_input')).toBe(0);
    expect(all()).toEqual(before);
    expect(facts()).toEqual(factsBefore);
  });

  it('триггеры прошлого выпуска не портят ни строку, ни место', () => {
    const factsBefore = facts();
    database.exec(`CREATE TRIGGER vacancy_match_row_stale_delete
        AFTER DELETE ON vacancy_cluster_input
        BEGIN DELETE FROM vacancy_match_row WHERE id = OLD.id; END;
      CREATE TRIGGER vacancy_match_facts_input_delete AFTER DELETE ON vacancy_cluster_input
        BEGIN UPDATE vacancy_match_facts
          SET has_input = 0, location = NULL, remote_scope = NULL WHERE id = OLD.id; END;`);
    finish('on');
    expect(count('vacancy_match_row')).toBe(ROWS);
    expect(facts()).toEqual(factsBefore);
    // Строка, место и область на месте, а не просто «не изменились».
    expect(all()[3]).toMatchObject({ location: expect.any(String), title: expect.any(String) });
    const kept = `SELECT count(*) AS n FROM vacancy_match_facts
      WHERE has_input = 1 AND location IS NOT NULL AND (is_remote IS NULL OR remote_scope IS NOT NULL)`;
    expect(database.prepare(kept).get()).toEqual({ n: ROWS });
  });

  it('перезапуск продолжает с сохранённого места', () => {
    createMatchRowMove(database, 'on').step(50);
    expect(JSON.parse(saved()!.value)).toMatchObject({ done: false, moved: 50 });
    const step = createMatchRowMove(database, 'on').step(50);
    expect(step.state.moved).toBe(100);
    expect(count('vacancy_cluster_input')).toBe(ROWS - 100);
  });

  it('последняя порция сама ставит done', () => {
    const { state } = createMatchRowMove(database, 'on').step(ROWS);
    expect(state.done).toBe(true);
    expect(JSON.parse(saved()!.value).done).toBe(true);
  });

  it('строку, переписанную между чтением и замком, забирает следующий круг', () => {
    const other = open();
    const exec = database.exec.bind(database);
    const spy = vi.spyOn(database, 'exec').mockImplementation((sql) => {
      if (sql === 'BEGIN IMMEDIATE') {
        spy.mockRestore();
        putOld(other, vacancy(3, { title: 'Свежее' }));
      }
      exec(sql);
    });
    const move = createMatchRowMove(database, 'on');
    expect(move.step(ROWS).state).toMatchObject({ done: false, moved: ROWS - 1 });
    let { state } = move.step(ROWS);
    while (!state.done) state = move.step(ROWS).state;
    expect(all()).toContainEqual(vacancy(3, { title: 'Свежее' }));
    expect(count('vacancy_match_row')).toBe(ROWS);
    other.close();
  });

  it('строка, которую нельзя снять, не крутит перенос вечно', () => {
    database
      .prepare("INSERT INTO vacancy_cluster_input VALUES ('src-a:' || CAST(x'ff' AS TEXT), '{}')")
      .run();
    const move = createMatchRowMove(database, 'on');
    const steps = Array.from({ length: 6 }, () => move.step(ROWS + 1));
    const last = steps.find((step) => step.state.done)!;
    expect(last).toMatchObject({ leftover: true, state: { moved: ROWS } });
    expect(count('vacancy_cluster_input')).toBe(1);
    expect(JSON.parse(saved()!.value).done).toBe(true);
  });

  it('порция обрывается по времени замка и продолжается со следующей строки', () => {
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 10));
    const move = createMatchRowMove(database, 'on');
    const { state } = move.step(ROWS);
    expect(state.moved).toBeGreaterThan(0);
    expect(state.moved).toBeLessThan(20);
    clock.mockRestore();
    expect(finish('on').moved).toBe(ROWS);
  });

  it('обход двух таблиц во время переноса не теряет переехавшую строку', () => {
    const seen = new Set<string>();
    const move = createMatchRowMove(database, 'on');
    for (const { table, rows } of MATCH_ROW_SCANS) {
      const last = database.prepare(`SELECT coalesce(max(rowid), 0) AS n FROM ${table}`).get();
      const slice = database.prepare(rows);
      for (let from = 0; from < Number(last!.n); from += 50) {
        for (const row of slice.all(from, from + 50)) seen.add(String(row.id));
        move.step(90);
      }
    }
    expect(seen.size).toBe(ROWS);
  });

  it('нечитаемая строка переезжает как есть и не держит перенос', () => {
    database
      .prepare('UPDATE vacancy_cluster_input SET cluster_json = ? WHERE id = ?')
      .run('{broken', 'src-a:5x');
    expect(finish('on').done).toBe(true);
    expect(
      database.prepare("SELECT pack FROM vacancy_match_row WHERE id = 'src-a:5x'").get(),
    ).toEqual({ pack: '{broken' });
  });

  it('после отката прошлый выпуск снова пишет прежнюю таблицу — перенос начинается заново', () => {
    finish('on');
    putOld(database, vacancy(7, { title: 'После отката' }));
    expect(finish('on')).toMatchObject({ done: true, moved: ROWS + 1 });
    expect(all()).toContainEqual(vacancy(7, { title: 'После отката' }));
  });

  it('обратный ход возвращает прежнюю таблицу целиком', () => {
    const [before, factsBefore] = [all(), facts()];
    finish('on');
    matchRowWriter(database)('src-a:9x', vacancy(9, { title: 'Записано после переноса' }));
    expect(finish('back').done).toBe(true);
    expect(count('vacancy_match_row')).toBe(0);
    const old = database
      .prepare('SELECT cluster_json AS json FROM vacancy_cluster_input ORDER BY id')
      .all()
      .map((row) => JSON.parse(String(row.json)) as UnifiedVacancy);
    expect(old).toEqual(
      (before as UnifiedVacancy[]).map((v) =>
        v.id === 'src-a:9x' ? { ...v, title: 'Записано после переноса' } : v,
      ),
    );
    expect(facts()).toEqual(factsBefore);
  });
});

describe('расписание переноса (B878)', () => {
  const log = () => ({ info: vi.fn(), error: vi.fn() });

  it('режим берётся из настройки, по умолчанию выключен', () => {
    expect(['on', 'back', 'off', '1', undefined].map(matchRowMoveMode)).toEqual([
      'on',
      'back',
      'off',
      'off',
      'off',
    ]);
    vi.useFakeTimers();
    scheduleMatchRowMove(database, 'off', log());
    expect(vi.getTimerCount()).toBe(0);
  });

  it('доводит перенос до конца и больше не ставит таймер', () => {
    vi.useFakeTimers();
    const lines = log();
    scheduleMatchRowMove(database, 'on', lines);
    vi.advanceTimersByTime(59_000);
    expect(count('vacancy_cluster_input')).toBe(ROWS);
    vi.advanceTimersByTime(60_000);
    expect(count('vacancy_cluster_input')).toBe(0);
    expect(lines.info).toHaveBeenCalledWith(
      expect.objectContaining({ moved: ROWS, done: true }),
      'match-row-move-done',
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it('отложенная порция строк не трогает, но отметку обновляет', () => {
    vi.useFakeTimers();
    const lines = log();
    const stop = scheduleMatchRowMove(database, 'on', lines, { waiting: () => 'wal' });
    vi.advanceTimersByTime(60_000);
    const first = saved()!;
    vi.advanceTimersByTime(60_000);
    expect(JSON.parse(saved()!.value)).toMatchObject({ done: false, moved: 0 });
    expect(saved()!.at).toBeGreaterThan(first.at);
    expect(count('vacancy_cluster_input')).toBe(ROWS);
    stop();
  });

  it('занятая база удваивает паузу и не теряет ход', () => {
    vi.useFakeTimers();
    const lines = log();
    const other = open();
    database.exec('PRAGMA busy_timeout = 0');
    const stop = scheduleMatchRowMove(database, 'on', lines, { waiting: () => undefined });
    other.exec('BEGIN IMMEDIATE');
    vi.advanceTimersByTime(60_000 + 2_000 + 4_000);
    const pauses = lines.error.mock.calls.map(([details]) => (details as { pause: number }).pause);
    expect(pauses.slice(0, 2)).toEqual([2_000, 4_000]);
    other.exec('COMMIT');
    vi.advanceTimersByTime(120_000);
    expect(count('vacancy_cluster_input')).toBe(0);
    stop();
    other.close();
  });

  it('размер порции следует за временем замка', () => {
    expect([nextRows(200, 150), nextRows(200, 70), nextRows(200, 10)]).toEqual([100, 200, 250]);
    expect([nextRows(30, 500), nextRows(480, 1)]).toEqual([25, 500]);
  });
});
