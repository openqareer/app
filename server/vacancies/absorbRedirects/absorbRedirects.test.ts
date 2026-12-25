import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { vacancyKey } from '../../../shared/vacancyCatalogRoutes';
import type { UnifiedVacancy, VacancyCluster } from '../../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from '../vacancyDeduplicator';
import type { AbsorbRedirectMode, AbsorbTally } from './absorbRedirects';
import { repairAbsorbedTargets } from './absorbRedirectRepair';

function vacancy(id: string): UnifiedVacancy {
  const url = `https://jobs.example.com/${id}`;
  return {
    id: `src-a:${id}`,
    fingerprint: `fp-${id}`,
    title: `Engineer ${id}`,
    company: 'Example',
    description: 'Build things',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src-a',
      sourceUrl: url,
      externalId: id,
      observedAt: '2026-12-24T00:00:00.000Z',
    },
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
  };
}

const card = (id: string) => `cluster-src-a:${id}`;
const cluster = (id: string) => createClusterFromVacancy(vacancy(id));
/** Оставшаяся карточка уже держит источник поглощённой, как после `absorbCluster`. */
function keptWith(...ids: readonly string[]): VacancyCluster {
  const kept = cluster('kept');
  for (const id of ids) mergeVacancyIntoCluster(kept, vacancy(id));
  return kept;
}

let store: SqliteVacancyPoolStore | undefined;
const onAbsorb = vi.fn<(tally: AbsorbTally) => void>();
afterEach(() => {
  store?.close();
  onAbsorb.mockClear();
});

function seed(mode: AbsorbRedirectMode, ...ids: readonly string[]): DatabaseSync {
  store = new SqliteVacancyPoolStore({
    databasePath: ':memory:',
    absorbRedirects: { mode, onAbsorb },
  });
  store.saveClusters([cluster('kept'), ...ids.map(cluster)]);
  return (store as unknown as { database: DatabaseSync }).database;
}

const redirects = (db: DatabaseSync) =>
  Object.fromEntries(
    (
      db
        .prepare('SELECT old_key AS k, new_cluster_id AS id FROM vacancy_catalog_redirects')
        .all() as { k: string; id: string }[]
    ).map((row) => [row.k, row.id]),
  );
const addRedirect = (db: DatabaseSync, oldKey: string, target: string) =>
  db
    .prepare("INSERT INTO vacancy_catalog_redirects VALUES (?, ?, ?, ?, 'split-1', 1)")
    .run(oldKey, `/old/${oldKey}`, target, vacancyKey(target));
const pathOf = (db: DatabaseSync, id: string) =>
  (
    db.prepare('SELECT path FROM catalog_entries WHERE cluster_id = ?').get(id) as
      { path: string } | undefined
  )?.path;
const journal = (db: DatabaseSync) =>
  db.prepare('SELECT reason, old_key, before_json FROM absorb_redirect_journal ORDER BY id').all();

describe('переход со страницы поглощённой карточки (B959)', () => {
  it('адрес поглощённой и прежние переходы на неё ведут на оставшуюся за один шаг', () => {
    const db = seed('on', 'gone');
    const oldPath = pathOf(db, card('gone'));
    addRedirect(db, 'older', card('gone'));
    store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
    expect(redirects(db)).toEqual({
      older: card('kept'),
      [vacancyKey(card('gone'))]: card('kept'),
    });
    expect(
      db
        .prepare('SELECT old_path FROM vacancy_catalog_redirects WHERE old_key = ?')
        .get(vacancyKey(card('gone'))),
    ).toEqual({ old_path: oldPath });
    expect(journal(db)).toEqual([
      { reason: 'moved', old_key: 'older', before_json: expect.stringContaining(card('gone')) },
      { reason: 'written', old_key: vacancyKey(card('gone')), before_json: null },
    ]);
    expect(onAbsorb).toHaveBeenCalledWith({
      absorbed: 1,
      moved: 1,
      written: 1,
      keptClosed: 0,
      addressTaken: 0,
    });
  });

  it('страница оставшейся закрыта: новый переход не пишется, прежние переставлены', () => {
    const db = seed('on', 'gone');
    addRedirect(db, 'older', card('gone'));
    const kept = { ...keptWith('gone'), status: 'archived' as const };
    store!.mergeClusters([{ kept, goneIds: [card('gone')] }]);
    expect(redirects(db)).toEqual({ older: card('kept') });
    expect(onAbsorb.mock.calls[0]![0]).toMatchObject({ written: 0, keptClosed: 1 });
  });

  it('поглощённая вернулась: её переход удалён, страница снова её', () => {
    const db = seed('on', 'gone', 'other');
    const oldPath = pathOf(db, card('gone'));
    store!.mergeClusters([
      { kept: keptWith('gone', 'other'), goneIds: [card('gone'), card('other')] },
    ]);
    expect(pathOf(db, card('gone'))).toBeUndefined();
    store!.saveClusters([cluster('gone')]);
    expect(pathOf(db, card('gone'))).toBe(oldPath);
    expect(redirects(db)).toEqual({ [vacancyKey(card('other'))]: card('kept') });
  });

  it('карточку, чей адрес отдан разбиением, запись страницы по-прежнему не возвращает', () => {
    const db = seed('on', 'gone');
    db.prepare("INSERT INTO vacancy_catalog_redirects VALUES (?, ?, ?, 'x', 'split-1', 1)").run(
      vacancyKey(card('gone')),
      pathOf(db, card('gone'))!,
      card('kept'),
    );
    store!.saveClusters([cluster('gone')]);
    expect(pathOf(db, card('gone'))).toBeUndefined();
  });

  it('занятый ключ адреса не перезаписывается', () => {
    const db = seed('on', 'gone', 'third');
    addRedirect(db, vacancyKey(card('gone')), card('third'));
    store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
    expect(redirects(db)).toEqual({ [vacancyKey(card('gone'))]: card('third') });
    expect(onAbsorb.mock.calls[0]![0]).toMatchObject({ written: 0, addressTaken: 1 });
  });

  it('count только считает, off не делает ничего', () => {
    const counted = seed('count', 'gone');
    addRedirect(counted, 'older', card('gone'));
    store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
    expect(redirects(counted)).toEqual({ older: card('gone') });
    expect(onAbsorb.mock.calls[0]![0]).toMatchObject({ absorbed: 1, moved: 1, written: 1 });
    store!.close();
    onAbsorb.mockClear();
    const off = seed('off', 'gone');
    store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
    expect(redirects(off)).toEqual({});
    expect(onAbsorb).not.toHaveBeenCalled();
  });
});

describe('прежние переходы на поглощённые карточки (B959)', () => {
  function dangling(): DatabaseSync {
    const db = seed('off', 'gone', 'dead');
    for (const [key, id] of [
      ['a', 'gone'],
      ['b', 'dead'],
      ['c', 'kept'],
    ] as const)
      addRedirect(db, key, card(id));
    store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
    store!.deleteCluster(card('dead'));
    return db;
  }

  it('переставляет только те, чья вакансия открыта на другой карточке, и хранит прежнее', () => {
    const db = dangling();
    expect(repairAbsorbedTargets(db, 'count', '')).toMatchObject({ checked: 2, fixable: 1 });
    expect(redirects(db)).toMatchObject({ a: card('gone') });
    expect(repairAbsorbedTargets(db, 'on', '')).toMatchObject({ checked: 2, fixable: 1, last: '' });
    expect(redirects(db)).toEqual({ a: card('kept'), b: card('dead'), c: card('kept') });
    expect(journal(db)).toEqual([
      { reason: 'repaired', old_key: 'a', before_json: expect.stringContaining(card('gone')) },
    ]);
    expect(repairAbsorbedTargets(db, 'on', '')).toMatchObject({ checked: 1, fixable: 0 });
  });

  it('идёт порциями с места остановки', () => {
    const db = dangling();
    const first = repairAbsorbedTargets(db, 'on', '', { limit: 1 });
    expect(first).toMatchObject({ checked: 1, fixable: 1, last: 'a' });
    expect(repairAbsorbedTargets(db, 'on', first.last, { limit: 5 })).toMatchObject({
      checked: 1,
      fixable: 0,
      last: '',
    });
  });

  it('закрытую страницу целью не берёт', () => {
    const db = dangling();
    db.prepare("UPDATE catalog_entries SET status = 'archived' WHERE cluster_id = ?").run(
      card('kept'),
    );
    expect(repairAbsorbedTargets(db, 'on', '')).toMatchObject({ fixable: 0 });
  });
});
