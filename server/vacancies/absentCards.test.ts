import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { AbsentConfirm, absentConfirmPerTurn } from './absentCards';
import { openCollectorIntake } from './collectorIntake';
import { detachVacanciesByKeys, type KeyedClusterStore } from './keyedClusterer';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { prunePoolInBatches } from './poolPruneBatches';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const T0 = Date.parse('2026-12-25T10:00:00.000Z');
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const HOST = 'acme.fa.us2.oraclecloud.com';
const SOURCE = 'src-fh-oracle-acme-fa-us2-oraclecloud-com-cx';
const TWIN = 'ats-greenhouse-acme';

const source = (id: string): VacancySourceConfig =>
  ({
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX/jobs`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  }) as VacancySourceConfig;

function vacancy(sourceId: string, key: string): UnifiedVacancy {
  const url = `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX/job/${key}`;
  const at = new Date(T0).toISOString();
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `${sourceId}:${key}`,
    title: `Backend Engineer ${key}`,
    company: `Firm ${key}Q`,
    description: 'Go, Kubernetes',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      externalId: key,
      sourceUrl: url,
      observedAt: at,
    },
    publishedAt: at,
    status: 'active',
  };
}

function anotherBoardCopy(key: string): UnifiedVacancy {
  const copy = vacancy(TWIN, key);
  const url = `https://boards.example.com/jobs/${key}`;
  return { ...copy, url, provenance: { ...copy.provenance!, sourceUrl: url } };
}

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
  vi.restoreAllMocks();
});

/** Список площадки меняется по ходу теста; карточки отвечают из `alive`. */
async function world(buffered = false, twin?: string) {
  const dir = mkdtempSync(join(tmpdir(), 'oq-absent-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(dir, 'main.db') });
  closers.push(() => pool.close());
  const listed = { keys: ['100', '101', '102'] };
  const engine = new MultiSourceVacancyEngine({
    sources: [SOURCE, ...(twin ? [TWIN] : [])].map(source),
    pool,
    // Копия — та же вакансия под другим источником: она сходится в один кластер с оригиналом.
    fetcher: async (item: VacancySourceConfig) =>
      item.id === TWIN
        ? [anotherBoardCopy(twin!)]
        : listed.keys.map((key) => vacancy(item.id, key)),
    recluster: { mode: 'keyed', batchSize: 10 },
  });
  const intake = buffered
    ? openCollectorIntake({
        database: pool.transactionDatabase(),
        path: join(dir, 'collector.db'),
        enabled: true,
        log: { warn: vi.fn(), info: vi.fn() },
      })
    : undefined;
  if (intake) {
    engine.attachCollector({ queue: intake });
    closers.push(() => intake.close());
  }
  const store = (engine as unknown as { keyedStore(): KeyedClusterStore }).keyedStore();
  let at = T0;
  const read = async (keys: string[]) => {
    listed.keys = keys;
    at += 3 * HOUR;
    await engine.syncDue(at);
    await intake?.drain(engine);
  };
  await read(listed.keys);

  const platform = { alive: new Set(['100']), status: 200, partial: false, asked: [] as string[] };
  let clock = at;
  // Одна проверка на весь тест: паузу площадки она помнит между ходами.
  const checks = new Map<number, AbsentConfirm>();
  const build = (perTurn: number) =>
    new AbsentConfirm({
      database: pool.transactionDatabase(),
      expire: (links, atIso) => {
        pool.markExpired(
          links.map((link) => link.id),
          atIso,
        );
        detachVacanciesByKeys(store, links);
      },
      now: () => clock,
      perTurn,
      fetchDetail: async (url) => {
        platform.asked.push(url);
        const ids = /Id=%22([^"]+?)%22/.exec(url)![1]!.split('%2C');
        const items = ids.filter((id) => platform.alive.has(id)).map((Id) => ({ Id }));
        return { status: platform.status, payload: { items, hasMore: platform.partial } } as never;
      },
    });
  const confirm = (perTurn = 1) => {
    if (!checks.has(perTurn)) checks.set(perTurn, build(perTurn));
    return checks.get(perTurn)!.step();
  };
  const later = (ms: number) => void (clock += ms);
  const alive = () => pool.loadSourceLinks(SOURCE).map((link) => link.id.split(':')[1]);
  const expired = () => [...pool.expiredAmong(['100', '101', '102'].map((k) => `${SOURCE}:${k}`))];
  const clusters = () =>
    Number(
      (
        pool.transactionDatabase().prepare('SELECT count(*) AS n FROM vacancy_clusters').get() as {
          n: number;
        }
      ).n,
    );
  const unparsed = () => build(1).unparsed();
  return { pool, read, confirm, platform, later, alive, expired, clusters, unparsed };
}

describe('пропавшие из списка Oracle снимаются по подтверждению (B911)', () => {
  it.each([
    ['напрямую', false],
    ['через буфер', true],
  ])(
    'чтение %s никого не удаляет; пустой ответ при живой контрольной снимает',
    async (_, buffer) => {
      const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
      const w = await world(buffer);
      await w.read(['100']);
      expect(w.alive()).toEqual(['100', '101', '102']);
      expect(w.expired()).toEqual([]);
      // Пропавшие не отцеплены от своих кластеров, пока площадка не ответила.
      expect(w.clusters()).toBe(3);

      expect(await w.confirm()).toEqual({ asked: 2, removed: 2, kept: 0, undecided: 0 });
      expect(w.expired()).toEqual([`${SOURCE}:101`, `${SOURCE}:102`]);
      expect(w.clusters()).toBe(1);
      const trace = info.mock.calls.map((call) => String(call[0])).join('\n');
      expect(trace).toContain('"reason":"detail_empty"');
      expect(trace).toContain('/job/101');
    },
  );

  it('пустое чтение тоже ставит пропавших в очередь карточек (B985)', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const w = await world();
    await w.read([]);
    const queued = w.pool
      .transactionDatabase()
      .prepare('SELECT card_id FROM vacancy_absent_queue ORDER BY card_id')
      .all() as { card_id: string }[];
    expect(queued.map((row) => row.card_id)).toEqual(['100', '101', '102']);
    expect(w.alive()).toEqual(['100', '101', '102']);
  });

  it('после снятия карточка с живой копией из другого источника остаётся', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const w = await world(false, '101');
    expect(w.clusters()).toBe(3);
    await w.read(['100']);
    expect(await w.confirm()).toMatchObject({ removed: 2 });
    expect(w.clusters()).toBe(2);
  });

  it('B973: пропавшую из своего списка, но показанную соседней доской, спрашивает как прежде', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const w = await world();
    await w.read(['100']);
    w.platform.alive = new Set(['100', '101']);
    expect(w.pool.markHoldersSeen([`${SOURCE}:101`, `${SOURCE}:102`], Date.now() + 9 * DAY)).toBe(
      2,
    );
    // Обе остались в очереди: открытую на узле держит ответ площадки, закрытую он же снимает.
    expect(await w.confirm()).toMatchObject({ asked: 2, kept: 1, removed: 1 });
    expect(w.alive()).toEqual(['100', '101']);
    expect(w.expired()).toEqual([`${SOURCE}:102`]);
  });

  it('оставленная открытой переживает уборку невиденного при полном чтении доски', async () => {
    const w = await world();
    await w.read(['100']);
    const database = w.pool.transactionDatabase();
    database.exec('UPDATE vacancy_pool_index SET observed_ms = 0');
    database
      .prepare(
        `INSERT INTO company_placement
           (placement_id, type, priority, source_id, last_full_read_at, discovered_by, updated_at)
         VALUES ('p1', 'ats', 1, ?, ?, 'test', 0)`,
      )
      .run(SOURCE, Date.now());
    prunePoolInBatches(database, [SOURCE], { chunkRows: 100, budgetMs: 50 });
    expect(w.alive()).toEqual(['100', '101', '102']);
  });

  it.each(['100', '101'])(
    'жива только карточка %s: закрывшаяся контрольная заменяется другой',
    async (live) => {
      vi.spyOn(console, 'info').mockImplementation(() => undefined);
      const w = await world();
      await w.read(['100', '101']);
      w.platform.alive = new Set([live]);
      await w.confirm();
      w.later(2 * HOUR);
      await w.confirm();
      expect(w.expired()).toEqual([`${SOURCE}:102`]);
    },
  );

  it('карточка без даты начала остаётся и спрашивается снова только через 3 суток', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const w = await world();
    await w.read(['100']);
    w.platform.alive.add('101');
    expect(await w.confirm()).toMatchObject({ removed: 1, kept: 1 });
    expect(w.expired()).toEqual([`${SOURCE}:102`]);
    w.later(2 * DAY);
    expect((await w.confirm()).asked).toBe(0);

    w.later(2 * DAY);
    w.platform.alive.delete('101');
    expect(await w.confirm()).toMatchObject({ removed: 1 });
    expect(w.expired()).toContain(`${SOURCE}:101`);
  });

  it('контрольная не пришла: пачка ничего не снимает', async () => {
    const w = await world();
    await w.read(['100']);
    w.platform.alive.clear();
    expect(await w.confirm()).toMatchObject({ removed: 0, undecided: 2 });
    expect(w.expired()).toEqual([]);
  });

  it('адрес не разобран: пропавшая не снимается и не спрашивается', async () => {
    const w = await world();
    const database = w.pool.transactionDatabase();
    database
      .prepare('UPDATE vacancy_pool_index SET url = ? WHERE id = ?')
      .run('https://jobs.example.com/job/101', `${SOURCE}:101`);
    await w.read(['100', '102']);
    expect(await w.confirm()).toMatchObject({ asked: 0, removed: 0 });
    expect(w.alive()).toEqual(['100', '101', '102']);
    expect(w.unparsed()).toEqual({ count: 1, sources: [SOURCE] });
  });

  it('припаркованная: после починки адреса спрашивается, закрытая выходит из счёта', async () => {
    const w = await world();
    const database = w.pool.transactionDatabase();
    const address = database.prepare('UPDATE vacancy_pool_index SET url = ? WHERE id = ?');
    const id = `${SOURCE}:101`;
    const { url: good } = database
      .prepare('SELECT url FROM vacancy_pool_index WHERE id = ?')
      .get(id) as { url: string };
    address.run('https://jobs.example.com/job/101', id);
    await w.read(['100', '102']);
    expect(w.unparsed().count).toBe(1);
    address.run(good, id);
    expect(await w.confirm()).toMatchObject({ asked: 1 });
    expect(w.unparsed().count).toBe(0);

    address.run('https://jobs.example.com/job/102', `${SOURCE}:102`);
    await w.read(['100']);
    expect(w.unparsed().count).toBe(1);
    w.pool.markExpired([`${SOURCE}:102`], new Date().toISOString());
    expect(w.unparsed()).toEqual({ count: 0, sources: [] });
  });

  it('пустой список без единой свежей карточки: не спрашивается и не снимается', async () => {
    const w = await world();
    await w.read([]);
    expect(await w.confirm()).toMatchObject({ asked: 0, removed: 0 });
    expect(w.platform.asked).toEqual([]);
    expect(w.expired()).toEqual([]);
  });

  it('отказ площадки ничего не решает', async () => {
    const w = await world();
    await w.read(['100']);
    w.platform.status = 500;
    expect(await w.confirm()).toMatchObject({ removed: 0, undecided: 2 });
    expect(w.expired()).toEqual([]);
  });

  it('частичный ответ пачки ничего не решает', async () => {
    const w = await world();
    await w.read(['100']);
    w.platform.partial = true;
    expect(await w.confirm()).toMatchObject({ removed: 0, kept: 0, undecided: 2 });
    expect(w.expired()).toEqual([]);
  });

  it('429: ничего не решено, площадка отдыхает, и новые пропавшие тоже ждут', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const w = await world();
    await w.read(['100', '101']);
    w.platform.status = 429;
    expect(await w.confirm()).toMatchObject({ removed: 0, undecided: 1 });
    await w.read(['100']);
    w.platform.status = 200;
    expect((await w.confirm()).asked).toBe(0);
    w.later(16 * 60_000);
    expect(await w.confirm()).toMatchObject({ asked: 2, removed: 2 });
  });

  it('выключенная проверка: карточки остаются', async () => {
    const w = await world();
    await w.read(['100']);
    expect((await w.confirm(0)).asked).toBe(0);
    expect(w.platform.asked).toEqual([]);
    expect(w.alive()).toEqual(['100', '101', '102']);
  });

  it('вернувшаяся в список выходит из очереди без запроса', async () => {
    const w = await world();
    await w.read(['100']);
    await w.read(['100', '101', '102']);
    expect((await w.confirm()).asked).toBe(0);
    expect(w.platform.asked).toEqual([]);
  });

  it('выключатель разбирает только 0–20', () => {
    expect([undefined, '0', '5', '20', '21', 'off'].map(absentConfirmPerTurn)).toEqual([
      1, 0, 5, 20, 1, 1,
    ]);
  });
});
