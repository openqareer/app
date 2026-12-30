import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { vacancyKey } from '../../../shared/vacancyCatalogRoutes';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { clusterBatchByKeys, detachVacanciesByKeys } from '../keyedClusterer';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from '../vacancyDeduplicator';
import { revertCardMergeStep } from './cardMergeRevert';
import { cardMergeMode, runCardMergeTick } from './cardMergeSchedule';
import { CARD_MERGE_PLAN_LIMIT_MS, countCardMerge, mergeCardsStep } from './cardMergeStep';

const NODE = 'eijc-fa-em2-oraclecloud-com';
const MAIN = 'ats-oracle-eijc.fa.em2.oraclecloud.com/cx';
const TWIN = 'ats-oracle-eijc.fa.em2.oraclecloud.com/jobsearch';
const FEED = 'src-fh-oracle-eijc-fa-em2-oraclecloud-com-cx';
const NOW = Date.parse('2026-12-25T06:00:00.000Z');

const TEXT =
  'Select equipment for cooling projects, prepare technical offers, talk to consultants and contractors, check drawings, plan deliveries and support the site team until handover to the client.';
const OTHER_TEXT =
  'Sell spare parts to workshops in Pune, collect payments, keep stock records, visit dealers twice a month, prepare weekly reports and help the branch manager with yearly targets.';

function vacancy(
  sourceId: string,
  number: string,
  title: string,
  fullDescription = TEXT,
): UnifiedVacancy {
  const url = `https://eijc.fa.em2.oraclecloud.com/${encodeURIComponent(sourceId)}/job/${number}`;
  return {
    id: `${sourceId}:${number}`,
    fingerprint: `fp-${sourceId}-${number}`,
    title,
    company: 'Al Shirawi Group',
    description: `${title} at Al Shirawi Group`,
    fullDescription,
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      externalId: number,
      observedAt: '2026-12-24T00:00:00.000Z',
    },
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
  };
}

let store: SqliteVacancyPoolStore | undefined;
afterEach(() => store?.close());

/** Каждая группа записей становится одной карточкой с открытой страницей. */
function seed(groups: readonly (readonly UnifiedVacancy[])[]): DatabaseSync {
  store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  const db = (store as unknown as { database: DatabaseSync }).database;
  const all = groups.flat();
  for (const sourceId of new Set(all.map((item) => item.provenance.sourceId))) {
    store.replaceSourceSlice(
      sourceId,
      all.filter((item) => item.provenance.sourceId === sourceId),
    );
    store.saveSourceState({ sourceId, itemsFoundTotal: 1, itemsActiveTotal: 1 });
  }
  store.saveClusters(
    groups.map(([first, ...rest]) => {
      const cluster = createClusterFromVacancy(first!);
      for (const item of rest) mergeVacancyIntoCluster(cluster, item);
      return cluster;
    }),
  );
  return db;
}

const card = (sourceId: string, number: string) => `cluster-${sourceId}:${number}`;
const cards = (db: DatabaseSync) =>
  (db.prepare('SELECT id FROM vacancy_clusters ORDER BY id').all() as { id: string }[]).map(
    (row) => row.id,
  );
const redirects = (db: DatabaseSync) =>
  db
    .prepare('SELECT old_key, new_cluster_id, new_key FROM vacancy_catalog_redirects ORDER BY 1')
    .all();
const closePage = (db: DatabaseSync, id: string) =>
  db.prepare("UPDATE catalog_entries SET status = 'archived' WHERE cluster_id = ?").run(id);
const refer = (db: DatabaseSync, id: string) => {
  db.exec('CREATE TABLE IF NOT EXISTS applications (id TEXT PRIMARY KEY, cluster_id TEXT)');
  db.prepare("INSERT INTO applications VALUES ('a1', ?)").run(id);
};

const STATE = [
  'SELECT rowid, * FROM vacancy_clusters ORDER BY id',
  'SELECT * FROM vacancy_cluster_keys ORDER BY cluster_id, kind, key',
  'SELECT rowid, * FROM catalog_entries ORDER BY cluster_id',
  'SELECT * FROM catalog_entries_seen ORDER BY cluster_id',
  'SELECT * FROM catalog_first_seen ORDER BY cluster_id',
  'SELECT * FROM catalog_entry_facets ORDER BY cluster_id',
  'SELECT * FROM vacancy_catalog_redirects ORDER BY old_key',
  'SELECT id, expired, is_active FROM vacancy_pool_index ORDER BY id',
];
const snapshot = (db: DatabaseSync) => STATE.map((sql) => db.prepare(sql).all());

const ENGINEER = 'Application Engineer';
const twins = () => [
  [vacancy(MAIN, '1', ENGINEER), vacancy(MAIN, '2', ENGINEER)],
  [vacancy(TWIN, '1', ENGINEER)],
  [vacancy(FEED, '2', ENGINEER)],
];

describe('склейка карточек одного узла Oracle (B910)', () => {
  it('уводит карточки, чьи номера уже есть в главной, и ставит переходы на неё', () => {
    const db = seed(twins());
    expect(countCardMerge(db, NODE, NOW)).toMatchObject({
      cards: 3,
      openPages: 3,
      toMerge: 2,
      redirects: 2,
      mains: 1,
    });
    expect(mergeCardsStep(db, NODE, { now: NOW })).toMatchObject({ merged: 2, redirects: 2 });
    expect(cards(db)).toEqual([card(MAIN, '1')]);
    const main = { new_cluster_id: card(MAIN, '1'), new_key: vacancyKey(card(MAIN, '1')) };
    expect(redirects(db)).toEqual(
      [card(TWIN, '1'), card(FEED, '2')]
        .map((id) => ({ old_key: vacancyKey(id), ...main }))
        .sort((a, b) => (a.old_key < b.old_key ? -1 : 1)),
    );
    expect(mergeCardsStep(db, NODE, { now: NOW + 1 })).toMatchObject({ planned: 0, merged: 0 });
  });

  it('следующее сведение по тем же записям новых карточек не создаёт', () => {
    const groups = twins();
    const db = seed(groups);
    mergeCardsStep(db, NODE, { now: NOW });
    const result = clusterBatchByKeys(store!, groups.flat());
    expect(result.created).toBe(0);
    expect(cards(db)).toEqual([card(MAIN, '1')]);
  });

  it('склеить и вернуть: всё как было, вместе со страницами и переходами', () => {
    const db = seed(twins());
    db.prepare("INSERT INTO vacancy_catalog_redirects VALUES ('old', '/old', ?, 'k', 's', 1)").run(
      card(TWIN, '1'),
    );
    const before = snapshot(db);
    mergeCardsStep(db, NODE, { now: NOW, maxCards: 1 });
    mergeCardsStep(db, NODE, { now: NOW + 1, maxCards: 1 });
    expect(cards(db)).toHaveLength(1);
    expect(revertCardMergeStep(db, { maxCards: 1 })).toEqual({ restored: 1, absorbed: 0, left: 1 });
    expect(revertCardMergeStep(db)).toEqual({ restored: 1, absorbed: 0, left: 0 });
    expect(snapshot(db)).toEqual(before);
  });

  it('прежний переход на уходящую карточку встаёт на главную: цепочек нет', () => {
    const db = seed(twins());
    db.prepare("INSERT INTO vacancy_catalog_redirects VALUES ('old', '/old', ?, 'k', 's', 1)").run(
      card(TWIN, '1'),
    );
    mergeCardsStep(db, NODE, { now: NOW });
    const alive = new Set(cards(db));
    const targets = redirects(db) as unknown as { old_key: string; new_cluster_id: string }[];
    expect(targets).toHaveLength(3);
    expect(targets.every((row) => alive.has(row.new_cluster_id))).toBe(true);
  });

  it('откат после опроса оставляет главной новое и не оживляет снятую вакансию', () => {
    const db = seed(twins());
    mergeCardsStep(db, NODE, { now: NOW });
    clusterBatchByKeys(store!, [vacancy(MAIN, '3', ENGINEER)]);
    db.prepare('UPDATE vacancy_pool_index SET expired = 1 WHERE id = ?').run(`${TWIN}:1`);
    revertCardMergeStep(db);
    const sources = (id: string) =>
      store!.getCluster(id)?.sources.map((source) => `${source.sourceId}:${source.externalId}`);
    expect(sources(card(MAIN, '1'))).toEqual([`${MAIN}:1`, `${MAIN}:2`, `${MAIN}:3`]);
    expect(sources(card(FEED, '2'))).toEqual([`${FEED}:2`]);
    expect(store!.getCluster(card(TWIN, '1'))?.status).toBe('archived');
  });

  it('откат отдаёт ушедшей источник, обновлённый опросом у главной', () => {
    const db = seed(twins());
    mergeCardsStep(db, NODE, { now: NOW });
    const seen = vacancy(FEED, '2', ENGINEER);
    const observedAt = '2026-12-26T00:00:00.000Z';
    clusterBatchByKeys(store!, [{ ...seen, provenance: { ...seen.provenance, observedAt } }]);
    revertCardMergeStep(db);
    expect(store!.getCluster(card(FEED, '2'))?.sources[0]?.observedAt).toBe(observedAt);
  });

  it('откат закрывает главную, у которой остались только принятые вакансии', () => {
    const db = seed(twins());
    mergeCardsStep(db, NODE, { now: NOW });
    const own = [vacancy(MAIN, '1', ENGINEER), vacancy(MAIN, '2', ENGINEER)];
    detachVacanciesByKeys(store!, own);
    revertCardMergeStep(db);
    expect(store!.getCluster(card(MAIN, '1'))?.status).toBe('archived');
    expect(store!.getCluster(card(TWIN, '1'))?.status).toBe('active');
    const owners = db.prepare(
      "SELECT cluster_id AS id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?",
    );
    expect(owners.all(`${TWIN}:1`)).toEqual([{ id: card(TWIN, '1') }]);
  });

  it('откат не затирает карточку, которую вакансия завела заново, и возвращает ей адрес', () => {
    const db = seed(twins());
    mergeCardsStep(db, NODE, { now: NOW });
    const returned = vacancy(TWIN, '1', ENGINEER);
    detachVacanciesByKeys(store!, [returned]);
    store!.saveClusters([{ ...createClusterFromVacancy(returned), skills: ['Rust'] }]);
    revertCardMergeStep(db);
    expect(store!.getCluster(card(TWIN, '1'))?.skills).toEqual(['Rust']);
    expect(redirects(db)).toEqual([]);
    expect(countCardMerge(db, NODE, NOW).openPages).toBe(3);
  });

  it('откат оставляет склеенными карточки, чью главную поглотило обычное сведение (B959)', () => {
    const groups = [...twins(), [vacancy(MAIN, '9', 'Absorber')]];
    const db = seed(groups);
    mergeCardsStep(db, NODE, { now: NOW });
    const kept = createClusterFromVacancy(vacancy(MAIN, '9', 'Absorber'));
    for (const item of twins().flat()) mergeVacancyIntoCluster(kept, item);
    store!.mergeClusters([{ kept, goneIds: [card(MAIN, '1')] }]);
    const before = snapshot(db);
    expect(revertCardMergeStep(db)).toEqual({ restored: 0, absorbed: 2, left: 0 });
    expect(snapshot(db)).toEqual(before);
    expect(cards(db)).toEqual([card(MAIN, '9')]);
    expect(revertCardMergeStep(db)).toEqual({ restored: 0, absorbed: 0, left: 0 });
    expect(db.prepare('SELECT DISTINCT absorbed_by FROM card_merge_journal').all()).toEqual([
      { absorbed_by: card(MAIN, '9') },
    ]);
  });

  it('откат читает журнал, заведённый до колонки absorbed_by, и снимает переход с поглощения', () => {
    const db = seed(twins());
    const before = snapshot(db);
    mergeCardsStep(db, NODE, { now: NOW });
    db.exec('ALTER TABLE card_merge_journal DROP COLUMN absorbed_by');
    const gone = card(TWIN, '1');
    db.prepare('UPDATE vacancy_catalog_redirects SET step_id = ? WHERE old_key = ?').run(
      `absorb-${gone}`,
      vacancyKey(gone),
    );
    expect(revertCardMergeStep(db)).toEqual({ restored: 2, absorbed: 0, left: 0 });
    expect(snapshot(db)).toEqual(before);
  });

  it('частично пересекающиеся номера, другое название и чужой источник не трогает', () => {
    const db = seed([
      [vacancy(MAIN, '1', 'Foreman'), vacancy(MAIN, '2', 'Foreman')],
      [vacancy(TWIN, '2', 'Foreman'), vacancy(TWIN, '3', 'Foreman')],
      [vacancy(FEED, '1', 'Civil Foreman')],
      [vacancy(FEED, '2', 'Foreman'), vacancy('ats-greenhouse-hga', '9', 'Foreman')],
    ]);
    expect(mergeCardsStep(db, NODE, { now: NOW })).toMatchObject({ planned: 0, merged: 0 });
    expect(countCardMerge(db, NODE, NOW).skipped.foreign).toBe(1);
    expect(cards(db)).toHaveLength(4);
  });

  it('одно название, но другая работа: карточка со своим текстом остаётся', () => {
    const db = seed([
      [vacancy(MAIN, '1', ENGINEER), vacancy(MAIN, '2', ENGINEER, OTHER_TEXT)],
      [vacancy(TWIN, '2', ENGINEER, OTHER_TEXT)],
      [vacancy(FEED, '2', ENGINEER, '')],
    ]);
    expect(countCardMerge(db, NODE, NOW)).toMatchObject({ toMerge: 1, skipped: { otherWork: 1 } });
    mergeCardsStep(db, NODE, { now: NOW });
    expect(cards(db)).toEqual([card(MAIN, '1'), card(TWIN, '2')]);
  });

  it('обе страницы показывают один номер: тексты сравнивать не нужно', () => {
    const db = seed([
      [vacancy(MAIN, '1', ENGINEER), vacancy(MAIN, '2', ENGINEER, OTHER_TEXT)],
      [vacancy(TWIN, '1', ENGINEER, '')],
    ]);
    expect(countCardMerge(db, NODE, NOW)).toMatchObject({ toMerge: 1, skipped: { otherWork: 0 } });
  });

  it('текст, сменившийся после плана, останавливает запись этой карточки', () => {
    const db = seed([
      [vacancy(MAIN, '1', ENGINEER), vacancy(MAIN, '2', ENGINEER)],
      [vacancy(TWIN, '2', ENGINEER)],
    ]);
    const exec = db.exec.bind(db);
    let changed = false;
    const spy = vi.spyOn(db, 'exec').mockImplementation((sql: string) => {
      if (sql === 'BEGIN IMMEDIATE' && !changed) {
        changed = true;
        store!.replaceSourceSlice(MAIN, [
          vacancy(MAIN, '1', ENGINEER, OTHER_TEXT),
          vacancy(MAIN, '2', ENGINEER),
        ]);
      }
      return exec(sql);
    });
    expect(mergeCardsStep(db, NODE, { now: NOW })).toMatchObject({ planned: 1, merged: 0 });
    spy.mockRestore();
  });

  it('пропускает пару, когда страница открыта только у уходящей', () => {
    const db = seed(twins());
    closePage(db, card(MAIN, '1'));
    expect(mergeCardsStep(db, NODE, { now: NOW })).toMatchObject({ merged: 0 });
    expect(countCardMerge(db, NODE, NOW).skipped.mainClosed).toBe(2);
  });

  it('главная без живой записи вакансии ничего не принимает', () => {
    const db = seed(twins());
    db.prepare('DELETE FROM vacancy_pool WHERE source_id = ?').run(MAIN);
    expect(mergeCardsStep(db, NODE, { now: NOW })).toMatchObject({ merged: 0 });
  });

  it.each([
    ['отклик на карточку', card(TWIN, '1')],
    ['ссылка на саму вакансию', `${TWIN}:1`],
  ])('не трогает карточку, нужную людям: %s', (_name, reference) => {
    const db = seed(twins());
    refer(db, reference);
    expect(countCardMerge(db, NODE, NOW).skipped.people).toBe(1);
    mergeCardsStep(db, NODE, { now: NOW });
    expect(cards(db)).toContain(card(TWIN, '1'));
  });

  it('не трогает вакансию из недавно открытой подборки', () => {
    const db = seed(twins());
    db.exec(
      `CREATE TABLE IF NOT EXISTS selection_liveness (vacancy_id TEXT PRIMARY KEY,
         rank INTEGER NOT NULL, requested_ms INTEGER NOT NULL, checked_ms INTEGER NOT NULL DEFAULT 0)`,
    );
    db.prepare('INSERT INTO selection_liveness VALUES (?, 1, ?, 0)').run(`${FEED}:2`, NOW - 1_000);
    mergeCardsStep(db, NODE, { now: NOW });
    expect(cards(db)).toContain(card(FEED, '2'));
    expect(cards(db)).not.toContain(card(TWIN, '1'));
  });

  it('ссылка, появившаяся после плана, останавливает запись этой карточки', () => {
    const db = seed(twins());
    const exec = db.exec.bind(db);
    vi.spyOn(db, 'exec').mockImplementation((sql: string) => {
      exec(sql);
      if (sql === 'BEGIN IMMEDIATE') refer(db, card(TWIN, '1'));
    });
    expect(mergeCardsStep(db, NODE, { now: NOW })).toMatchObject({ merged: 1, refused: 1 });
    expect(cards(db)).toContain(card(TWIN, '1'));
  });

  it('берёт не больше предела за такт и пишет только в режиме on', () => {
    const db = seed(twins());
    const log = { info: vi.fn(), error: vi.fn() };
    const dropClusterSnapshot = vi.fn();
    const tick = { database: db, node: NODE, log, dropClusterSnapshot };
    expect(runCardMergeTick({ ...tick, mode: 'count' })).toBe(false);
    expect(cards(db)).toHaveLength(3);
    expect(dropClusterSnapshot).not.toHaveBeenCalled();
    expect(mergeCardsStep(db, NODE, { now: NOW, maxCards: 1 })).toMatchObject({ merged: 1 });
    runCardMergeTick({ ...tick, mode: 'on' });
    expect(cards(db)).toHaveLength(1);
    expect(runCardMergeTick({ ...tick, mode: 'back' })).toBe(false);
    expect(cards(db)).toHaveLength(3);
    expect(dropClusterSnapshot).toHaveBeenCalledTimes(2);
  });

  it('пишет в журнал время построения плана, а при долгом плане ничего не меняет', () => {
    const db = seed(twins());
    const log = { info: vi.fn(), error: vi.fn() };
    const tick = { database: db, node: NODE, log, dropClusterSnapshot: vi.fn() };
    runCardMergeTick({ ...tick, mode: 'count' });
    expect(log.info.mock.calls[0]![0]).toMatchObject({ planMs: expect.any(Number) });
    const before = snapshot(db);
    let clock = 0;
    const tooLong = CARD_MERGE_PLAN_LIMIT_MS + 1;
    const slow = vi.spyOn(performance, 'now').mockImplementation(() => (clock += tooLong));
    expect(runCardMergeTick({ ...tick, mode: 'on' })).toBe(false);
    slow.mockRestore();
    expect(snapshot(db)).toEqual(before);
    expect(tick.dropClusterSnapshot).not.toHaveBeenCalled();
    expect(log.error).toHaveBeenCalledWith(
      expect.objectContaining({ planMs: tooLong, merged: 0 }),
      'card-merge-plan-too-slow',
    );
    runCardMergeTick({ ...tick, mode: 'on' });
    expect(log.info).toHaveBeenLastCalledWith(
      expect.objectContaining({ merged: 2, planMs: expect.any(Number) }),
      'card-merge-step',
    );
  });

  it('без явного значения выключена', () => {
    expect([undefined, '', '1', 'yes', 'off'].map(cardMergeMode)).toEqual(Array(5).fill('off'));
  });
});
