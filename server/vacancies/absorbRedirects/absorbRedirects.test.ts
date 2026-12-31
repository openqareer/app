import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { vacancyKey } from '../../../shared/vacancyCatalogRoutes';
import type { UnifiedVacancy, VacancyCluster } from '../../domain/unifiedVacancy';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from '../vacancyDeduplicator';
import type { AbsorbRedirectMode, AbsorbTally } from './absorbRedirects';
import { createStorePack } from '../../storePack/storePack';
import { repairAbsorbedTargets } from './absorbRedirectRepair';
import { revertAbsorbRedirects } from './absorbRedirectRevert';
import { isSameAd } from './sameAd';

const AD = 'https://jobs.example.com/job/4460281';
/** У карточек одно объявление из разных источников; `alien*` похожа только текстом. */
function vacancy(id: string): UnifiedVacancy {
  const url = id.startsWith('alien')
    ? 'https://jobs.example.com/job/4460999'
    : `${AD}?utm_source=${id}`;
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
  const db = (store as unknown as { database: DatabaseSync }).database;
  const pool = db.prepare(
    "INSERT INTO vacancy_pool_index (id, source_id, is_active, url, search_text) VALUES (?, 'src-a', 1, ?, '')",
  );
  for (const { id, url } of ['kept', ...ids].map(vacancy)) pool.run(id, url);
  return db;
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
/** Старая страница в журнале разбиения: её объявление решает, куда вести адрес. */
const splitPage = (db: DatabaseSync, key: string, id: string) =>
  db
    .prepare(
      `INSERT INTO cluster_split_journal (step_id, old_cluster_id, old_rowid, old_fingerprint, old_title,
         old_company, old_cluster_json, old_items_count, old_updated_at, old_keys_json, old_catalog_json,
         new_piece_ids_json, created_at) VALUES ('split-1', ?, 1, '', '', '', '{}', 1, 1, '[]', ?, '[]', 1)`,
    )
    .run(
      key,
      JSON.stringify({ catalog_entries: [{ entry_key: key, source_url: vacancy(id).url }] }),
    );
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
      otherAd: 0,
      keptClosed: 0,
      addressTaken: 0,
    });
  });

  it('общий только текст: ни нового перехода, ни перестановки прежних', () => {
    const db = seed('on', 'alien');
    addRedirect(db, 'older', card('alien'));
    store!.mergeClusters([{ kept: keptWith('alien'), goneIds: [card('alien')] }]);
    expect(redirects(db)).toEqual({ older: card('alien') });
    expect(onAbsorb.mock.calls[0]![0]).toMatchObject({
      absorbed: 1,
      moved: 0,
      written: 0,
      otherAd: 1,
    });
  });

  it('прежний переход вёл на другую вакансию поглощённой: остаётся как был', () => {
    const db = seed('on', 'gone');
    db.prepare('UPDATE vacancy_pool_index SET url = ? WHERE id = ?').run(
      vacancy('alien').url,
      'src-a:gone',
    );
    addRedirect(db, 'older', card('gone'));
    store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
    expect(redirects(db)).toEqual({
      older: card('gone'),
      [vacancyKey(card('gone'))]: card('kept'),
    });
  });

  it('back убирает записанное и возвращает переставленное', () => {
    const db = seed('on', 'gone');
    addRedirect(db, 'older', card('gone'));
    store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
    expect(revertAbsorbRedirects(db, 1)).toEqual({ restored: 1, changed: 0, left: 1 });
    expect(revertAbsorbRedirects(db)).toEqual({ restored: 1, changed: 0, left: 0 });
    expect(redirects(db)).toEqual({ older: card('gone') });
  });

  it('back не трогает переход, который с тех пор сняли', () => {
    const db = seed('on', 'gone');
    store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
    store!.saveClusters([cluster('gone')]);
    expect(revertAbsorbRedirects(db)).toEqual({ restored: 0, changed: 1, left: 0 });
    expect(pathOf(db, card('gone'))).toBeDefined();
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
    for (const mode of ['off', 'back'] as const) {
      const idle = seed(mode, 'gone');
      store!.mergeClusters([{ kept: keptWith('gone'), goneIds: [card('gone')] }]);
      expect(redirects(idle)).toEqual({});
      store!.close();
    }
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
    ] as const) {
      addRedirect(db, key, card(id));
      splitPage(db, key, id);
    }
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

  it('по сжатому журналу переставляет то же самое (B878)', () => {
    const db = dangling();
    db.prepare('UPDATE cluster_split_journal SET old_cluster_json = ?').run(
      JSON.stringify({ text: 'описание '.repeat(100) }),
    );
    const pack = createStorePack(db, 'on');
    let state = pack.step(10).state;
    while (!state.done) state = pack.step(10).state;
    expect(state.tallies[1]).toMatchObject({ converted: 3 });
    expect(repairAbsorbedTargets(db, 'on', '')).toMatchObject({ checked: 2, fixable: 1, last: '' });
    expect(redirects(db)).toEqual({ a: card('kept'), b: card('dead'), c: card('kept') });
  });

  it('идёт порциями с места остановки', () => {
    const db = dangling();
    const first = repairAbsorbedTargets(db, 'on', '', { budgetMs: 0 });
    expect(first).toMatchObject({ checked: 1, fixable: 1, last: 'a' });
    expect(repairAbsorbedTargets(db, 'on', first.last)).toMatchObject({
      checked: 1,
      fixable: 0,
      last: '',
    });
  });

  it('журнал ищется по адресу через индекс', () => {
    const db = dangling();
    repairAbsorbedTargets(db, 'count', '');
    const plan = db
      .prepare('EXPLAIN QUERY PLAN SELECT 1 FROM absorb_redirect_journal WHERE old_key = ?')
      .all('a');
    expect(JSON.stringify(plan)).toContain('absorb_redirect_journal_old_key');
  });

  it('вакансия на карточке есть, но страница показывает другое объявление: не трогает', () => {
    const db = seed('off', 'alien');
    addRedirect(db, 'a', card('alien'));
    splitPage(db, 'a', 'alien');
    store!.mergeClusters([{ kept: keptWith('alien'), goneIds: [card('alien')] }]);
    expect(repairAbsorbedTargets(db, 'on', '')).toMatchObject({ checked: 1, fixable: 0 });
    expect(redirects(db)).toEqual({ a: card('alien') });
  });

  it('старая страница показывала другую вакансию или её нет в журнале: не трогает', () => {
    const db = dangling();
    db.exec('DELETE FROM cluster_split_journal');
    expect(repairAbsorbedTargets(db, 'on', '')).toMatchObject({ checked: 2, fixable: 0 });
    splitPage(db, 'a', 'alien');
    expect(repairAbsorbedTargets(db, 'on', '')).toMatchObject({ checked: 2, fixable: 0 });
  });

  it('back возвращает и правку старых адресов', () => {
    const db = dangling();
    repairAbsorbedTargets(db, 'on', '');
    expect(revertAbsorbRedirects(db)).toEqual({ restored: 1, changed: 0, left: 0 });
    expect(redirects(db)).toEqual({ a: card('gone'), b: card('dead'), c: card('kept') });
  });

  it('закрытую страницу целью не берёт', () => {
    const db = dangling();
    db.prepare("UPDATE catalog_entries SET status = 'archived' WHERE cluster_id = ?").run(
      card('kept'),
    );
    expect(repairAbsorbedTargets(db, 'on', '')).toMatchObject({ fixable: 0 });
  });
});

describe('одно ли это объявление (B959)', () => {
  const oracle = (host: string, site: string, id: string) =>
    `https://${host}.oraclecloud.com/hcmUI/CandidateExperience/en/sites/${site}/job/${id}`;
  it.each([
    [oracle('eijc.fa.em2', 'CX_1', '406'), oracle('eijc.fa.em2', 'jobsearch', '406'), true],
    [oracle('eijc.fa.em2', 'CX_1', '406'), oracle('eijc.fa.em2', 'CX_1', '174'), false],
    [oracle('eijc.fa.em2', 'CX_1', '406'), oracle('hcml.fa.us2', 'CX_1', '406'), false],
    ['https://wave.com/job/627/', 'https://wave.com/job/627?gh_jid=627', true],
    ['https://a.com/careers/51', 'https://a.com/careers/59', false],
    ['https://a.com/job?id=1', 'https://a.com/job?id=2', false],
    ['https://a.com/careers', 'https://a.com/careers', false],
    ['', '', false],
  ])('%s и %s: %s', (a, b, same) => {
    expect(isSameAd(a, b)).toBe(same);
  });
});
