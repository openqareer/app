import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { LATE_TEXT_FAMILIES, isDetailTextSource } from './detailTextSources';
import { createPasses } from './textNeedFillSchedule';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createTextNeedFamilyFill } from './textNeedFamilyFill';
import { withWorkdayText } from './workdayDescriptions';

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

function open() {
  const directory = mkdtempSync(join(tmpdir(), 'text-need-family-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const database = (store as unknown as { database: DatabaseSync }).database;
  const queued = () =>
    database
      .prepare('SELECT id FROM vacancy_text_need ORDER BY id')
      .all()
      .map((row) => String(row.id));
  const fill = (prefixes: readonly string[]) =>
    createTextNeedFamilyFill(database, (operation) => operation(), prefixes);
  return { store, database, queued, fill };
}

const OBSERVED = '2026-12-20T00:00:00.000Z';

function vacancy(sourceId: string, n: number): UnifiedVacancy {
  const url = `https://recruiting.paylocity.com/Recruiting/Jobs/Details/${n}`;
  return {
    id: `${sourceId}:${n}`,
    fingerprint: `${sourceId}:${n}`,
    title: `Role ${n}`,
    company: 'Acme',
    description: '',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, sourceUrl: url, observedAt: OBSERVED },
    publishedAt: OBSERVED,
    status: 'active',
  };
}

const A = 'ats-paylocity-aaa';
const B = 'ats-paylocity-bbb';
const BREEZY = 'ats-breezy-acme';

describe('B886: старые вакансии площадок с новым чтецом попадают в очередь', () => {
  it('повторный опрос с неизменившейся вакансией ставит её в очередь', () => {
    const { store, database, queued } = open();
    store.mergeSourceSlice(A, [vacancy(A, 1)]);
    database.exec('DELETE FROM vacancy_text_need');
    store.mergeSourceSlice(A, [vacancy(A, 1)]);
    expect(queued()).toEqual([`${A}:1`]);

    database.exec('DELETE FROM vacancy_text_need');
    store.replaceSourceSlice(A, [vacancy(A, 1)]);
    expect(queued()).toEqual([`${A}:1`]);
  });

  it('проход берёт все доски своих площадок без текста и не трогает остальные', () => {
    const { store, database, queued, fill } = open();
    store.mergeSourceSlice(A, [
      ...[1, 2, 3].map((n) => vacancy(A, n)),
      withWorkdayText(vacancy(A, 4), 'Готовый текст'),
    ]);
    store.mergeSourceSlice(B, [vacancy(B, 5), vacancy(B, 6)]);
    store.markExpired([`${B}:6`], OBSERVED);
    store.mergeSourceSlice(BREEZY, [vacancy(BREEZY, 7)]);
    store.mergeSourceSlice('ats-workday-acme', [vacancy('ats-workday-acme', 8)]);
    database.exec('DELETE FROM vacancy_text_need');

    // Каждый вызов — новый проход, как после перезапуска: место берётся из базы.
    let calls = 0;
    let checked = 0;
    for (let done = false; !done && calls < 50; calls += 1) {
      const slice = fill(['ats-paylocity-', 'ats-breezy-'])(0, 2);
      done = slice.done;
      checked += slice.checked;
    }
    expect(calls).toBeLessThan(50);
    expect(checked).toBe(6);
    expect(queued()).toEqual([`${BREEZY}:7`, `${A}:1`, `${A}:2`, `${A}:3`, `${B}:5`]);
  });

  it('площадка, добавленная в список позже, проходится, а готовые не повторяются', () => {
    const { store, database, queued, fill } = open();
    store.mergeSourceSlice(A, [vacancy(A, 1)]);
    store.mergeSourceSlice(BREEZY, [vacancy(BREEZY, 2)]);
    const run = (prefixes: readonly string[]) => {
      const next = fill(prefixes);
      while (!next().done);
    };
    run(['ats-paylocity-']);
    database.exec('DELETE FROM vacancy_text_need');
    run(['ats-paylocity-', 'ats-breezy-']);
    expect(queued()).toEqual([`${BREEZY}:2`]);
  });

  it('расписание проходит площадки, затем все строки, и заканчивает один раз', () => {
    const { store, database, queued } = open();
    const workday = 'ats-workday-acme';
    store.mergeSourceSlice(A, [vacancy(A, 1)]);
    store.mergeSourceSlice(workday, [vacancy(workday, 2)]);
    database.exec('DELETE FROM vacancy_text_need');
    const step = createPasses(database);
    const passes: string[] = [];
    for (let slice = step(); ; slice = step()) {
      passes.push(slice.pass);
      if (slice.done) break;
    }
    expect([...new Set(passes)]).toEqual(['families', 'all']);
    expect(queued()).toEqual([`${A}:1`, `${workday}:2`]);
  });

  it('у каждой площадки из списка есть чтец', () => {
    for (const prefix of LATE_TEXT_FAMILIES) expect(isDetailTextSource(`${prefix}acme`)).toBe(true);
  });
});
