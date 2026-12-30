import { describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/**
 * B230, срез 2: режим `keyed` сводит каждую волну с соседями из
 * `vacancy_cluster_keys`, а не с целым пулом. Замена среза площадки снимает
 * ушедшие записи с кластеров точечно; полная пересборка не вызывается никогда.
 */
function source(id: string): VacancySourceConfig {
  return {
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: `https://${id}.example/jobs`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  };
}

function vacancy(
  sourceId: string,
  key: string,
  over: Partial<UnifiedVacancy> = {},
): UnifiedVacancy {
  const url = `https://${sourceId}.example/jobs/${key}`;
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
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
    ...over,
  };
}

function build(
  readings: Map<string, UnifiedVacancy[]>,
  linkProbe?: (url: string) => Promise<{ status: number }>,
  sourceIds: readonly string[] = ['alpha', 'beta'],
) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  const engine = new MultiSourceVacancyEngine({
    sources: sourceIds.map(source),
    pool,
    fetcher: async (s) => readings.get(s.id) ?? [],
    recluster: { mode: 'keyed', batchSize: 2 },
    ...(linkProbe ? { linkProbe } : {}),
  });
  return { pool, engine };
}

describe('recluster mode keyed (B230)', () => {
  it('a wave clusters new records with their key neighbours across sources', async () => {
    const readings = new Map<string, UnifiedVacancy[]>([
      ['alpha', [vacancy('alpha', 'a1'), vacancy('alpha', 'a2'), vacancy('alpha', 'a3')]],
      // Та же ссылка → тот же кластер; чужая запись → свой кластер.
      [
        'beta',
        [
          vacancy('beta', 'a1', { url: 'https://alpha.example/jobs/a1?ref=beta' }),
          vacancy('beta', 'b9'),
        ],
      ],
    ]);
    const { pool, engine } = build(readings);

    await engine.syncDue();

    expect(engine.clusterRebuildCount).toBe(0);
    expect(engine.reclusterStats.pending).toBe(0);
    const clusters = pool.loadClusters();
    expect(clusters).toHaveLength(4);
    const shared = clusters.find((c) => c.vacanciesCount === 2)!;
    expect(shared.sources.map((s) => s.sourceId).sort()).toEqual(['alpha', 'beta']);
    // Проекция каталога видит новые кластеры сразу.
    expect(pool.loadCatalogEntriesPage({ limit: 10 }).items).toHaveLength(4);
    pool.close();
  });

  it('does not bring back a purged vacancy the source still lists', async () => {
    const readings = new Map([['alpha', [vacancy('alpha', 'a1'), vacancy('alpha', 'a2')]]]);
    const { pool, engine } = build(readings);
    await engine.syncDue();
    pool.refusedIntake = () => ({
      closed: new Set(['alpha:a1']),
      noRoom: new Set(),
      elsewhere: new Set(),
      holders: [],
    });
    pool.replaceSourceSlice('alpha', [vacancy('alpha', 'a2')]);

    await engine.syncSource('alpha');

    expect(pool.getVacancyIncludingExpired('alpha:a1')).toBeUndefined();
    expect(pool.getVacancy('alpha:a2')).toBeDefined();
    pool.close();
  });

  it('B910: доска Oracle не дублирует соседнюю и берёт вакансию, когда та её закрыла', async () => {
    const node = 'eify.fa.us6.oraclecloud.com';
    const [main, lower] = [`ats-oracle-${node}/CX_1`, `ats-oracle-${node}/cx_1`];
    const card = (sourceId: string, key: string) => {
      const site = sourceId.split('/')[1]!;
      const url = `https://${node}/hcmUI/CandidateExperience/en/sites/${site}/job/${key}`;
      return vacancy(sourceId, key, {
        url,
        provenance: {
          sourceType: 'json_api',
          sourceId,
          sourceUrl: url,
          observedAt: new Date().toISOString(),
        },
      });
    };
    const readings = new Map([[main, [card(main, '1'), card(main, '2')]]]);
    readings.set(lower, [card(lower, '1'), card(lower, '2'), card(lower, '3')]);
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const engine = new MultiSourceVacancyEngine({
      sources: [main, lower].map(source),
      pool,
      fetcher: async (s) => readings.get(s.id) ?? [],
      recluster: { mode: 'keyed', batchSize: 2 },
      // Площадка отдаёт только контрольную: спрошенная пропавшая закрыта.
      workdayDetailFetch: async () => ({
        status: 200,
        payload: { items: [{ Id: '1' }], hasMore: false },
      }),
    });
    await engine.syncSource(main);
    await engine.syncSource(lower);
    const ids = () =>
      pool
        .loadVacancies()
        .map(({ id }) => id)
        .sort();
    expect(ids()).toEqual([`${main}:1`, `${main}:2`, `${lower}:3`]);

    readings.set(main, [card(main, '1')]);
    await engine.syncSource(main);
    (engine as unknown as { confirmAbsentCards(p: unknown): void }).confirmAbsentCards(pool);
    await vi.waitFor(() => expect(ids()).not.toContain(`${main}:2`));
    await engine.syncSource(lower);

    expect(ids()).toEqual([`${main}:1`, `${lower}:2`, `${lower}:3`]);
    pool.close();
  });

  it('B973: чтение соседней доски освежает держателя вместе с карточкой, новой записи нет', async () => {
    const node = 'ats-oracle-eify.fa.us6.oraclecloud.com';
    const [main, lower] = [`${node}/CX_1`, `${node}/cx_1`];
    const old = new Date(Date.now() - 5 * 86_400_000).toISOString();
    const held = (key: string): UnifiedVacancy => {
      const item = vacancy(main, key, { publishedAt: old });
      return { ...item, provenance: { ...item.provenance!, externalId: key, observedAt: old } };
    };
    const readings = new Map<string, UnifiedVacancy[]>([[main, [held('1'), held('2')]]]);
    const { pool, engine } = build(readings, undefined, [main, lower]);
    await engine.syncSource(main);
    const database = pool.transactionDatabase();
    const seen = () =>
      database
        .prepare(
          `SELECT i.id, i.observed_ms AS row, e.last_seen_ms AS card,
                  json_extract(c.cluster_json, '$.lastSeenAt') AS cluster
             FROM vacancy_pool_index i
             JOIN vacancy_cluster_keys k ON k.kind = 'member' AND k.key = i.id
             JOIN vacancy_clusters c ON c.id = k.cluster_id
             JOIN catalog_entries e ON e.cluster_id = c.id ORDER BY i.id`,
        )
        .all() as { id: string; row: number; card: number; cluster: string }[];
    expect(seen().map(({ row, card }) => [row, card])).toEqual([
      [Date.parse(old), Date.parse(old)],
      [Date.parse(old), Date.parse(old)],
    ]);

    const before = Date.now();
    readings.set(lower, [vacancy(lower, '1')]);
    await engine.syncSource(lower);

    const [shown, silent, ...rest] = seen();
    expect(rest).toEqual([]);
    expect(shown!.row).toBeGreaterThanOrEqual(before);
    expect(shown!.card).toBe(shown!.row);
    expect(Date.parse(shown!.cluster)).toBe(shown!.row);
    expect(silent).toEqual({
      id: `${main}:2`,
      row: Date.parse(old),
      card: Date.parse(old),
      cluster: old,
    });
    pool.close();
  });

  it('keeps closing vacancies while a full disk refuses the new ones', async () => {
    const old = Array.from({ length: 210 }, (_, i) => vacancy('alpha', `old${i}`));
    const readings = new Map([['alpha', old]]);
    let full = false;
    const pool = new SqliteVacancyPoolStore({
      databasePath: ':memory:',
      diskCritical: () => full,
    });
    const engine = new MultiSourceVacancyEngine({
      sources: [source('alpha')],
      pool,
      fetcher: async (s) => readings.get(s.id) ?? [],
      recluster: { mode: 'keyed', batchSize: 2 },
    });
    await engine.syncDue();
    full = true;
    readings.set('alpha', [
      old[0]!,
      ...Array.from({ length: 220 }, (_, i) => vacancy('alpha', `new${i}`)),
    ]);

    await engine.syncSource('alpha');

    expect(pool.countSourceSlice('alpha').total).toBe(1);
    pool.close();
  });

  it('replacing a source slice detaches gone records instead of rebuilding', async () => {
    const readings = new Map<string, UnifiedVacancy[]>([
      ['alpha', [vacancy('alpha', 'a1'), vacancy('alpha', 'a2')]],
      ['beta', [vacancy('beta', 'a1', { url: 'https://alpha.example/jobs/a1?ref=beta' })]],
    ]);
    const { pool, engine } = build(readings);
    await engine.syncDue();
    expect(pool.countClusters()).toBe(2);

    // alpha сняла обе и показала новую: a1 остаётся кластером beta, a2 исчезает совсем.
    // Пустое чтение никого не снимает (B985), поэтому в чтении есть a3.
    readings.set('alpha', [vacancy('alpha', 'a3')]);
    await engine.syncSource('alpha');

    expect(engine.clusterRebuildCount).toBe(0);
    const clusters = pool.loadClusters();
    expect(clusters.map((c) => c.sources.map((s) => s.sourceId).join()).sort()).toEqual([
      'alpha',
      'beta',
    ]);
    expect(engine.poolSize).toBe(2);
    pool.close();
  });

  it('a link that died leaves its cluster without loading every cluster', async () => {
    const readings = new Map<string, UnifiedVacancy[]>([
      ['alpha', [vacancy('alpha', 'a1'), vacancy('alpha', 'a2')]],
      ['beta', []],
    ]);
    const { pool, engine } = build(readings, async (url) => ({
      status: url.endsWith('/a2') ? 404 : 200,
    }));
    await engine.syncDue();
    expect(pool.countClusters()).toBe(2);

    await engine.probeSourceLinks('alpha');

    expect(engine.clusterRebuildCount).toBe(0);
    expect(pool.countClusters()).toBe(1);
    expect(pool.loadClusters()[0]!.sources[0]!.sourceUrl).toBe('https://alpha.example/jobs/a1');
    pool.close();
  });

  it('explicit full recluster is refused in keyed mode', async () => {
    const { pool, engine } = build(new Map([['alpha', [vacancy('alpha', 'a1')]]]));
    await engine.syncDue();
    expect(() => engine.recluster()).toThrow(/recluster/);
    pool.close();
  });
});
