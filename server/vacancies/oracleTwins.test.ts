import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

const HOST = 'eify.fa.us6.oraclecloud.com';
const MAIN = `ats-oracle-${HOST}/CX_1004`;
const LOWER = `ats-oracle-${HOST}/cx_1004`;
const FREEHIRE = 'src-fh-oracle-eify-fa-us6-oraclecloud-com-jobsearch';
const OTHER_HOST = 'ats-oracle-ejvp.fa.us2.oraclecloud.com/CX_1';
const dirs: string[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true }));
});

const vacancy = (sourceId: string, number: string): UnifiedVacancy =>
  ({
    id: `${sourceId}:${number}`,
    title: `Nurse ${number}`,
    company: 'Springfield Clinic',
    publishedAt: '2026-12-20T00:00:00.000Z',
    status: 'active',
    description: '',
    url: `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX_1004/job/${number}`,
    provenance: { sourceId, externalId: number, observedAt: '2026-12-24T00:00:00.000Z' },
  }) as unknown as UnifiedVacancy;

function storeWith(...held: readonly (readonly [string, readonly string[]])[]) {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  const dir = mkdtempSync(join(tmpdir(), 'oq-oracle-'));
  dirs.push(dir);
  const store = new SqliteVacancyPoolStore({
    databasePath: join(dir, 'pool.db'),
    // Часы берутся при каждом вызове: тест двигает их подменой Date.now.
    now: () => Date.now(),
  });
  for (const [sourceId, numbers] of held) {
    store.replaceSourceSlice(
      sourceId,
      numbers.map((number) => vacancy(sourceId, number)),
    );
    store.saveSourceState({
      sourceId,
      itemsFoundTotal: numbers.length,
      itemsActiveTotal: numbers.length,
    });
  }
  return store;
}

const skipped = (store: SqliteVacancyPoolStore, sourceId: string, numbers: readonly string[]) => [
  ...store.refusedIntake(numbers.map((number) => vacancy(sourceId, number))).elsewhere,
];

describe('B910: одна вакансия Oracle под несколькими досками узла', () => {
  it('не заводит вторую запись, а вакансию только этого раздела берёт', () => {
    const store = storeWith([MAIN, ['1', '2']]);
    expect(skipped(store, LOWER, ['1', '2', '3'])).toEqual([`${LOWER}:1`, `${LOWER}:2`]);
  });

  it('узнаёт узел в обе стороны между ats- и src-fh-', () => {
    expect(skipped(storeWith([MAIN, ['1']]), FREEHIRE, ['1', '2'])).toEqual([`${FREEHIRE}:1`]);
    expect(skipped(storeWith([FREEHIRE, ['1']]), MAIN, ['1', '2'])).toEqual([`${MAIN}:1`]);
  });

  it('уже записанную копию не трогает: чтение доски её не закрывает', () => {
    const store = storeWith([MAIN, ['1']], [LOWER, ['1']]);
    expect(skipped(store, LOWER, ['1'])).toEqual([]);
  });

  it('берёт вакансию, когда на другой доске она закрыта', () => {
    const store = storeWith([MAIN, ['1']]);
    store.markExpired([`${MAIN}:1`], '2026-12-23T00:00:00.000Z');
    expect(skipped(store, LOWER, ['1'])).toEqual([]);
  });

  it('берёт вакансию, от которой на другой доске осталась только строка индекса', () => {
    const store = storeWith([MAIN, ['1', '2']]);
    const database = new DatabaseSync(join(dirs.at(-1)!, 'pool.db'));
    database.prepare('DELETE FROM vacancy_pool WHERE id = ?').run(`${MAIN}:1`);
    const left = database.prepare('SELECT expired FROM vacancy_pool_index WHERE id = ?');
    expect(left.get(`${MAIN}:1`)).toEqual({ expired: 0 });
    database.close();
    expect(skipped(store, LOWER, ['1', '2'])).toEqual([`${LOWER}:2`]);
  });

  it('тот же номер другого узла и другой системы — другая вакансия', () => {
    const store = storeWith([OTHER_HOST, ['1']], ['ats-icims-acme', ['1']]);
    expect(skipped(store, MAIN, ['1'])).toEqual([]);
    expect(skipped(store, 'ats-icims-other', ['1'])).toEqual([]);
  });
});

describe('B973: запись, которую держит одна доска, не стареет, пока вакансию показывает другая', () => {
  const NOW = Date.parse('2026-12-24T00:00:00.000Z');
  const DAY = 24 * 60 * 60_000;
  const read = (sourceId: string, numbers: readonly string[]) =>
    numbers.map((number) => vacancy(sourceId, number));
  const at = (days: number) => vi.spyOn(Date, 'now').mockReturnValue(NOW + days * DAY);
  const row = (id: string) => {
    const database = new DatabaseSync(join(dirs.at(-1)!, 'pool.db'));
    const found = database
      .prepare(
        `SELECT i.observed_ms AS seen, i.published_ms AS fresh, p.stored_at AS stored
           FROM vacancy_pool_index i JOIN vacancy_pool p ON p.id = i.id WHERE i.id = ?`,
      )
      .get(id) as { seen: number; fresh: number; stored: string };
    database.close();
    return found;
  };

  it('отмечает держателя, но не дату записи: очередь пропавших спросит его как прежде', () => {
    const store = storeWith([MAIN, ['1', '2']]);
    const { stored } = row(`${MAIN}:1`);
    at(5);
    const { holders } = store.refusedIntake(read(LOWER, ['1']));
    expect(holders).toEqual([`${MAIN}:1`]);
    expect(store.markHoldersSeen(holders, NOW + 5 * DAY)).toBe(1);
    expect(row(`${MAIN}:1`)).toEqual({ seen: NOW + 5 * DAY, fresh: NOW + 5 * DAY, stored });
    // Которую никто не показал, не освежает никто.
    expect(row(`${MAIN}:2`).seen).toBe(NOW);
  });

  it('пишет не чаще раза в сутки', () => {
    const store = storeWith([MAIN, ['1']]);
    at(0.9);
    expect(store.refusedIntake(read(LOWER, ['1'])).holders).toEqual([]);
    at(1.1);
    expect(store.refusedIntake(read(LOWER, ['1'])).holders).toEqual([`${MAIN}:1`]);
    expect(store.markHoldersSeen([`${MAIN}:1`], NOW + 1.1 * DAY)).toBe(1);
    expect(store.markHoldersSeen([`${MAIN}:1`], NOW + 1.2 * DAY)).toBe(0);
    expect(store.refusedIntake(read(LOWER, ['1'])).holders).toEqual([]);
  });

  it('из нескольких держателей берёт того, кого видели последним', () => {
    const store = storeWith([MAIN, ['1']], [FREEHIRE, ['1']]);
    store.markHoldersSeen([`${FREEHIRE}:1`], NOW + 2 * DAY);
    at(4);
    expect(store.refusedIntake(read(LOWER, ['1'])).holders).toEqual([`${FREEHIRE}:1`]);
  });

  it('снятого держателя не освежает: вакансию берёт сама доска', () => {
    const store = storeWith([MAIN, ['1']]);
    store.markExpired([`${MAIN}:1`], '2026-12-25T00:00:00.000Z');
    at(5);
    const refused = store.refusedIntake(read(LOWER, ['1']));
    expect([refused.elsewhere.size, refused.holders]).toEqual([0, []]);
    expect(store.markHoldersSeen([`${MAIN}:1`], NOW + 5 * DAY)).toBe(0);
  });
});
