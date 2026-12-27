import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { clusterBatchByKeys, detachVacanciesByKeys } from './keyedClusterer';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

/** B996: карточка, закрытая для приёма, не меняется, а её записи уходят в свои карточки. */

const GREENHOUSE = 'https://boards.greenhouse.io/w120/jobs/77';

function vacancy(sourceId: string, externalId: string, title: string, company: string) {
  const url = `https://workforcenow.adp.com/recruitment.html?cid=${sourceId}&jobId=${externalId}`;
  return {
    id: `${sourceId}:${externalId}`,
    fingerprint: `fp-${sourceId}-${externalId}`,
    title,
    company,
    description: `${title} at ${company}`,
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      externalId,
      observedAt: '2026-12-26T10:00:00.000Z',
    },
    publishedAt: '2026-12-20T00:00:00.000Z',
    status: 'active',
  } as UnifiedVacancy;
}

const founder = {
  ...vacancy('src-indeed', '1', 'Sampling Support Associate', '120Water'),
  description: `Apply ${GREENHOUSE}`,
};
const welder = vacancy('ats-adp-a', '20', 'Welder', 'Alpha Steel');
const nurse = vacancy('ats-adp-b', '30', 'Night Nurse', 'Beta Clinic');
const GIANT = `cluster-${founder.id}`;

let store: SqliteVacancyPoolStore;
let unchanged: number[];
let db: DatabaseSync;

const cardsOf = (id: string): string[] =>
  (
    db
      .prepare(
        "SELECT cluster_id AS c FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ? ORDER BY 1",
      )
      .all(id) as { c: string }[]
  ).map((row) => row.c);
const giantRow = () => ({
  ...db.prepare('SELECT * FROM vacancy_clusters WHERE id = ?').get(GIANT),
});
const seenAt = (record: UnifiedVacancy, observedAt: string): UnifiedVacancy => ({
  ...record,
  provenance: { ...record.provenance, observedAt },
});
const close = () => db.prepare('INSERT INTO closed_cards VALUES (?, 1)').run(GIANT);

beforeEach(() => {
  unchanged = [];
  store = new SqliteVacancyPoolStore({
    databasePath: ':memory:',
    rewriteUnchanged: false,
    onWrite: (event) => {
      if (event.kind === 'slice') unchanged.push(event.unchanged);
    },
  });
  db = store.transactionDatabase();
  for (const record of [founder, welder, nurse]) {
    store.replaceSourceSlice(record.provenance.sourceId, [record]);
  }
  const giant = createClusterFromVacancy(founder);
  store.saveClusters([
    {
      ...giant,
      sources: [founder, welder, nurse].map((record) => record.provenance),
      vacanciesCount: 3,
    },
  ]);
});
afterEach(() => {
  vi.restoreAllMocks();
  store.close();
});

describe('карточка, закрытая для приёма', () => {
  it('пока закрытых нет, повтор записи остаётся в своей карточке', () => {
    clusterBatchByKeys(store, [seenAt(welder, '2026-12-27T10:00:00.000Z')]);
    expect(cardsOf(welder.id)).toEqual([GIANT]);
    expect(db.prepare('SELECT count(*) AS n FROM closed_card_moves').get()).toEqual({ n: 0 });
  });

  it('повтор её записи открывает свою карточку, строка закрытой прежняя, уход записан', () => {
    const before = giantRow();
    close();
    expect(clusterBatchByKeys(store, [welder])).toMatchObject({ created: 1, updated: 0 });
    expect(clusterBatchByKeys(store, [welder])).toMatchObject({ created: 0, updated: 1 });
    expect(cardsOf(welder.id)).toEqual([`cluster-${welder.id}`, GIANT]);
    expect(giantRow()).toEqual(before);
    const moves = db.prepare('SELECT DISTINCT closed_id, cluster_id FROM closed_card_moves').all();
    expect(moves).toEqual([{ closed_id: GIANT, cluster_id: `cluster-${welder.id}` }]);
  });

  it('неизменившаяся запись идёт полным приёмом, пока своей карточки у неё нет', () => {
    const readAgain = (observedAt: string) => {
      store.mergeSourceSlice(welder.provenance.sourceId, [seenAt(welder, observedAt)]);
      return unchanged.at(-1);
    };
    expect(readAgain('2026-12-26T11:00:00.000Z')).toBe(1);
    close();
    expect(readAgain('2026-12-26T12:00:00.000Z')).toBe(0);
    clusterBatchByKeys(store, [welder]);
    expect(readAgain('2026-12-26T13:00:00.000Z')).toBe(1);
  });

  it('чужая запись с той же ссылкой в тексте в неё не входит', () => {
    close();
    const stranger = {
      ...vacancy('ats-adp-c', '40', 'Cook', 'Gamma Diner'),
      description: `Apply ${GREENHOUSE}`,
    };
    clusterBatchByKeys(store, [stranger]);
    expect(cardsOf(stranger.id)).toEqual([`cluster-${stranger.id}`]);
  });

  it('запись, по которой она заведена, не заводит вторую карточку с тем же id', () => {
    const before = giantRow();
    close();
    expect(clusterBatchByKeys(store, [founder])).toMatchObject({ created: 0, updated: 0 });
    expect(giantRow()).toEqual(before);
  });

  it('снятая запись уходит из своей карточки, закрытая не меняется', () => {
    const before = giantRow();
    close();
    clusterBatchByKeys(store, [welder]);
    expect(detachVacanciesByKeys(store, [welder, nurse])).toEqual({ updated: 0, deleted: 1 });
    expect(giantRow()).toEqual(before);
  });

  it('ни одна запись мимо приёма её не трогает: ни строку, ни страницу, ни ключи', () => {
    const state = () => ({
      row: giantRow(),
      page: { ...db.prepare('SELECT * FROM catalog_entries WHERE cluster_id = ?').get(GIANT) },
      keys: db.prepare('SELECT count(*) AS n FROM vacancy_cluster_keys').get(),
    });
    const before = state();
    close();
    const other = { ...createClusterFromVacancy(founder), canonicalTitle: 'Other' };
    const own = createClusterFromVacancy(vacancy('ats-adp-d', '50', 'Driver', 'Delta'));
    store.saveClusters([other]);
    store.upsertCluster(other);
    store.retargetClusterText(other);
    store.mergeClusters([{ kept: own, goneIds: [GIANT] }]);
    store.deleteCluster(GIANT);
    db.prepare("UPDATE vacancy_clusters SET cluster_json = '{}' WHERE id = ?").run(GIANT);
    db.prepare('DELETE FROM vacancy_clusters WHERE id = ?').run(GIANT);
    expect(state()).toEqual(before);
  });

  it('снятие закрытия в той же транзакции возвращает право переписать её', () => {
    close();
    db.exec('BEGIN');
    db.prepare('DELETE FROM closed_cards WHERE cluster_id = ?').run(GIANT);
    db.prepare("UPDATE vacancy_clusters SET title = 'New' WHERE id = ?").run(GIANT);
    db.exec('COMMIT');
    expect(giantRow()).toMatchObject({ title: 'New' });
  });

  it('по записи находится её своя карточка, а без неё — закрытая: страница людям открыта', () => {
    close();
    clusterBatchByKeys(store, [nurse]);
    expect(store.clusterIdForMemberKey(nurse.id)).toBe(`cluster-${nurse.id}`);
    expect(store.clusterIdForMemberKey(welder.id)).toBe(GIANT);
    expect(store.getCluster(GIANT)?.canonicalCompany).toBe('120Water');
  });
});

describe('сигнал о росте карточки', () => {
  const grow = (records: number): string[] => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const base = createClusterFromVacancy(welder);
    const sources = Array.from({ length: records }, (_, i) => ({
      ...welder.provenance,
      externalId: `x${i}`,
      sourceUrl: `https://example.com/${i}`,
    }));
    store.saveClusters([{ ...base, sources, vacanciesCount: records }]);
    db.prepare('DELETE FROM vacancy_cluster_keys WHERE cluster_id = ?').run(GIANT);
    clusterBatchByKeys(store, [{ ...welder, id: 'ats-adp-a:20' }]);
    return warn.mock.calls.map(([line]) => String(line));
  };

  it.each([
    [48, []],
    [49, [50]],
    [50, []],
    [199, [200]],
    [200, []],
  ])('было %i записей, пришла ещё одна: рубежи %j', (records, marks) => {
    const lines = grow(records).map((line) => JSON.parse(line) as { event: string; mark: number });
    expect(lines.map((line) => line.mark)).toEqual(marks);
    for (const line of lines) expect(line.event).toBe('card_records_grown');
  });
});
