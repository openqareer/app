import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { closedCardIntake, CONFIRMED_WITHIN_MS } from './closedCardIntake';
import { UNKNOWN_PUBLISHED_AT } from './jsonVacancyRecord';
import { clusterBatchByKeys, detachVacanciesByKeys } from './keyedClusterer';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

/** B996: карточка, закрытая для приёма, не меняется, а её записи уходят в свои карточки. */

const RECENT = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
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
      observedAt: RECENT,
    },
    publishedAt: '2026-10-20T00:00:00.000Z',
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
const close = (hourlyLimit = 1_000) =>
  db.prepare('INSERT INTO closed_cards VALUES (?, 1, ?)').run(GIANT, hourlyLimit);
const recent = () => new Date(Date.now() - 60_000).toISOString();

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
    clusterBatchByKeys(store, [seenAt(welder, recent())]);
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
    const readAgain = () => {
      store.mergeSourceSlice(welder.provenance.sourceId, [seenAt(welder, recent())]);
      return unchanged.at(-1);
    };
    expect(readAgain()).toBe(1);
    close();
    expect(readAgain()).toBe(0);
    clusterBatchByKeys(store, [welder]);
    expect(readAgain()).toBe(1);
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

describe('записи закрытой карточки при обычном чтении', () => {
  const pageOf = (id: string) =>
    db
      .prepare('SELECT published_at AS at FROM catalog_entries WHERE cluster_id = ?')
      .get(`cluster-${id}`) as { at: string } | undefined;
  const newCards = () =>
    (
      db.prepare('SELECT cluster_id AS id FROM closed_card_new ORDER BY 1').all() as {
        id: string;
      }[]
    ).map((row) => row.id);

  it('неизменившаяся, изменившаяся, снятая и возвращённая: закрытую никто не разбирает и не пишет', () => {
    // Разбор испорченной строки бросил бы ошибку.
    db.prepare("UPDATE vacancy_clusters SET cluster_json = 'не JSON' WHERE id = ?").run(GIANT);
    close();
    const before = giantRow();
    const read = (record: UnifiedVacancy) => {
      store.mergeSourceSlice(record.provenance.sourceId, [record]);
      clusterBatchByKeys(store, [record]);
    };
    read(seenAt(welder, recent()));
    read({ ...seenAt(nurse, recent()), description: 'Другой текст' });
    detachVacanciesByKeys(store, [welder]);
    expect(cardsOf(welder.id)).toEqual([GIANT]);
    read(seenAt(welder, recent()));
    expect(cardsOf(welder.id)).toEqual([`cluster-${welder.id}`, GIANT]);
    expect(cardsOf(nurse.id)).toEqual([`cluster-${nurse.id}`, GIANT]);
    expect(giantRow()).toEqual(before);
  });

  it('сверх предела часа запись ждёт следующего чтения, посторонние проходят', () => {
    close(1);
    const stranger = vacancy('ats-adp-c', '40', 'Cook', 'Gamma Diner');
    expect(clusterBatchByKeys(store, [welder, nurse, stranger])).toMatchObject({ created: 2 });
    expect(cardsOf(nurse.id)).toEqual([GIANT]);
    clusterBatchByKeys(store, [nurse]);
    expect(cardsOf(nurse.id)).toEqual([GIANT]);
    db.prepare('UPDATE closed_card_new SET created_at = created_at - 3600001').run();
    clusterBatchByKeys(store, [nurse]);
    expect(cardsOf(nurse.id)).toEqual([`cluster-${nurse.id}`, GIANT]);
  });

  it('предел 0: гигант не переписан, карточек не прибавилось, после снятия всё как до закрытия', () => {
    close(0);
    const before = { giant: giantRow(), cards: store.countClusters() };
    const changed = { ...seenAt(nurse, recent()), description: 'Другой текст' };
    store.mergeSourceSlice(nurse.provenance.sourceId, [changed]);
    expect(clusterBatchByKeys(store, [changed, seenAt(welder, recent())])).toMatchObject({
      created: 0,
      updated: 0,
    });
    expect({ giant: giantRow(), cards: store.countClusters() }).toEqual(before);
    expect(newCards()).toEqual([]);
    db.prepare('DELETE FROM closed_cards').run();
    expect(clusterBatchByKeys(store, [changed])).toMatchObject({ created: 0, updated: 1 });
    expect(cardsOf(nurse.id)).toEqual([GIANT]);
    expect(giantRow()).not.toEqual(before.giant);
  });

  it('не подтверждённая за неделю своей карточки не получает', () => {
    close();
    const old = new Date(Date.now() - CONFIRMED_WITHIN_MS - 1_000).toISOString();
    expect(closedCardIntake(db, [seenAt(welder, old)], Date.now())).toEqual([]);
  });

  it.each([
    ['площадка даты не дала', UNKNOWN_PUBLISHED_AT],
    ['дата в будущем', '2099-01-01T00:00:00.000Z'],
  ])('%s: дата карточки равна первому чтению записи, не дню закрытия', (_name, publishedAt) => {
    const firstRead = Date.parse('2026-11-05T08:00:00.000Z');
    db.prepare('UPDATE vacancy_pool_index SET first_seen_ms = ? WHERE id = ?').run(
      firstRead,
      welder.id,
    );
    close();
    clusterBatchByKeys(store, [{ ...welder, publishedAt }]);
    expect(pageOf(welder.id)?.at).toBe(new Date(firstRead).toISOString());
  });

  it('дата площадки остаётся как есть', () => {
    close();
    clusterBatchByKeys(store, [welder]);
    expect(pageOf(welder.id)?.at).toBe(welder.publishedAt);
  });

  it('карточка из закрытой отмечена, а карточка новой вакансии нет', () => {
    close();
    const stranger = vacancy('ats-adp-c', '40', 'Cook', 'Gamma Diner');
    clusterBatchByKeys(store, [welder, stranger]);
    expect(newCards()).toEqual([`cluster-${welder.id}`]);
    expect([...store.movedCards([`cluster-${welder.id}`, `cluster-${stranger.id}`])]).toEqual([
      `cluster-${welder.id}`,
    ]);
  });

  it('запись, ушедшая к двойнику, его карточку «заведённой» не делает', () => {
    const twin = { ...welder, id: 'src-board:9', url: 'https://board.example/9' };
    clusterBatchByKeys(store, [
      {
        ...twin,
        provenance: {
          ...welder.provenance,
          sourceId: 'src-board',
          externalId: '9',
          sourceUrl: twin.url,
        },
      },
    ]);
    close();
    clusterBatchByKeys(store, [welder]);
    expect(cardsOf(welder.id)).toEqual(['cluster-src-board:9', GIANT].sort());
    expect(newCards()).toEqual([]);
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
