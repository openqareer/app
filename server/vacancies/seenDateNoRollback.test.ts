import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { clusterVacancies } from './vacancyDeduplicator';
import { withWorkdayText } from './workdayText';

const SOURCE = 'ats-breezy-critical-software';
const ID = `${SOURCE}:bcacfab0c2e301`;
const URL_OF = 'https://critical-software.breezy.hr/p/bcacfab0c2e301';
const DAY = 86_400_000;
const TEXT = 'Full text of the posting with TypeScript. '.repeat(20);

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

const firstRead = new Date(Date.now() - 6.5 * DAY).toISOString();
const secondRead = new Date(Date.now() - DAY).toISOString();

function card(observedAt: string, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  return {
    id: ID,
    fingerprint: 'fp',
    title: 'Senior OT Cybersecurity Engineer',
    company: 'Critical Software',
    description: 'Senior OT Cybersecurity Engineer',
    requiredSkills: [],
    url: URL_OF,
    provenance: {
      sourceType: 'json_api',
      sourceId: SOURCE,
      sourceUrl: URL_OF,
      externalId: 'bcacfab0c2e301',
      observedAt,
    },
    publishedAt: '2026-12-23T11:53:36.904Z',
    status: 'active',
    ...over,
  };
}

/** Первое чтение со сведением, потом повторное: запись «видели», дата внутри неё старая. */
function readTwice() {
  const directory = mkdtempSync(join(tmpdir(), 'vacancy-seen-'));
  directories.push(directory);
  const path = join(directory, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath: path });
  stores.push(store);
  store.replaceSourceSlice(SOURCE, [card(firstRead)]);
  store.upsertCluster(clusterVacancies([card(firstRead)])[0]!);
  const run = <T>(work: (database: DatabaseSync) => T): T => {
    const database = new DatabaseSync(path);
    try {
      return work(database);
    } finally {
      database.close();
    }
  };
  run((database) =>
    database
      .prepare(
        `INSERT OR REPLACE INTO vacancy_semantic
           (id, function_code, level_rank, title_key, published_ms, is_remote)
         VALUES (?, 'x', 0, 'x', ?, 0)`,
      )
      .run(ID, Date.parse(firstRead)),
  );
  store.replaceSourceSlice(SOURCE, [card(secondRead)]);
  const dates = () =>
    run(
      (database) =>
        database
          .prepare(
            `SELECT i.observed_ms AS seen, i.published_ms AS fresh, s.published_ms AS semantic
               FROM vacancy_pool_index i JOIN vacancy_semantic s ON s.id = i.id WHERE i.id = ?`,
          )
          .get(ID) as { seen: number; fresh: number; semantic: number },
    );
  return { store, dates };
}

describe('B911: более старая запись не возвращает дату «видели» назад', () => {
  it('дочитка текста оставляет дату последнего чтения', () => {
    const { store, dates } = readTwice();
    const before = dates();
    expect(before.seen).toBe(Date.parse(secondRead));

    store.mergeSourceSlice(SOURCE, [withWorkdayText(store.getVacancy(ID)!, TEXT)]);

    expect(store.getVacancy(ID)!.fullDescription).toBe(TEXT);
    const after = dates();
    expect(after.seen).toBe(before.seen);
    expect(after.fresh).toBe(before.fresh);
    expect(after.semantic).toBeGreaterThanOrEqual(Date.parse(firstRead));
    expect(after.semantic).toBe(after.fresh);
  });

  it('перезапись той же записи без изменений не откатывает дату', () => {
    const { store, dates } = readTwice();

    store.mergeSourceSlice(SOURCE, [store.getVacancy(ID)!]);

    expect(dates().seen).toBe(Date.parse(secondRead));
    expect(dates().fresh).toBe(Date.parse(secondRead));
  });

  it('отметка с прошедшим временем не откатывает дату', () => {
    const { store, dates } = readTwice();

    store.markSeen([ID], Date.parse(firstRead));

    expect(dates().seen).toBe(Date.parse(secondRead));
  });

  it.each<[string, Partial<UnifiedVacancy>]>([
    ['той же записью', {}],
    ['изменившейся записью', { title: 'Lead OT Cybersecurity Engineer' }],
  ])('новое чтение %s двигает дату вперёд', (_, over) => {
    const { store, dates } = readTwice();
    const thirdRead = new Date().toISOString();

    store.replaceSourceSlice(SOURCE, [card(thirdRead, over)]);

    expect(dates().seen).toBe(Date.parse(thirdRead));
    expect(dates().fresh).toBe(Date.parse(thirdRead));
  });

  it('отметка «видели сейчас» двигает дату вперёд', () => {
    const { store, dates } = readTwice();
    const now = Date.now();

    store.markSeen([ID], now);

    expect(dates().seen).toBe(now);
    expect(dates().fresh).toBe(now);
    expect(dates().semantic).toBe(now);
  });
});
