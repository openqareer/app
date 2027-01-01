/** B878: перенос строк подбора и удаление давно закрытых вакансий идут одновременно. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createExpiredPurge } from './expiredPurge';
import { PEOPLE_REFERENCES } from './expiredPurgeReferences';
import { readyForPurge } from './expiredPurgeTestHarness';
import { createMatchRowMove } from './matchRowMove';
import { matchPayload, parseMatchPayload } from './matchRowTable';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const SOURCE = 'ats-test';
const NOW = Date.parse('2026-12-16T00:00:00Z');
const OLD = '2026-12-01T00:00:00.000Z';
const RECENT = '2026-12-10T00:00:00.000Z';
const COUNT = 60;
const idOf = (n: number): string => `${SOURCE}:${n}x`;
/** Каждая третья закрыта давно, каждая десятая — недавно. */
const PURGED = Array.from({ length: COUNT }, (_, n) => n).filter((n) => n % 3 === 0);
const JUST_CLOSED = Array.from({ length: COUNT }, (_, n) => n).filter(
  (n) => n % 3 !== 0 && n % 10 === 1,
);

const vacancy = (n: number): UnifiedVacancy =>
  ({
    id: idOf(n),
    fingerprint: idOf(n),
    title: `Инженер ${n}`,
    company: 'Acme',
    location: n % 2 ? 'Москва' : 'Berlin',
    publishedAt: '2026-09-20T00:00:00.000Z',
    description: 'Описание '.repeat(50),
    requiredSkills: ['SQL'],
    status: 'active',
    url: `https://example.com/${n}x`,
    provenance: {
      sourceType: 'json_api',
      sourceId: SOURCE,
      sourceUrl: `https://example.com/${n}x`,
      externalId: `${n}x`,
      observedAt: '2026-09-20T00:00:00.000Z',
    },
  }) as unknown as UnifiedVacancy;

let directory: string;
let purging: DatabaseSync;
let moving: DatabaseSync;

/** Два соединения без ожидания: любая встреча на блокировке уронила бы тест. */
function connect(path: string): DatabaseSync {
  const database = new DatabaseSync(path);
  database.exec('PRAGMA busy_timeout = 0');
  return database;
}

const ids = (table: string): string[] =>
  (moving.prepare(`SELECT id FROM ${table} ORDER BY id`).all() as { id: string }[]).map(
    (row) => row.id,
  );
const projections = (): Map<string, unknown> =>
  new Map(
    (
      moving
        .prepare(`SELECT i.id, ${matchPayload('i.id')} AS payload FROM vacancy_pool_index i`)
        .all() as { id: string; payload: string }[]
    ).map((row) => [row.id, parseMatchPayload(row.payload)]),
  );
const facts = (): Map<string, unknown> =>
  new Map(
    moving
      .prepare('SELECT * FROM vacancy_match_facts')
      .all()
      .map((r) => [String(r.id), r]),
  );
const without = (rows: Map<string, unknown>, gone: readonly string[]) =>
  new Map([...rows].filter(([id]) => !gone.includes(id)));

function finish(mode: 'on' | 'back'): void {
  const move = createMatchRowMove(moving, mode);
  while (!move.step(500).state.done);
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'oq-move-purge-'));
  const path = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath: path });
  store.replaceSourceSlice(
    SOURCE,
    Array.from({ length: COUNT }, (_, n) => vacancy(n)),
  );
  store.saveSourceState({
    sourceId: SOURCE,
    lastStatus: 'healthy',
    lastSyncAt: new Date(NOW).toISOString(),
    itemsFoundTotal: 1,
    itemsActiveTotal: 1,
  });
  store.markExpired(PURGED.map(idOf), OLD);
  store.markExpired(JUST_CLOSED.map(idOf), RECENT);
  store.close();
  purging = connect(path);
  moving = connect(path);
  for (const [table, column] of PEOPLE_REFERENCES)
    moving.exec(`CREATE TABLE IF NOT EXISTS ${table} (${column} TEXT)`);
  readyForPurge(moving);
});

afterEach(() => {
  purging.close();
  moving.close();
  rmSync(directory, { recursive: true });
});

describe('перенос вместе с удалением закрытых (B878)', () => {
  it.each(['on', 'back'] as const)(
    '%s: порции вперемешку — закрытых нет нигде, остальные целы, ожидания нет',
    (mode) => {
      // Перед переносом все строки лежат в той таблице, из которой он забирает.
      finish(mode === 'on' ? 'back' : 'on');
      const gone = PURGED.map(idOf);
      const [before, factsBefore] = [without(projections(), gone), without(facts(), gone)];
      const [from, into] =
        mode === 'on'
          ? ['vacancy_cluster_input', 'vacancy_match_row']
          : ['vacancy_match_row', 'vacancy_cluster_input'];
      expect(ids(from!)).toHaveLength(COUNT);

      const move = createMatchRowMove(moving, mode);
      const purge = createExpiredPurge(purging, {
        mode: 'on',
        perDay: COUNT,
        total: COUNT,
        before: '2100-01-01',
        now: () => NOW,
        windowRows: 10,
        beforeRemove: () => move.step(7),
      });
      let removed = 0;
      for (let passed = false; !passed;) {
        const step = purge.step();
        [passed, removed] = [step.passFinished, step.removed];
        move.step(3);
      }
      while (!move.step(7).state.done);

      expect(removed).toBe(PURGED.length);
      expect(ids(from!)).toEqual([]);
      expect(ids(into!)).toEqual([...before.keys()].sort());
      expect(projections()).toEqual(before);
      expect(facts()).toEqual(factsBefore);
    },
  );

  it('вакансию, удалённую между чтением порции и её записью, перенос не возвращает', () => {
    finish('back');
    const purge = createExpiredPurge(purging, {
      mode: 'on',
      perDay: COUNT,
      total: COUNT,
      before: '2100-01-01',
      now: () => NOW,
    });
    const move = createMatchRowMove(moving, 'on');
    let step: unknown;
    const exec = moving.exec.bind(moving);
    const spy = vi.spyOn(moving, 'exec').mockImplementation((sql) => {
      if (sql === 'BEGIN IMMEDIATE' && !step) step = purge.step();
      exec(sql);
    });
    const { state } = move.step(COUNT);
    spy.mockRestore();

    expect(step).toBeDefined();
    expect(state).toMatchObject({ done: true, moved: COUNT - PURGED.length });
    expect(ids('vacancy_cluster_input')).toEqual([]);
    expect(ids('vacancy_match_row')).toEqual(ids('vacancy_pool_index'));
    expect(ids('vacancy_match_facts')).toEqual(ids('vacancy_pool_index'));
    expect(ids('vacancy_pool_index')).toHaveLength(COUNT - PURGED.length);
  });
});
