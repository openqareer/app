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
  const store = new SqliteVacancyPoolStore({ databasePath: join(dir, 'pool.db') });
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
