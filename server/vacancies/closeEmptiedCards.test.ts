import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import {
  archivePageDecision,
  closeCatalogArchiveReaders,
  readCatalogArchiveCard,
  snapshotDue,
} from '../seo/catalogArchive';
import {
  createEmptiedCardCloser,
  createEmptiedCardTally,
  emptiedCardState,
  scheduleEmptiedCardCloser,
} from './closeEmptiedCards';

const AT = '2026-12-31T10:00:00.000Z';
const FIRST = 'ats-greenhouse-acme';
const SECOND = 'ats-lever-acme';

const source = (id: string): VacancySourceConfig =>
  ({
    id,
    name: id,
    type: 'json_api',
    enabled: true,
    targetUrl: `https://boards.example.com/${id}`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  }) as VacancySourceConfig;

/** Одинаковые название, компания и адрес сводят записи двух досок в одну карточку. */
function vacancy(sourceId: string, key: string, url: string): UnifiedVacancy {
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `acme:${key}`,
    title: `Backend Engineer ${key}`,
    company: 'Acme Robotics',
    description: 'Go, Kubernetes, distributed systems',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      externalId: key,
      sourceUrl: url,
      observedAt: AT,
    },
    publishedAt: AT,
    status: 'active',
  };
}

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
});

async function world(boards: readonly string[]) {
  const pool = new SqliteVacancyPoolStore({
    databasePath: join(mkdtempSync(join(tmpdir(), 'oq-emptied-')), 'main.db'),
  });
  closers.push(() => pool.close());
  const engine = new MultiSourceVacancyEngine({
    sources: boards.map(source),
    pool,
    fetcher: async (item: VacancySourceConfig) => [
      vacancy(item.id, '7', 'https://acme.example.com/jobs/7'),
    ],
    recluster: { mode: 'keyed', batchSize: 10 },
  });
  for (const board of boards) await engine.syncSource(board);
  const database = pool.transactionDatabase();
  const rows = (table: string) =>
    (database.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
  const closeAll = () => {
    const closer = createEmptiedCardCloser(database, pool);
    const outcomes: string[] = [];
    for (let outcome = closer.step(); outcome !== 'idle'; outcome = closer.step())
      outcomes.push(outcome);
    return outcomes;
  };
  return { pool, rows, database, closeAll, engine };
}

describe('B911: снятая по самой вакансии уходит из каталога', () => {
  it('сайт только ставит в очередь и карточки не трогает', async () => {
    const site = await world([FIRST]);

    expect(site.pool.retireConfirmed([`${FIRST}:7`], AT)).toBe(1);

    expect(site.rows('catalog_entries')).toBe(1);
    expect(site.rows('vacancy_clusters')).toBe(1);
    expect(site.rows('vacancy_confirmed_gone')).toBe(1);
  });

  it('обслуживание убирает опустевшую карточку и кладёт копию в архив без отметок', async () => {
    const site = await world([FIRST]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);

    expect(site.closeAll()).toEqual(['closed']);

    expect(site.rows('catalog_entries')).toBe(0);
    expect(site.rows('vacancy_clusters')).toBe(0);
    expect(site.rows('vacancy_confirmed_gone')).toBe(0);
    const marks = site.database
      .prepare('SELECT last_listed_at, last_impression_at FROM catalog_archive_cards')
      .all();
    expect(marks).toEqual([{ last_listed_at: null, last_impression_at: null }]);
  });

  it('никогда не показанная карточка отвечает 410, показанная 200', async () => {
    const site = await world([FIRST]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);
    site.closeAll();
    const { key } = site.database
      .prepare('SELECT entry_key AS key FROM catalog_archive_cards')
      .get() as { key: string };
    const decide = () =>
      archivePageDecision(readCatalogArchiveCard(site.database.location()!, key), new Date(AT));

    expect(decide()).toBe('gone');
    site.database.prepare('UPDATE catalog_archive_cards SET last_impression_at = ?').run(AT);
    expect(decide()).toBe('archive');
    closeCatalogArchiveReaders();
  });

  it('снятие не считается дневным снимком карты сайта', async () => {
    const site = await world([FIRST]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);
    site.closeAll();

    expect(snapshotDue(site.database, new Date(AT))).toBe(true);
  });

  it('с живой копией карточка остаётся', async () => {
    const site = await world([FIRST, SECOND]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);

    expect(site.closeAll()).toEqual(['kept']);
    expect(site.rows('catalog_entries')).toBe(1);
  });

  it('живая запись появилась между проверкой и удалением: карточка остаётся', async () => {
    const site = await world([FIRST]);
    const id = `${FIRST}:7`;
    const seen = site.database
      .prepare('SELECT id, cluster_json AS json FROM vacancy_clusters')
      .get() as { id: string; json: string };
    site.pool.retireConfirmed([id], AT);
    expect(emptiedCardState(site.database, seen.id, seen.json)).toBe('closed');

    site.database.prepare('UPDATE vacancy_pool_index SET expired = 0 WHERE id = ?').run(id);

    expect(site.pool.closeEmptiedCard(seen.id, seen.json)).toBe('kept');
    expect(site.rows('catalog_entries')).toBe(1);
  });

  it('одна битая карточка не держит очередь и не теряется', async () => {
    const site = await world([FIRST]);
    const broken = `${FIRST}:broken`;
    site.database
      .prepare('INSERT INTO vacancy_confirmed_gone (vacancy_id, at) VALUES (?, ?)')
      .run(broken, AT);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);
    const failures: string[] = [];
    let clock = 1_000_000;
    const closer = createEmptiedCardCloser(
      site.database,
      {
        closeEmptiedCard: (id, json) => site.pool.closeEmptiedCard(id, json),
      },
      { now: () => clock, onFailure: ({ vacancyId }) => failures.push(vacancyId) },
    );
    site.database
      .prepare(
        `INSERT INTO vacancy_cluster_keys (cluster_id, kind, key)
         VALUES ('cluster-broken', 'member', ?)`,
      )
      .run(broken);
    const columns = (
      site.database.prepare('PRAGMA table_info(vacancy_clusters)').all() as { name: string }[]
    ).map(({ name }) => name);
    site.database.exec(
      `INSERT INTO vacancy_clusters (${columns.join(',')}) SELECT ${columns
        .map((name) =>
          name === 'id' ? "'cluster-broken'" : name === 'cluster_json' ? "'{'" : name,
        )
        .join(',')} FROM vacancy_clusters LIMIT 1`,
    );

    expect(closer.step()).toBe('deferred');
    expect(closer.step()).toBe('closed');
    expect(closer.step()).toBe('idle');
    clock += 61_000;
    expect(closer.step()).toBe('deferred');
    clock += 61_000;
    expect(closer.step()).toBe('dropped');
    clock += 61_000;
    expect(closer.step()).toBe('idle');
    expect(failures).toEqual([broken, broken, broken]);
    expect(site.rows('vacancy_confirmed_gone')).toBe(1);
  });

  it('склейка изменилась под замком: запись остаётся и разбирается ещё раз', async () => {
    const site = await world([FIRST]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);
    let clock = 1_000_000;
    let calls = 0;
    const closer = createEmptiedCardCloser(
      site.database,
      {
        closeEmptiedCard: (id, json) =>
          site.pool.closeEmptiedCard(id, calls++ === 0 ? `${json} ` : json),
      },
      { now: () => clock },
    );

    expect(closer.step()).toBe('deferred');
    expect(site.rows('catalog_entries')).toBe(1);
    clock += 61_000;
    expect(closer.step()).toBe('closed');
    expect(site.rows('vacancy_confirmed_gone')).toBe(0);
  });

  it('карточка, закрытая другой, не копируется в архив', async () => {
    const site = await world([FIRST]);
    const seen = site.database
      .prepare('SELECT id, cluster_json AS json FROM vacancy_clusters')
      .get() as { id: string; json: string };
    site.pool.retireConfirmed([`${FIRST}:7`], AT);
    const columns = site.database.prepare('PRAGMA table_info(closed_cards)').all() as {
      name: string;
      type: string;
    }[];
    site.database
      .prepare(
        `INSERT INTO closed_cards (${columns.map(({ name }) => name).join(',')})
         VALUES (${columns.map(() => '?').join(',')})`,
      )
      .run(
        ...columns.map(({ name, type }) =>
          name === 'cluster_id' ? seen.id : type === 'INTEGER' ? 0 : 'x',
        ),
      );

    expect(site.pool.closeEmptiedCard(seen.id, seen.json)).toBe('kept');
    expect(site.rows('catalog_archive_cards')).toBe(0);
  });

  it('ключ off: ничего не удаляется, очередь ждёт', async () => {
    const site = await world([FIRST]);
    site.pool.retireConfirmed([`${FIRST}:7`], AT);
    vi.useFakeTimers();

    const stop = scheduleEmptiedCardCloser(
      site.database,
      site.pool,
      { info: () => undefined, error: () => undefined },
      { OPENQAREER_EMPTIED_CARDS: 'off' },
    );
    await vi.advanceTimersByTimeAsync(60_000);
    stop();
    vi.useRealTimers();

    expect(site.rows('catalog_entries')).toBe(1);
    expect(site.rows('vacancy_confirmed_gone')).toBe(1);
  });

  it('счёт за сутки пишется не чаще раза в час и начинается заново', () => {
    const lines: Record<string, number>[] = [];
    let clock = 10 * 86_400_000;
    const tally = createEmptiedCardTally(
      (counts) => lines.push(counts),
      () => clock,
    );
    tally('closed');
    tally('kept');
    expect(lines).toEqual([]);
    clock += 3_600_000;
    tally('closed');
    expect(lines.at(-1)).toMatchObject({ closed: 2, kept: 1 });
    clock += 86_400_000;
    tally('deferred');
    clock += 3_600_000;
    tally('idle');
    expect(lines.at(-1)).toMatchObject({ closed: 0, deferred: 1 });
  });
});
