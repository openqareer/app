import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createCatalogTextRecords } from './catalogTextRecord';
import { clusterBatchByKeys, type KeyedClusterStore } from './keyedClusterer';
import { sameWorkMode, type SameWorkMode } from './sameWork';
import { MAX_CARD_CHECKS } from './sameWorkIntake';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from './vacancyDeduplicator';
import { clusterProjectionOf } from './vacancyPoolQuery';

/** B988, B873: приём сводит похожее название, только если работа та же. */

const SEEN = '2026-12-29T00:00:00.000Z';
/** 60 разных слов: у двух текстов с разными метками общих троек нет. */
const duties = (mark: string) => Array.from({ length: 60 }, (_, n) => `${mark}${n}`).join(' ');
const WELDING = duties('weld');
const PIPES = duties('pipe');

function vacancy(sourceId: string, number: string, title: string, text = ''): UnifiedVacancy {
  const url = `https://${sourceId}.example.com/job/${number}`;
  return {
    id: `${sourceId}:${number}`,
    fingerprint: `fp-${sourceId}-${number}`,
    title,
    company: 'Alpha Steel',
    description: text.slice(0, 100),
    ...(text ? { fullDescription: text } : {}),
    requiredSkills: [],
    isRemote: false,
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      externalId: number,
      observedAt: SEEN,
    },
    publishedAt: '2026-12-20T00:00:00.000Z',
    status: 'active',
  } as UnifiedVacancy;
}

let store: SqliteVacancyPoolStore;
let db: DatabaseSync;
let lines: Record<string, unknown>[];

const withRule = (mode: SameWorkMode): KeyedClusterStore => ({
  loadClusterRepresentatives: (lookups) => store.loadClusterRepresentatives(lookups),
  loadClustersByKeys: (lookups) => store.loadClustersByKeys(lookups),
  getCluster: (id) => store.getCluster(id),
  saveClusters: (clusters) => store.saveClusters(clusters),
  mergeClusters: (merges) => store.mergeClusters(merges),
  deleteCluster: (id) => store.deleteCluster(id),
  ...(mode === 'off' ? {} : { sameWork: { mode, record: (id) => store.getVacancy(id) } }),
});

function take(mode: SameWorkMode, ...records: UnifiedVacancy[]) {
  for (const record of records) {
    store.replaceSourceSlice(record.provenance.sourceId, [record]);
    clusterBatchByKeys(withRule(mode), [clusterProjectionOf(record)]);
  }
}

const cardOf = (record: UnifiedVacancy): string =>
  (
    db
      .prepare(
        "SELECT cluster_id AS id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?",
      )
      .get(record.id) as { id: string }
  ).id;
const events = (name: string) => lines.filter((line) => line.event === name);

beforeEach(() => {
  lines = [];
  vi.spyOn(console, 'info').mockImplementation((line: string) => {
    lines.push(JSON.parse(line) as Record<string, unknown>);
  });
  store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  db = store.transactionDatabase();
});
afterEach(() => {
  vi.restoreAllMocks();
  store.close();
});

const site = vacancy('src-site', '1', 'Foreman', WELDING);
const samePosting = vacancy('src-board', '900', 'Foreman', `${WELDING} apply now`);
const otherCore = vacancy('src-board', '901', 'Civil Foreman', WELDING);
const otherText = vacancy('src-board', '902', 'Foreman', PIPES);
/** Общие 44 слова из 60: троек 42 из 58. */
const halfText = vacancy(
  'src-board',
  '904',
  'Foreman',
  [...WELDING.split(' ').slice(0, 44), ...PIPES.split(' ').slice(0, 16)].join(' '),
);
const firstShift = vacancy('src-site', '10', 'Foreman - 1st Shift', WELDING);
const secondShift = vacancy('src-site-b', '11', 'Foreman - 2nd Shift', WELDING);
const firstRate: UnifiedVacancy = {
  ...vacancy('src-rate', '1', 'Foreman', WELDING),
  salary: { from: 35, to: 36, currency: 'USD', period: 'hour' },
};
const noText = vacancy('src-board', '903', 'Foreman');

describe('правило «та же работа» в приёме', () => {
  it.each([
    ['та же суть и близкий текст', samePosting, true],
    ['другая суть при том же тексте', otherCore, false],
    ['та же суть, другой текст', otherText, false],
    ['та же суть, текст совпал на 0,72', halfText, false],
    ['текста нет', noText, false],
  ])('%s', (_name, record, joins) => {
    take('on', site, record);
    expect(cardOf(record) === cardOf(site)).toBe(joins);
  });

  it('разные смены при одном тексте — две карточки, смена с одной стороны — одна', () => {
    take('on', firstShift, secondShift);
    expect(cardOf(secondShift)).not.toBe(cardOf(firstShift));
    expect(events('same_work_batch')).toMatchObject([{ other_schedule: 1, textReads: 0 }]);
    take('on', samePosting);
    expect([cardOf(firstShift), cardOf(secondShift)]).toContain(cardOf(samePosting));
  });

  it('разные зарплаты при одном тексте — две карточки, зарплата с одной стороны — одна', () => {
    const second = {
      ...firstRate,
      id: 'src-rate-b:1',
      url: 'https://src-rate-b.example.com/job/1',
    };
    const otherRate: UnifiedVacancy = {
      ...second,
      fingerprint: 'fp-rate-b',
      fullDescription: `${WELDING} apply now`,
      provenance: { ...second.provenance, sourceId: 'src-rate-b', sourceUrl: second.url },
      salary: { from: 45, to: 47, currency: 'USD', period: 'hour' },
    };
    take('on', firstRate, otherRate);
    expect(cardOf(otherRate)).not.toBe(cardOf(firstRate));
    expect(events('same_work_batch')).toMatchObject([{ other_salary: 1 }]);
    take('on', samePosting);
    expect([cardOf(firstRate), cardOf(otherRate)]).toContain(cardOf(samePosting));
  });

  it.each(['count', 'on'] as const)('%s: сведённая пара видна в журнале без текста', (mode) => {
    take(mode, site, samePosting);
    expect(events('same_work_pair')).toEqual([
      {
        event: 'same_work_pair',
        mode,
        vacancyId: samePosting.id,
        cardId: cardOf(site),
        overlap: 1,
        title: 'Foreman',
        cardTitle: 'Foreman',
        url: samePosting.url,
        cardUrl: site.url,
      },
    ]);
  });

  it('выключено: похожее название сводится, как раньше, и журнал молчит', () => {
    take('off', site, otherText);
    expect(cardOf(otherText)).toBe(cardOf(site));
    expect(lines.filter((line) => String(line.event).startsWith('same_work'))).toEqual([]);
  });

  it('count: карточки прежние, решение только в журнале', () => {
    take('count', site, otherText);
    expect(cardOf(otherText)).toBe(cardOf(site));
    expect(events('same_work_refused')).toEqual([
      {
        event: 'same_work_refused',
        mode: 'count',
        vacancyId: otherText.id,
        cardId: cardOf(site),
        verdict: 'other_text',
      },
    ]);
    expect(events('same_work_batch')).toMatchObject([{ same: 0, other_text: 1, textReads: 2 }]);
  });

  it('одна ссылка и повтор записи сводятся без текста', () => {
    const repost = { ...noText, url: site.url };
    take('on', site, repost, noText);
    expect(cardOf(repost)).toBe(cardOf(site));
    take('on', { ...site, title: 'Foreman (updated)' });
    expect(cardOf(site)).toBe(`cluster-${site.id}`);
  });

  it('запись идёт к своей работе, а не к первой похожей', () => {
    const pipes = vacancy('src-site-b', '2', 'Foreman', PIPES);
    take('on', site, pipes, otherText);
    expect(cardOf(otherText)).toBe(cardOf(pipes));
  });

  it('один номер на разных досках не соединяет', () => {
    const twin = vacancy('src-board', '1', 'Foreman', PIPES);
    take('on', site, twin);
    expect(cardOf(twin)).not.toBe(cardOf(site));
  });

  describe('200 карточек с одним названием', () => {
    const many = Array.from({ length: 200 }, (_, n) =>
      vacancy(`src-many-${n}`, '1', 'Foreman', duties(`own${n}x`)),
    );
    const fresh = vacancy('src-fresh', '1', 'Foreman', duties('fresh'));
    const cards = () =>
      db.prepare('SELECT id, cluster_json AS json FROM vacancy_clusters ORDER BY id').all();
    const seed = () => {
      for (const record of many) store.replaceSourceSlice(record.provenance.sourceId, [record]);
      store.saveClusters(many.map((record) => createClusterFromVacancy(record)));
    };

    it('карточек читается не больше предела, решение отмечено отдельно', () => {
      seed();
      const read = vi.spyOn(store, 'getCluster');
      take('on', fresh);
      expect(read.mock.calls.length).toBeLessThanOrEqual(MAX_CARD_CHECKS + 1);
      expect(cardOf(fresh)).toBe(`cluster-${fresh.id}`);
      expect(events('same_work_batch')).toMatchObject([
        { limit: 1, no_text: 0, other_text: 0, cardReads: MAX_CARD_CHECKS },
      ]);
    });

    it('count: карточки те же, что без правила', () => {
      seed();
      take('off', fresh);
      const before = cards();
      store.close();
      store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
      db = store.transactionDatabase();
      seed();
      const read = vi.spyOn(store, 'getCluster');
      take('count', fresh);
      expect(read.mock.calls.length).toBeLessThanOrEqual(MAX_CARD_CHECKS + 1);
      expect(cards()).toEqual(before);
    });

    it('пришедший текст читает не больше предела', () => {
      seed();
      const { fullDescription: _text, ...empty } = fresh;
      const waiting = { ...empty, description: '' } as UnifiedVacancy;
      take('on', waiting);
      store.replaceSourceSlice(fresh.provenance.sourceId, [fresh]);
      const read = vi.spyOn(store, 'getCluster');
      clusterBatchByKeys(withRule('on'), [clusterProjectionOf(fresh)], { textArrived: true });
      // Сверх предела — своя карточка записи.
      expect(read.mock.calls.length).toBeLessThanOrEqual(MAX_CARD_CHECKS + 1);
      expect(cardOf(fresh)).toBe(`cluster-${fresh.id}`);
    });
  });
});

describe('текст пришёл позже', () => {
  const arrived = { ...noText, fullDescription: `${WELDING} apply now` };
  const textStep = (mode: SameWorkMode) => {
    store.replaceSourceSlice(arrived.provenance.sourceId, [arrived]);
    clusterBatchByKeys(withRule(mode), [clusterProjectionOf(arrived)], { textArrived: true });
  };

  it('карточка из одной записи уходит к своей работе', () => {
    take('on', site, noText);
    expect(cardOf(noText)).not.toBe(cardOf(site));
    textStep('on');
    expect(cardOf(noText)).toBe(`cluster-${site.id}`);
    expect(events('same_work_joined')).toHaveLength(1);
  });

  it('карточка с другими записями не двигается', () => {
    take('on', site, noText);
    const alone = store.getCluster(cardOf(noText))!;
    mergeVacancyIntoCluster(alone, vacancy('src-extra', '5', 'Foreman', PIPES));
    store.saveClusters([alone]);
    textStep('on');
    expect(cardOf(noText)).toBe(alone.id);
  });

  it('count ничего не соединяет', () => {
    take('on', site, noText);
    textStep('count');
    expect(cardOf(noText)).not.toBe(cardOf(site));
  });
});

describe('замена снятой записи', () => {
  const long = vacancy('src-long', '7', 'Foreman', `${PIPES} ${duties('extra')}`);
  const replaceWith = (mode: SameWorkMode, members: UnifiedVacancy[]) => {
    const card = createClusterFromVacancy(members[0]!);
    for (const member of members.slice(1)) mergeVacancyIntoCluster(card, member);
    for (const member of members) store.replaceSourceSlice(member.provenance.sourceId, [member]);
    store.saveClusters([card]);
    const records = createCatalogTextRecords(db, store, { sameWork: mode });
    store.markExpired([members[0]!.id], SEEN);
    records.step();
    return store.getCluster(card.id)!.primaryUrl;
  };

  it.each([
    ['on', samePosting.url],
    ['count', long.url],
    ['off', long.url],
  ] as const)('%s: из живых берётся %s', (mode, url) => {
    expect(replaceWith(mode, [site, long, samePosting])).toBe(url);
  });

  it('своей работы среди живых нет: выбор прежний', () => {
    expect(replaceWith('on', [site, long])).toBe(long.url);
  });
});

it.each([
  [undefined, 'off'],
  ['', 'off'],
  ['yes', 'off'],
  ['count', 'count'],
  ['on', 'on'],
])('OPENQAREER_SAME_WORK=%s — %s', (value, mode) => {
  expect(sameWorkMode(value)).toBe(mode);
});
