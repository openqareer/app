import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setField } from '../../companyDirectory/curation/companyFields';
import { applyCurationLayer } from '../../companyDirectory/curation/curationSchema';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { clusterBatchByKeys } from '../keyedClusterer';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from '../vacancyDeduplicator';
import { FOREIGN_SOURCES } from './foreignSourceList';
import { revertForeignSourcesStep } from './foreignSourceRevert';
import { foreignSourcesMode, runForeignSourcesTick } from './foreignSourceSchedule';
import { countForeignSources, foreignSourcesStep } from './foreignSourceStep';

const NOW = Date.parse('2026-12-25T07:00:00.000Z');
const ADMIN = { id: 'admin', name: 'Администратор' };
const WRONG = 'src-company-site-wave-logistic';
const OTHER_WRONG = 'src-company-site-wave-auto';
const OWNER = 'ats-greenhouse-wavemm1';
const FEED = 'src-hh-search';
const NAMES: Readonly<Record<string, string>> = {
  [WRONG]: 'Wave Logistic',
  [OTHER_WRONG]: 'Wave auto',
  [OWNER]: 'Wave',
};

function vacancy(sourceId: string, ad: string, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  // Как на проде: источники сайта и доски отдают один и тот же адрес объявления.
  const url = `https://www.wave.com/en/careers/job/${ad}`;
  return {
    id: `${sourceId}:${ad}`,
    fingerprint: `fp-${sourceId}-${ad}`,
    title: `Fraud Analyst ${ad}`,
    company: NAMES[sourceId] ?? 'Wave',
    description: `Fraud Analyst ${ad}: investigate payments`,
    requiredSkills: ['SQL'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      externalId: ad,
      observedAt: '2026-12-24T00:00:00.000Z',
    },
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
    ...over,
  };
}

let store: SqliteVacancyPoolStore | undefined;
afterEach(() => store?.close());

function seed(
  groups: readonly (readonly UnifiedVacancy[])[],
  loose: readonly UnifiedVacancy[] = [],
): DatabaseSync {
  store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  const db = (store as unknown as { database: DatabaseSync }).database;
  const all = [...groups.flat(), ...loose];
  for (const sourceId of new Set(all.map((item) => item.provenance.sourceId))) {
    store.replaceSourceSlice(
      sourceId,
      all.filter((item) => item.provenance.sourceId === sourceId),
    );
    store.saveSourceState({
      sourceId,
      lastSyncAt: '2026-12-23T23:59:00.000Z',
      lastStatus: 'healthy',
      itemsFoundTotal: 1,
      itemsActiveTotal: 1,
    });
  }
  store.saveClusters(
    groups.map(([first, ...rest]) => {
      const cluster = createClusterFromVacancy(first!);
      for (const item of rest) mergeVacancyIntoCluster(cluster, item);
      // Как на проде: имя карточке дал чужой источник, прочитавший объявление первым.
      return { ...cluster, canonicalCompany: first!.company };
    }),
  );
  db.exec(`CREATE TABLE IF NOT EXISTS company_directory (company_key TEXT PRIMARY KEY,
    company_name TEXT, website_url TEXT, careers_url TEXT, linkedin_url TEXT, linkedin_org_id TEXT,
    status TEXT, geo TEXT, industry TEXT, domain_group TEXT, notes TEXT, updated_at TEXT)`);
  applyCurationLayer(db);
  db.prepare(
    `INSERT INTO company_directory (company_key, company_name, website_url, careers_url, status, updated_at)
     VALUES ('wave-logistic', 'Wave Logistic', 'https://wave.com/', 'https://www.wave.com/en/careers/', 'active', '2026-12-01')`,
  ).run();
  return db;
}

const cardId = (sourceId: string, ad: string) => `cluster-${sourceId}:${ad}`;
const page = (db: DatabaseSync, id: string) =>
  db
    .prepare('SELECT entry_key, path, company, status FROM catalog_entries WHERE cluster_id = ?')
    .get(id) as { entry_key: string; path: string; company: string; status: string } | undefined;
const sourcesOf = (id: string) => store!.getCluster(id)?.sources.map((source) => source.sourceId);
const openIds = (db: DatabaseSync) =>
  (
    db.prepare('SELECT id FROM vacancy_pool_index WHERE expired = 0 ORDER BY id').all() as {
      id: string;
    }[]
  ).map((row) => row.id);
const site = (db: DatabaseSync) => ({
  ...(db
    .prepare('SELECT website_url, careers_url FROM company_directory WHERE company_key = ?')
    .get('wave-logistic') as object),
});
const step = (db: DatabaseSync, options = {}) =>
  foreignSourcesStep(db, FOREIGN_SOURCES, { now: NOW, budgetMs: 60_000, ...options });
const revertAll = (db: DatabaseSync) =>
  revertForeignSourcesStep(db, { now: NOW + 1, maxCards: 100, budgetMs: 60_000 });

const STATE = [
  'SELECT id, title, company, cluster_json, items_count, representative FROM vacancy_clusters ORDER BY id',
  'SELECT * FROM vacancy_cluster_keys ORDER BY cluster_id, kind, key',
  'SELECT cluster_id, entry_key, path, title, company, status FROM catalog_entries ORDER BY cluster_id',
  'SELECT id, expired, is_active FROM vacancy_pool_index ORDER BY id',
  'SELECT id, expired_at FROM vacancy_pool ORDER BY id',
  'SELECT * FROM vacancy_source_switch ORDER BY source_id',
  'SELECT * FROM company_field_override ORDER BY company_key, field',
  'SELECT company_key, website_url, careers_url FROM company_directory ORDER BY company_key',
  'SELECT * FROM vacancy_hidden ORDER BY vacancy_id',
];
const snapshot = (db: DatabaseSync) => STATE.map((sql) => db.prepare(sql).all());

const AD = '6272416004';
const NEXT = '6240390004';

describe('источники, читавшие сайт чужой компании (B907)', () => {
  it('карточка остаётся на своём месте и получает имя хозяина', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OTHER_WRONG, AD), vacancy(OWNER, AD)]]);
    const id = cardId(WRONG, AD);
    const before = page(db, id)!;
    expect(before.company).toBe('Wave Logistic');

    expect(step(db)).toMatchObject({ renamed: 1, waiting: 0, left: 0 });

    expect(store!.getCluster(id)?.canonicalCompany).toBe('Wave');
    expect(sourcesOf(id)).toEqual([OWNER]);
    expect(page(db, id)).toMatchObject({
      entry_key: before.entry_key,
      company: 'Wave',
      status: 'active',
    });
    expect(openIds(db)).toEqual([`${OWNER}:${AD}`]);
    expect(step(db)).toMatchObject({ closed: 0, renamed: 0, kept: 0 });
  });

  it('следующее чтение верной доски карточку не меняет и второй не заводит', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD)]]);
    step(db);
    expect(clusterBatchByKeys(store!, [vacancy(OWNER, AD)]).created).toBe(0);
    expect(store!.getCluster(cardId(WRONG, AD))?.canonicalCompany).toBe('Wave');
  });

  it('без открытой записи хозяина карточка и её записи не трогаются', () => {
    const db = seed([[vacancy(WRONG, AD)], [vacancy(WRONG, NEXT), vacancy(OWNER, NEXT)]]);
    db.prepare('UPDATE vacancy_pool_index SET expired = 1 WHERE id = ?').run(`${OWNER}:${NEXT}`);

    expect(step(db)).toMatchObject({ renamed: 0, waiting: 2 });

    expect(openIds(db)).toEqual([`${WRONG}:${NEXT}`, `${WRONG}:${AD}`]);
    expect(page(db, cardId(WRONG, AD))).toMatchObject({
      company: 'Wave Logistic',
      status: 'active',
    });
  });

  it('закрытое объявление имени не меняет: в последнем чтении хозяина его нет', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD)]]);
    db.prepare('UPDATE vacancy_source_state SET last_sync_at = ? WHERE source_id = ?').run(
      '2026-12-24T12:00:00.000Z',
      OWNER,
    );
    expect(step(db)).toMatchObject({ renamed: 0, waiting: 1 });
    expect(openIds(db)).toHaveLength(2);
  });

  it('неудачное чтение хозяина и хозяин без чтений имени не дают', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD)]]);
    db.exec("UPDATE vacancy_source_state SET last_status = 'error'");
    expect(countForeignSources(db, FOREIGN_SOURCES)).toMatchObject({ renamed: 0, waiting: 1 });
    db.exec('DELETE FROM vacancy_source_state');
    expect(countForeignSources(db, FOREIGN_SOURCES)).toMatchObject({ renamed: 0, waiting: 1 });
  });

  it('другое объявление хозяина в карточке имени не даёт', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, NEXT)]]);
    expect(step(db)).toMatchObject({ renamed: 0, waiting: 1 });
  });

  it('карточка, склеенная с вакансией тёзки, имени хозяина не получает', () => {
    const namesake = vacancy(FEED, '1234567890', { company: 'Wave Corporation' });
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD), namesake]]);
    expect(step(db)).toMatchObject({ renamed: 0, mixed: 1 });
    expect(openIds(db)).toHaveLength(3);
  });

  it('карточка другого работодателя отдаёт чужую запись и сохраняет имя', () => {
    const db = seed([[vacancy(FEED, NEXT, { company: 'H-Wave' }), vacancy(WRONG, AD)]]);
    expect(step(db)).toMatchObject({ kept: 1, renamed: 0 });
    expect(store!.getCluster(cardId(FEED, NEXT))?.canonicalCompany).toBe('H-Wave');
    expect(sourcesOf(cardId(FEED, NEXT))).toEqual([FEED]);
  });

  it('карточка со своей вакансией той же компании ждёт разбора', () => {
    const own = vacancy(FEED, NEXT, { company: 'Wave Logistic' });
    const db = seed([[own, vacancy(WRONG, AD), vacancy(OWNER, AD)]]);
    expect(step(db)).toMatchObject({ mixed: 1, renamed: 0, kept: 0 });
    expect(openIds(db)).toHaveLength(3);
  });

  it('запись без карточки снимается, только если объявление открыто у хозяина', () => {
    const db = seed([[vacancy(OWNER, AD)]], [vacancy(WRONG, AD), vacancy(WRONG, NEXT)]);
    expect(step(db)).toMatchObject({ looseHidden: 1 });
    expect(openIds(db)).toEqual([`${OWNER}:${AD}`, `${WRONG}:${NEXT}`]);
  });

  it('источник выключается, сайт закрепляется пустым и чужим уже не заполняется', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD)]]);
    step(db);
    expect(
      db.prepare('SELECT polled FROM vacancy_source_switch WHERE source_id = ?').get(WRONG),
    ).toEqual({ polled: 0 });
    db.exec(
      "UPDATE company_directory SET website_url = 'https://wave.com/', careers_url = 'https://wave.com/jobs'",
    );
    expect(site(db)).toEqual({ website_url: null, careers_url: null });
    expect(
      db.prepare('SELECT count(*) AS n FROM vacancy_source_switch WHERE source_id = ?').get(OWNER),
    ).toEqual({ n: 0 });
  });

  it('back возвращает всё, как было', () => {
    const db = seed(
      [
        [vacancy(WRONG, AD), vacancy(OTHER_WRONG, AD), vacancy(OWNER, AD)],
        [vacancy(FEED, '1234567890', { company: 'H-Wave' }), vacancy(WRONG, NEXT)],
        [vacancy(OWNER, '7777777777')],
      ],
      [vacancy(WRONG, '7777777777')],
    );
    const before = snapshot(db);
    expect(step(db)).toMatchObject({ renamed: 1, kept: 1, looseHidden: 1 });
    expect(snapshot(db)).not.toEqual(before);
    expect(revertAll(db).left).toBe(0);
    expect(snapshot(db)).toEqual(before);
  });

  it('back сохраняет источник, пришедший в карточку после записи', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD)]]);
    const id = cardId(WRONG, AD);
    step(db);
    const cluster = store!.getCluster(id)!;
    mergeVacancyIntoCluster(cluster, vacancy(FEED, '9999999999'));
    store!.saveClusters([cluster]);
    revertAll(db);
    expect(sourcesOf(id)?.sort()).toEqual([OWNER, WRONG, FEED].sort());
    expect(store!.getCluster(id)?.canonicalCompany).toBe('Wave Logistic');
  });

  it('back не затирает решения, принятые в админке после записи', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD)]]);
    step(db);
    setField(db, 'wave-logistic', 'website_url', 'https://wave-logistic.ru/', ADMIN, NOW + 1);
    db.prepare('UPDATE vacancy_source_switch SET polled = 1, actor = ? WHERE source_id = ?').run(
      ADMIN.name,
      WRONG,
    );
    db.exec("UPDATE company_directory SET status = 'hidden'");
    revertAll(db);
    expect(site(db)).toMatchObject({
      website_url: 'https://wave-logistic.ru/',
      careers_url: 'https://www.wave.com/en/careers/',
    });
    expect(db.prepare('SELECT source_id, polled FROM vacancy_source_switch').all()).toEqual([
      { source_id: WRONG, polled: 1 },
    ]);
    expect(openIds(db)).toEqual([`${OWNER}:${AD}`]);
  });

  it('ждущая карточка не занимает место в такте', () => {
    const db = seed([[vacancy(WRONG, AD)], [vacancy(WRONG, NEXT), vacancy(OWNER, NEXT)]]);
    expect(step(db, { maxCards: 1 })).toMatchObject({ renamed: 1, waiting: 1, left: 0 });
  });

  it('back после части записи и новый on приводят к тому же', () => {
    const groups = [
      [vacancy(WRONG, AD), vacancy(OWNER, AD)],
      [vacancy(WRONG, NEXT), vacancy(OWNER, NEXT)],
    ];
    const db = seed(groups);
    const before = snapshot(db);
    step(db, { maxCards: 1 });
    revertAll(db);
    expect(snapshot(db)).toEqual(before);
    expect(step(db)).toMatchObject({ closed: 11, renamed: 2, left: 0 });
  });

  it('back не открывает карточку заново, если её за это время не стало', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD)]]);
    step(db);
    store!.deleteCluster(cardId(WRONG, AD));
    revertAll(db);
    expect(store!.getCluster(cardId(WRONG, AD))).toBeUndefined();
    expect(openIds(db)).toContain(`${WRONG}:${AD}`);
  });

  it('работает порциями и отдаёт остаток следующему такту', () => {
    const db = seed([
      [vacancy(WRONG, AD), vacancy(OWNER, AD)],
      [vacancy(WRONG, NEXT), vacancy(OWNER, NEXT)],
    ]);
    expect(step(db, { maxCards: 1 })).toMatchObject({ closed: 11, renamed: 1, left: 1 });
    expect(step(db, { maxCards: 1 })).toMatchObject({ closed: 0, renamed: 1, left: 0 });
  });

  it('count ничего не пишет, неизвестный режим выключен', () => {
    const db = seed([[vacancy(WRONG, AD), vacancy(OWNER, AD)], [vacancy(WRONG, NEXT)]]);
    const before = snapshot(db);
    const log = { info: vi.fn(), error: vi.fn() };
    const dropClusterSnapshot = vi.fn();
    const more = runForeignSourcesTick({
      database: db,
      mode: 'count',
      list: FOREIGN_SOURCES,
      log,
      dropClusterSnapshot,
    });
    expect(more).toBe(false);
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ rows: 2, cards: 2, renamed: 1, waiting: 1 }),
      'foreign-sources-count',
    );
    expect(snapshot(db)).toEqual(before);
    expect(dropClusterSnapshot).not.toHaveBeenCalled();
    expect(countForeignSources(db, [])).toMatchObject({ rows: 0, cards: 0 });
    expect(foreignSourcesMode(undefined)).toBe('off');
    expect(foreignSourcesMode('yes')).toBe('off');
  });
});
