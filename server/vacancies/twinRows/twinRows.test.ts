import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLACEMENT_TABLES } from '../../companyDirectory/placement/placementSchema';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { WorkdayDetailFetch } from '../detailFetch';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from '../vacancyDeduplicator';
import { openTwinRowsFile, type TwinRowsFile } from './twinRowsFile';
import { nextPortion, sampled, TwinPass } from './twinRowsPass';
import { judgeTwins, MAX_CARD_SOURCES, NO_SKIPS, twinNodes } from './twinRowsPlan';
import { DISK_FLOOR_MB, hasTwinRowsRoom, twinRowsMode } from './twinRowsSchedule';
import { removeTwinRows, returnTwinRows } from './twinRowsStep';

const HOST = 'eijc.fa.em2.oraclecloud.com';
const NODE = 'eijc-fa-em2-oraclecloud-com';
const MAIN = `ats-oracle-${HOST}/CX_1`;
const LOWER = `ats-oracle-${HOST}/cx_1`;
const FEED = `src-fh-oracle-${NODE}-jobsearch`;
const NOW = Date.parse('2026-12-27T06:00:00.000Z');
const DAY = 86_400_000;
const LONG = 'Design and run cloud platforms for our customers. '.repeat(30);

interface Extra {
  readonly text?: string;
  readonly company?: string;
  readonly seen?: number;
}

function vacancy(sourceId: string, number: string, extra: Extra = {}): UnifiedVacancy {
  const site = /CX_1/iu.exec(sourceId)?.[0] ?? 'jobsearch';
  const url = `https://${HOST}/hcmUI/CandidateExperience/en/sites/${site}/job/${number}`;
  return {
    id: `${sourceId}:${number}`,
    fingerprint: `fp-${sourceId}-${number}`,
    title: 'Application Engineer',
    company: extra.company ?? 'Al Shirawi Group',
    location: 'Dubai',
    description: extra.text ?? LONG,
    fullDescription: extra.text ?? LONG,
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      externalId: number,
      observedAt: new Date(extra.seen ?? NOW - DAY).toISOString(),
    },
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
  };
}

const closers: (() => void)[] = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
  vi.restoreAllMocks();
});

/** Каждая группа записей становится одной карточкой со страницей. */
function seed(groups: readonly (readonly UnifiedVacancy[])[]) {
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  const dir = mkdtempSync(join(tmpdir(), 'oq-twins-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(dir, 'pool.db') });
  const file = openTwinRowsFile(join(dir, 'pool.db.twin-rows'));
  closers.push(() => {
    file.close();
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const db = store.transactionDatabase();
  db.exec(PLACEMENT_TABLES);
  const all = groups.flat();
  for (const sourceId of new Set(all.map((item) => item.provenance.sourceId))) {
    const own = all.filter((item) => item.provenance.sourceId === sourceId);
    store.replaceSourceSlice(sourceId, own);
    store.saveSourceState({
      sourceId,
      lastSyncAt: new Date(NOW - DAY).toISOString(),
      lastStatus: 'healthy',
      itemsFoundTotal: own.length,
      itemsActiveTotal: own.length,
    });
    for (const item of own)
      db.prepare('UPDATE vacancy_pool_index SET observed_ms = ? WHERE id = ?').run(
        Date.parse(item.provenance.observedAt),
        item.id,
      );
  }
  store.saveClusters(
    groups.map(([first, ...rest]) => {
      const cluster = createClusterFromVacancy(first!);
      for (const item of rest) mergeVacancyIntoCluster(cluster, item);
      return cluster;
    }),
  );
  return { db, store, file };
}

const three = (number: string) => [
  vacancy(MAIN, number),
  vacancy(LOWER, number),
  vacancy(FEED, number),
];
const boards = (db: DatabaseSync) => twinNodes(db).get(NODE)!;
const judge = (db: DatabaseSync, numbers = ['1']) => judgeTwins(db, boards(db), numbers, NOW);
const clean = (db: DatabaseSync, file: TwinRowsFile, numbers = ['1'], budgetMs = 10_000) =>
  removeTwinRows({
    db,
    file,
    node: NODE,
    boards: boards(db),
    groups: judge(db, numbers).groups,
    now: NOW,
    budgetMs,
  });

const TABLES = [
  'vacancy_pool',
  'vacancy_pool_text',
  'vacancy_pool_index',
  'vacancy_cluster_input',
  'vacancy_match_facts',
  'vacancy_match_row',
  'vacancy_semantic',
  'vacancy_company',
  'vacancy_text_need',
  'vacancy_clusters',
  'vacancy_cluster_keys',
  'catalog_entries',
  'catalog_first_seen',
  'catalog_entry_facets',
];
function snapshot(db: DatabaseSync) {
  const known = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?");
  return Object.fromEntries(
    TABLES.filter((table) => known.get(table)).map((table) => [
      table,
      (db.prepare(`SELECT * FROM ${table}`).all() as object[])
        .map((row) =>
          JSON.stringify(row, (_, value: unknown) =>
            value instanceof Uint8Array ? Buffer.from(value).toString('hex') : value,
          ),
        )
        .sort(),
    ]),
  );
}
const ids = (db: DatabaseSync) =>
  (db.prepare('SELECT id FROM vacancy_pool ORDER BY id').all() as { id: string }[]).map(
    (row) => row.id,
  );
/** У карточки вакансии становится столько источников. */
function grow(db: DatabaseSync, number: string, count = MAX_CARD_SOURCES + 1): void {
  const id = `cluster-${MAIN}:${number}`;
  const read = db.prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?');
  const card = JSON.parse((read.get(id) as { json: string }).json) as { sources: unknown[] };
  const sources = Array.from({ length: count }, (_, at) => card.sources[at] ?? card.sources[0]);
  db.prepare('UPDATE vacancy_clusters SET cluster_json = ? WHERE id = ?').run(
    JSON.stringify({ ...card, sources }),
    id,
  );
}
const page = (db: DatabaseSync) =>
  db.prepare('SELECT entry_key, path, title, company, status FROM catalog_entries').all();

describe('какие строки Oracle лишние (B973)', () => {
  it('оставляет одну строку вакансии, ту, чьим id названа карточка', () => {
    const { db } = seed([three('1')]);
    expect(judge(db)).toEqual({
      groups: [
        expect.objectContaining({
          number: '1',
          cardId: `cluster-${MAIN}:1`,
          keeper: expect.objectContaining({ id: `${MAIN}:1` }),
          extras: [`${LOWER}:1`, `${FEED}:1`],
        }),
      ],
      skipped: NO_SKIPS,
    });
  });

  it('строка доски, записанной за компанией, важнее', () => {
    const { db } = seed([three('1')]);
    db.prepare(
      `INSERT INTO company_placement
         (placement_id, company_key, type, priority, source_id, discovered_by, updated_at)
       VALUES ('p', 'al-shirawi', 'ats', 1, ?, 'test', 0)`,
    ).run(LOWER);
    expect(judge(db).groups[0]!.keeper.id).toBe(`${LOWER}:1`);
  });

  it('имя узла вместо компании не мешает убрать строку и не даёт ей старшинства', () => {
    const { db } = seed([three('1')]);
    db.prepare(
      `INSERT INTO company_placement
         (placement_id, company_key, type, priority, source_id, discovered_by, updated_at)
       VALUES ('p', ?, 'ats', 1, ?, 'test', 0)`,
    ).run(`${NODE}-jobsearch`, FEED);
    expect(judge(db).groups[0]).toMatchObject({
      keeper: { id: `${MAIN}:1` },
      extras: [`${LOWER}:1`, `${FEED}:1`],
    });
  });

  it('не трогает то, что никто не видел три дня или чья доска не читается', () => {
    const old = { seen: NOW - 4 * DAY };
    const { db } = seed([[vacancy(MAIN, '1', old), vacancy(LOWER, '1', old)], three('2')]);
    expect(judge(db)).toEqual({ groups: [], skipped: { ...NO_SKIPS, stale: 1 } });
    db.exec("UPDATE vacancy_source_state SET last_status = 'error'");
    expect(judge(db, ['2'])).toEqual({ groups: [], skipped: { ...NO_SKIPS, stale: 2 } });
  });

  it('не трогает строку другой карточки, другой компании и единственную с текстом', () => {
    const { db } = seed([
      [vacancy(MAIN, '1')],
      [vacancy(LOWER, '1')],
      [vacancy(MAIN, '2'), vacancy(LOWER, '2')],
      [vacancy(MAIN, '3', { text: '' }), vacancy(LOWER, '3', { seen: NOW - 5 * DAY })],
    ]);
    db.prepare("INSERT INTO vacancy_company VALUES (?, 'other', 'test', 0)").run(`${LOWER}:2`);
    db.prepare("INSERT INTO vacancy_company VALUES (?, 'own', 'test', 0)").run(`${MAIN}:2`);
    expect(judge(db, ['1', '2', '3'])).toEqual({
      groups: [],
      skipped: { ...NO_SKIPS, otherCard: 1, company: 1, text: 1 },
    });
  });

  it('не меняет полное описание на короткое, где бы оно ни лежало', () => {
    const { db } = seed([
      [vacancy(MAIN, '1', { text: 'Short note.' }), vacancy(FEED, '1', { seen: NOW - 5 * DAY })],
      [
        vacancy(MAIN, '2', { text: '' }),
        vacancy(FEED, '2', { text: 'Only text there is.', seen: NOW - 5 * DAY }),
      ],
    ]);
    expect(db.prepare('SELECT id FROM vacancy_pool_text').all()).toEqual([{ id: `${FEED}:1` }]);
    expect(judge(db, ['1', '2'])).toEqual({ groups: [], skipped: { ...NO_SKIPS, text: 2 } });
  });

  it('карточку, на которую ссылается человек, не трогает', () => {
    const { db } = seed([three('1')]);
    db.exec('CREATE TABLE IF NOT EXISTS applications (id TEXT PRIMARY KEY, cluster_id TEXT)');
    db.prepare("INSERT INTO applications (id, cluster_id) VALUES ('a', ?)").run(
      `cluster-${MAIN}:1`,
    );
    expect(judge(db)).toEqual({ groups: [], skipped: { ...NO_SKIPS, people: 2 } });
  });

  it('слишком большую карточку оставляет, остальные разбирает', () => {
    const { db } = seed([three('1'), three('2')]);
    grow(db, '1');
    const { groups, skipped } = judge(db, ['1', '2']);
    expect(groups.map(({ number }) => number)).toEqual(['2']);
    expect(skipped).toEqual({ ...NO_SKIPS, large: 2 });
  });

  it('карточку ровно с предельным числом источников берёт', () => {
    const { db } = seed([three('1')]);
    grow(db, '1', MAX_CARD_SOURCES);
    expect(judge(db).skipped.large).toBe(0);
  });
});

describe('уборка и возврат (B973)', () => {
  it('убирает лишние строки, карточка и её адрес остаются', () => {
    const { db, file } = seed([three('1')]);
    const before = page(db);
    expect(clean(db, file)).toMatchObject({ removed: 2, cards: 1, changed: 0, left: [] });
    expect(ids(db)).toEqual([`${MAIN}:1`]);
    expect(page(db)).toEqual(before);
    expect(db.prepare('SELECT items_count FROM vacancy_clusters').get()).toEqual({
      items_count: 1,
    });
    const keys = db.prepare('SELECT key FROM vacancy_cluster_keys').all() as { key: string }[];
    expect(keys.map(({ key }) => key)).toContain(`${MAIN}:1`);
    expect(keys.filter(({ key }) => key.includes(LOWER) || key.includes(FEED))).toEqual([]);
  });

  it('возвращает всё строка в строку, и после двух порций одной карточки тоже', () => {
    const { db, file } = seed([[...three('1'), ...three('2')], three('3')]);
    db.prepare("INSERT INTO vacancy_company VALUES (?, 'own', 'test', 0)").run(`${MAIN}:1`);
    const before = snapshot(db);
    clean(db, file, ['1']);
    clean(db, file, ['2', '3']);
    expect(ids(db)).toEqual([`${MAIN}:1`, `${MAIN}:2`, `${MAIN}:3`]);
    expect(returnTwinRows(db, file)).toMatchObject({ returned: 4, packsLeft: 1 });
    expect(returnTwinRows(db, file)).toMatchObject({
      returned: 2,
      packsLeft: 0,
      cards: { exact: 1, added: 0, noCard: 0 },
    });
    expect(snapshot(db)).toEqual(before);
  });

  it('карточку, обновлённую после уборки, возврат дополняет, а не затирает', () => {
    const { db, file } = seed([three('1')]);
    clean(db, file);
    db.exec(
      "UPDATE vacancy_clusters SET cluster_json = json_set(cluster_json, '$.location', 'Sharjah')",
    );
    expect(returnTwinRows(db, file).cards).toEqual({ exact: 0, added: 1, noCard: 0 });
    const { json } = db.prepare('SELECT cluster_json AS json FROM vacancy_clusters').get() as {
      json: string;
    };
    expect(JSON.parse(json)).toMatchObject({ location: 'Sharjah', vacanciesCount: 3 });
    expect((JSON.parse(json) as { sources: unknown[] }).sources).toHaveLength(3);
  });

  it('вернувшуюся саму вакансию копия не затирает', () => {
    const { db, store, file } = seed([three('1')]);
    clean(db, file);
    store.mergeSourceSlice(LOWER, [vacancy(LOWER, '1', { text: `${LONG} New.` })]);
    expect(returnTwinRows(db, file)).toMatchObject({ returned: 1, already: 1 });
    expect(ids(db)).toHaveLength(3);
  });

  it('закрывшуюся после уборки вакансию возврат не открывает', () => {
    const { db, file } = seed([three('1')]);
    clean(db, file);
    db.prepare('UPDATE vacancy_pool SET expired_at = ? WHERE id = ?').run(
      new Date(NOW).toISOString(),
      `${MAIN}:1`,
    );
    expect(returnTwinRows(db, file)).toMatchObject({ returned: 0, closed: 2, packsLeft: 0 });
    expect(ids(db)).toEqual([`${MAIN}:1`]);
  });

  it('описание, изменившееся у оставшейся строки, запрашивается заново', () => {
    const { db, store, file } = seed([three('1')]);
    clean(db, file);
    store.mergeSourceSlice(MAIN, [vacancy(MAIN, '1', { text: `${LONG} Changed.` })]);
    returnTwinRows(db, file);
    expect(db.prepare('SELECT id FROM vacancy_text_need ORDER BY id').all()).toEqual([
      { id: `${LOWER}:1` },
      { id: `${FEED}:1` },
    ]);
  });

  it('ссылка человека, появившаяся после отбора, оставляет карточку как была', () => {
    const { db, file } = seed([three('1')]);
    const { groups } = judge(db);
    const before = snapshot(db);
    db.exec('CREATE TABLE IF NOT EXISTS applications (id TEXT PRIMARY KEY, cluster_id TEXT)');
    db.prepare("INSERT INTO applications (id, cluster_id) VALUES ('a', ?)").run(
      `cluster-${MAIN}:1`,
    );
    const input = { db, file, node: NODE, boards: boards(db), groups, now: NOW };
    expect(removeTwinRows(input)).toMatchObject({ removed: 0, changed: 1 });
    expect(snapshot(db)).toEqual(before);
    expect(file.left()).toBe(0);
  });

  it('карточку, выросшую после отбора, не переписывает', () => {
    const { db, file } = seed([three('1')]);
    const { groups } = judge(db);
    grow(db, '1');
    const before = snapshot(db);
    const input = { db, file, node: NODE, boards: boards(db), groups, now: NOW };
    expect(removeTwinRows(input)).toMatchObject({ removed: 0, changed: 1 });
    expect(snapshot(db)).toEqual(before);
  });

  it('не успевшие карточки отдаёт следующей порции', () => {
    const { db, file } = seed([three('1'), three('2')]);
    const result = clean(db, file, ['1', '2'], 0.000_001);
    expect(result.removed + result.left.flatMap((group) => group.extras).length).toBe(4);
  });
});

describe('проход по узлам (B973)', () => {
  const answering = (open: readonly string[], status = 200): WorkdayDetailFetch =>
    vi.fn(async () => ({
      status,
      payload: {
        count: open.length,
        hasMore: false,
        items: open.map((Id) => ({ Id, ExternalPostedStartDate: '2026-12-01' })),
      },
    })) as unknown as WorkdayDetailFetch;

  async function walk(
    db: DatabaseSync,
    file: TwinRowsFile,
    fetchDetail: WorkdayDetailFetch,
    mode: 'count' | 'on' = 'on',
  ) {
    const pass = new TwinPass({ db, mode, file, fetchDetail, now: () => NOW });
    for (let steps = 0; steps < 50; steps += 1) {
      const step = await pass.step();
      if (step.passDone || step.throttled) return step;
    }
    throw new Error('pass did not finish');
  }

  it('счёт ничего не пишет и площадку не спрашивает', async () => {
    const { db, file } = seed([three('1'), three('2')]);
    const before = snapshot(db);
    const fetchDetail = answering([]);
    const { tally } = await walk(db, file, fetchDetail, 'count');
    expect(tally).toMatchObject({ nodes: 1, rows: 4, cards: 2 });
    expect(tally.examples).toHaveLength(4);
    expect(tally.examples).toContain(`${LOWER}:1 → ${MAIN}:1`);
    expect(fetchDetail).not.toHaveBeenCalled();
    expect(snapshot(db)).toEqual(before);
  });

  it('примеров не больше ста, и порядок чтения на выбор не влияет', () => {
    const lines = Array.from({ length: 1_000 }, (_, index) => `строка ${index}`);
    const atOnce = sampled([], lines);
    expect(atOnce).toHaveLength(100);
    const inParts = [...lines]
      .reverse()
      .reduce<readonly string[]>((kept, line) => sampled(kept, [line]), []);
    expect(inParts).toEqual(atOnce);
    expect(atOnce.filter((line) => Number(line.slice(7)) < 500).length).toBeGreaterThan(30);
    expect(atOnce.filter((line) => Number(line.slice(7)) >= 500).length).toBeGreaterThan(30);
  });

  it('убирает только то, что площадка назвала открытым', async () => {
    const { db, file } = seed([three('1'), three('2')]);
    const { tally } = await walk(db, file, answering(['1']));
    expect(tally).toMatchObject({ rows: 2, notOpen: 2 });
    expect(ids(db)).toHaveLength(4);
  });

  it('на отказ ждёт, а молчащий узел оставляет', async () => {
    const { db, file } = seed([three('1')]);
    expect((await walk(db, file, answering([], 429))).throttled).toBe(true);
    expect((await walk(db, file, answering([], 500))).tally).toMatchObject({
      rows: 0,
      noAnswer: 3,
    });
    expect(ids(db)).toHaveLength(3);
  });

  it('остановка службы во время запроса ничего не пишет', async () => {
    const { db, file } = seed([three('1')]);
    let stopped = false;
    const fetchDetail: WorkdayDetailFetch = async (url, format) => {
      stopped = true;
      return answering(['1'])(url, format);
    };
    const pass = new TwinPass({
      db,
      mode: 'on',
      file,
      fetchDetail,
      now: () => NOW,
      stopped: () => stopped,
    });
    expect(await pass.step()).toMatchObject({ asked: true, wrote: false });
    expect(ids(db)).toHaveLength(3);
    expect(file.left()).toBe(0);
  });

  it('порция растёт по 5 до десяти строк и уменьшается вдвое, когда запись дольше 100 мс', () => {
    expect([nextPortion(5, 40), nextPortion(10, 99), nextPortion(10, 101)]).toEqual([10, 10, 5]);
    expect(nextPortion(5, 500)).toBe(5);
  });
});

describe('когда уборка идёт (B973)', () => {
  it('без ключа и с непонятным значением выключена', () => {
    expect([undefined, '', 'yes', 'on:x'].map((value) => twinRowsMode(value).kind)).toEqual(
      Array(4).fill('off'),
    );
    expect(twinRowsMode(`on:${NODE}`)).toEqual({ kind: 'on', only: NODE });
  });

  it('место под весь файл копий вычитается до старта', () => {
    expect(hasTwinRowsRoom(DISK_FLOOR_MB + 511, 512)).toBe(false);
    expect(hasTwinRowsRoom(DISK_FLOOR_MB + 512, 512)).toBe(true);
  });
});
