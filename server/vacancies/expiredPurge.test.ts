import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { createExpiredPurge } from './expiredPurge';
import { PEOPLE_REFERENCES } from './expiredPurgeReferences';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

const SOURCE = 'ats-test';
const NOW = Date.parse('2026-12-16T00:00:00Z');
const OLD = '2026-12-01T00:00:00.000Z';
const RECENT = '2026-12-10T00:00:00.000Z';
const dirs: string[] = [];

afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function vacancy(n: number): UnifiedVacancy {
  return {
    id: `${SOURCE}:${n}`,
    title: `Engineer ${n}`,
    company: 'Acme',
    publishedAt: '2026-09-20T00:00:00.000Z',
    description: 'long text '.repeat(50),
    url: `https://example.com/${n}`,
    provenance: { sourceId: SOURCE, externalId: String(n), observedAt: '2026-09-20T00:00:00.000Z' },
  } as unknown as UnifiedVacancy;
}

const keeper = (sourceId: string): UnifiedVacancy => ({
  ...vacancy(99),
  id: `${sourceId}:open`,
});

/** Удачный опрос и одна открытая вакансия: без них снятиям источника не верят. */
function alive(store: SqliteVacancyPoolStore, sourceId: string): void {
  store.saveSourceState({
    sourceId,
    lastStatus: 'healthy',
    lastSyncAt: new Date(NOW).toISOString(),
    itemsFoundTotal: 1,
    itemsActiveTotal: 1,
  });
}

function setup(count = 3) {
  const dir = mkdtempSync(join(tmpdir(), 'oq-purge-'));
  dirs.push(dir);
  const databasePath = join(dir, 'pool.db');
  const store = new SqliteVacancyPoolStore({ databasePath });
  store.replaceSourceSlice(SOURCE, [
    ...Array.from({ length: count }, (_, i) => vacancy(i + 1)),
    keeper(SOURCE),
  ]);
  // Источник жив: открытая вакансия и удачное чтение после снятий.
  const database = new DatabaseSync(databasePath);
  alive(store, SOURCE);
  for (const [table, column] of PEOPLE_REFERENCES)
    database.exec(`CREATE TABLE IF NOT EXISTS ${table} (${column} TEXT)`);
  const rows = () =>
    (
      database
        .prepare("SELECT id FROM vacancy_pool WHERE id NOT LIKE '%:open' ORDER BY id")
        .all() as { id: string }[]
    ).map((row) => row.id);
  const purge = (mode: 'on' | 'dry' = 'on', windowRows?: number) =>
    createExpiredPurge(database, { mode, now: () => NOW, windowRows });
  return { store, database, rows, purge };
}

describe('B878 purge of long-expired vacancies', () => {
  it('removes only rows expired more than 7 days ago', async () => {
    const { store, database, rows, purge } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    store.markExpired([`${SOURCE}:2`], RECENT);
    const step = await purge().step();
    expect(step).toMatchObject({ removed: 1, referenced: 0, passFinished: true });
    expect(rows()).toEqual([`${SOURCE}:2`, `${SOURCE}:3`]);
    for (const table of ['vacancy_pool_index', 'vacancy_cluster_input']) {
      expect(database.prepare(`SELECT 1 FROM ${table} WHERE id = ?`).get(`${SOURCE}:1`)).toBe(
        undefined,
      );
    }
  });

  it('takes the text-check marks of a removed vacancy along with it', async () => {
    const { store, database, purge } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    const step = purge();
    const mark = database.prepare(
      'INSERT INTO vacancy_text_check_mark (scope, id, sig) VALUES (?, ?, ?)',
    );
    mark.run('hh', `${SOURCE}:1`, 's');
    mark.run('address', `cluster-${SOURCE}:1`, 's');
    await step.step();
    expect(database.prepare('SELECT count(*) AS n FROM vacancy_text_check_mark').get()).toEqual({
      n: 0,
    });
  });

  const shownAgain = (store: SqliteVacancyPoolStore, observedAt: string, ...numbers: number[]) =>
    store.mergeSourceSlice(
      SOURCE,
      (numbers.length ? numbers : [1]).map((n) => ({
        ...vacancy(n),
        provenance: { ...vacancy(n).provenance, observedAt },
      })),
    );

  it('B891: keeps a vacancy the platform listed after it was expired', async () => {
    const { store, rows, purge } = setup();
    store.markExpired([`${SOURCE}:1`, `${SOURCE}:2`], OLD);
    // Свежий показ после снятия его оспаривает.
    shownAgain(store, '2026-12-15T00:00:00.000Z');

    const step = await purge().step();

    expect(step).toMatchObject({ expired: 2, listed: 1, referenced: 0, removed: 1 });
    expect(rows()).toEqual([`${SOURCE}:1`, `${SOURCE}:3`]);
  });

  it('B891: keeps a vacancy listed while the pass was choosing rows', async () => {
    const { store, database, rows } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    const step = createExpiredPurge(database, {
      mode: 'on',
      now: () => NOW,
      beforeRemove: () => shownAgain(store, '2026-12-15T00:00:00.000Z'),
    });

    await step.step();

    expect(rows()).toContain(`${SOURCE}:1`);
    expect(database.prepare('SELECT 1 FROM vacancy_pool_gone').get()).toBeUndefined();
  });

  it('B891: показ старше трёх дней запись уже не держит', async () => {
    const { store, rows, purge } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    shownAgain(store, '2026-12-12T00:00:00.000Z');

    const step = await purge().step();

    expect(step).toMatchObject({ expired: 1, listed: 0, removed: 1 });
    expect(rows()).toEqual([`${SOURCE}:2`, `${SOURCE}:3`]);
  });

  it('B891: недавний показ не держит, когда страница ответила «нет»', async () => {
    const { store, rows, purge } = setup();
    store.markExpired([`${SOURCE}:1`, `${SOURCE}:2`], OLD);
    shownAgain(store, '2026-12-15T00:00:00.000Z', 1, 2);
    // Первая ответила «нет», вторая не ответила вовсе.
    store.settleRelisting({
      open: [],
      closed: [`${SOURCE}:1`, `${SOURCE}:2`],
      gone: [`${SOURCE}:1`],
    });

    const step = await purge().step();

    expect(step).toMatchObject({ expired: 2, listed: 1, removed: 1 });
    expect(rows()).toEqual([`${SOURCE}:2`, `${SOURCE}:3`]);
  });

  it('B891: скрытие компании запись не держит, строка скрытия остаётся', async () => {
    const { store, database, rows, purge } = setup();
    database
      .prepare(
        'INSERT INTO vacancy_hidden (vacancy_id, company_key, source_id, hidden_at) VALUES (?, ?, ?, ?)',
      )
      .run(`${SOURCE}:1`, 'acme', SOURCE, NOW);
    store.markExpired([`${SOURCE}:1`], OLD);

    const step = await purge().step();

    expect(step).toMatchObject({ removed: 1, referenced: 0 });
    expect(rows()).not.toContain(`${SOURCE}:1`);
    expect(database.prepare('SELECT count(*) AS n FROM vacancy_hidden').get()).toEqual({ n: 1 });
    // Площадка перечисляет её дальше: по карточке приём отказывает, скрытая не возвращается.
    expect([...store.refusedIntake([vacancy(1)]).closed]).toEqual([`${SOURCE}:1`]);
  });

  it('B891: скрытая не возвращается и с новой датой площадки, карточка не стареет', async () => {
    const { store, database, purge } = setup();
    database
      .prepare(
        'INSERT INTO vacancy_hidden (vacancy_id, company_key, source_id, hidden_at) VALUES (?, ?, ?, ?)',
      )
      .run(`${SOURCE}:1`, 'acme', SOURCE, NOW);
    store.markExpired([`${SOURCE}:1`, `${SOURCE}:2`], '2026-01-01T00:00:00.000Z');

    await purge().step();

    const reopened = [1, 2].map((n) => ({
      ...vacancy(n),
      publishedAt: '2026-12-15T00:00:00.000Z',
    }));
    // Вторая не скрыта: её работодатель открыл заново. Первая скрыта.
    expect([...store.refusedIntake(reopened).closed]).toEqual([`${SOURCE}:1`]);
    // Карточка старше срока и давно не в списках: без скрытия её бы забыли.
    expect(database.prepare('SELECT id FROM vacancy_pool_gone ORDER BY id').all()).toEqual([
      { id: `${SOURCE}:1` },
    ]);
  });

  it('counts without writing in dry mode', async () => {
    const { store, rows, purge } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    const step = await purge('dry').step();
    expect(step.removed).toBe(1);
    expect(step.textBytes).toBeGreaterThan(400);
    expect(step.examples).toEqual([`${SOURCE}:1 снята ${OLD}`]);
    expect(rows()).toHaveLength(3);
  });

  it('keeps answering for a purged vacancy while the source still lists it', async () => {
    const { store, purge } = setup();
    const id = `${SOURCE}:1`;
    store.markExpired([id], OLD);
    await purge().step();
    expect(store.expiredAtOf(id)).toBe(OLD);
    expect(store.getVacancy(id)).toBeUndefined();
    const card = store.getVacancyIncludingExpired(id);
    expect(card?.title).toBe('Engineer 1');
    expect(card?.description).toBeUndefined();
    expect([...store.refusedIntake([vacancy(1), vacancy(2)]).closed]).toEqual([id]);
  });

  it('walks the pool window by window and resumes where it stopped', async () => {
    const { store, rows, purge } = setup(5);
    store.markExpired(
      [1, 2, 3, 4, 5].map((n) => `${SOURCE}:${n}`),
      OLD,
    );
    expect(await purge('on', 2).step()).toMatchObject({ removed: 2, passFinished: false });
    expect(await purge('on', 2).step()).toMatchObject({ removed: 4, passFinished: false });
    // Шестая строка пула — открытая вакансия источника.
    expect(await purge('on', 2).step()).toMatchObject({ removed: 5, passFinished: false });
    expect(await purge('on', 2).step()).toMatchObject({ removed: 5, passFinished: true });
    expect(rows()).toEqual([]);
  });

  it.each(PEOPLE_REFERENCES)('keeps a vacancy referenced by %s.%s', async (table, column) => {
    const { store, database, rows, purge } = setup();
    database.exec(`DROP TABLE IF EXISTS ${table}; CREATE TABLE ${table} (${column} TEXT)`);
    database.prepare(`INSERT INTO ${table} (${column}) VALUES (?)`).run(`cluster-${SOURCE}:1`);
    store.markExpired([`${SOURCE}:1`, `${SOURCE}:2`], OLD);
    expect(await purge().step()).toMatchObject({ removed: 1, referenced: 1 });
    expect(rows()).toEqual([`${SOURCE}:1`, `${SOURCE}:3`]);
  });

  it('keeps every member of a referenced cluster and an hh response by number', async () => {
    const { store, database, rows, purge } = setup();
    database
      .prepare(
        `INSERT INTO vacancy_clusters (id, fingerprint, title, company, cluster_json, items_count, updated_at)
         VALUES ('cluster-x', 'f', 't', 'c', ?, 1, ?)`,
      )
      .run(JSON.stringify({ sources: [{ sourceId: SOURCE, externalId: '2' }] }), NOW);
    database.exec('DROP TABLE IF EXISTS applications; CREATE TABLE applications (cluster_id TEXT)');
    database.prepare('INSERT INTO applications VALUES (?)').run('cluster-x');
    store.markExpired([`${SOURCE}:1`, `${SOURCE}:2`], OLD);
    await purge().step();
    expect(rows()).toEqual([`${SOURCE}:2`, `${SOURCE}:3`]);
  });

  it('keeps only what the closed-vacancy page needs in the card', async () => {
    const { store, database, purge } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    await purge().step();
    const { record } = database.prepare('SELECT record FROM vacancy_pool_gone').get() as {
      record: string;
    };
    expect(Object.keys(JSON.parse(record)).sort()).toEqual(
      expect.arrayContaining(['company', 'id', 'provenance', 'publishedAt', 'title', 'url']),
    );
    expect(record).not.toContain('long text');
  });

  it('takes back a vacancy the employer reopened, with its first-seen date', async () => {
    const { store, database, purge } = setup();
    const id = `${SOURCE}:1`;
    database.prepare('UPDATE vacancy_pool_index SET first_seen_ms = 1000 WHERE id = ?').run(id);
    store.markExpired([id], OLD);
    await purge().step();
    const served = (publishedAt: string) => ({ ...vacancy(1), publishedAt });
    const synthetic = {
      ...served('2026-12-05T00:00:00.000Z'),
      provenance: { ...vacancy(1).provenance, observedAt: '2026-12-05T00:00:00.000Z' },
    };
    expect([...store.refusedIntake([synthetic]).closed]).toEqual([id]);
    expect([...store.refusedIntake([served('2026-09-20T00:00:00.000Z')]).closed]).toEqual([id]);

    const reopened = served('2026-12-05T00:00:00.000Z');
    expect(store.refusedIntake([reopened]).closed.size).toBe(0);
    store.mergeSourceSlice(SOURCE, [reopened]);
    expect(store.getVacancy(id)).toBeDefined();
    expect(store.expiredAtOf(id)).toBeUndefined();
    expect(database.prepare('SELECT 1 FROM vacancy_pool_gone').get()).toBeUndefined();
    const row = database
      .prepare('SELECT first_seen_ms AS ms FROM vacancy_pool_index WHERE id = ?')
      .get(id) as { ms: number };
    expect(row.ms).toBe(1000);
  });

  it('drops a card after 180 days unless a person still refers to it', async () => {
    const { store, database, purge } = setup();
    store.markExpired([`${SOURCE}:1`, `${SOURCE}:2`], OLD);
    await purge().step();
    database.prepare('INSERT INTO applications (cluster_id) VALUES (?)').run(`cluster-${SOURCE}:2`);
    await createExpiredPurge(database, { mode: 'on', now: () => NOW + 200 * 86_400_000 }).step();
    expect(database.prepare('SELECT id FROM vacancy_pool_gone').all()).toEqual([
      { id: `${SOURCE}:2` },
    ]);
  });

  it('rechecks people references under the write lock', async () => {
    const { store, database, rows } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    const beforeRemove = () =>
      database
        .prepare('INSERT INTO applications (cluster_id) VALUES (?)')
        .run(`cluster-${SOURCE}:1`);
    await createExpiredPurge(database, { mode: 'on', now: () => NOW, beforeRemove }).step();
    expect(rows()).toHaveLength(3);
  });

  it('refuses to delete when people data is not in SQLite', async () => {
    const { store, database, rows } = setup();
    store.markExpired([`${SOURCE}:1`], OLD);
    const purge = createExpiredPurge(database, { mode: 'on', peopleElsewhere: true });
    await expect(purge.step()).rejects.toThrow('not in SQLite');
    expect(rows()).toHaveLength(3);
  });

  it('refuses to delete without a reference table and names it in dry mode', async () => {
    const { store, database, rows, purge } = setup();
    database.exec('DROP TABLE applications');
    store.markExpired([`${SOURCE}:1`], OLD);
    await expect(purge().step()).rejects.toThrow('applications');
    expect(rows()).toHaveLength(3);
    expect((await purge('dry').step()).missingTables).toEqual(['applications']);
  });

  it('names only tables and columns that the server creates', () => {
    const root = join(__dirname, '..');
    const sources = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts') && !file.includes('.test.'))
      .map((file) => readFileSync(join(root, file), 'utf8'))
      .join('\n');
    for (const [table, column] of PEOPLE_REFERENCES) {
      const body = new RegExp(
        `CREATE TABLE (IF NOT EXISTS )?${table}(_v\\d+)? \\(([\\s\\S]*?)\\n\\s*\\)`,
        'u',
      ).exec(sources);
      expect(body?.[3], table).toMatch(new RegExp(`\\b${column}\\b`, 'u'));
    }
  });
});

describe('B878 purge holds vacancies buried by a lying HEAD', () => {
  it.each(['ats-pinpoint-acme:1', 'ats-paylocity-acme:1', 'ats-talentlyft-acme:1'])(
    'keeps %s until it is rechecked with GET',
    async (id) => {
      const { store, database, purge } = setup(0);
      const source = id.split(':')[0]!;
      store.replaceSourceSlice(source, [{ ...vacancy(1), id }, keeper(source)]);
      alive(store, source);
      store.markExpired([id], OLD);
      expect((await purge().step()).removed).toBe(0);
      expect(database.prepare('SELECT 1 FROM vacancy_pool WHERE id = ?').get(id)).toBeDefined();
    },
  );
});

describe('B878 purge holds sources whose expiry cannot be trusted', () => {
  it.each([
    'src-darktrace-ai:1',
    'src-accenture:1',
    'src-fh-icims-athletico:1',
    'ats-icims-24hrhcs:23209',
  ])('keeps %s even when expired after the HEAD fix', async (id) => {
    const { store, database, purge } = setup(0);
    const source = id.split(':')[0]!;
    store.replaceSourceSlice(source, [{ ...vacancy(1), id }, keeper(source)]);
    alive(store, source);
    store.markExpired([id], OLD);
    expect((await purge().step()).removed).toBe(0);
    expect(database.prepare('SELECT 1 FROM vacancy_pool WHERE id = ?').get(id)).toBeDefined();
  });
});

describe('B878 purge trusts an expiry only from a living, freshly read source', () => {
  const attempt = async (lastStatus: 'healthy' | 'error', lastSyncAt: string, open = true) => {
    const { store, purge, database } = setup(1);
    store.markExpired([`${SOURCE}:1`, ...(open ? [] : [`${SOURCE}:open`])], OLD);
    database
      .prepare('UPDATE vacancy_source_state SET last_status = ?, last_sync_at = ?')
      .run(lastStatus, lastSyncAt);
    return (await purge().step()).removed;
  };

  it('removes when the source is healthy, was read after the expiry and has open rows', async () => {
    expect(await attempt('healthy', RECENT)).toBe(1);
  });

  it('holds when the last read failed', async () => {
    expect(await attempt('error', RECENT)).toBe(0);
  });

  it('holds when the source was not read since the expiry', async () => {
    expect(await attempt('healthy', '2026-11-30T00:00:00.000Z')).toBe(0);
  });

  it('holds a source with no open vacancy left', async () => {
    expect(await attempt('healthy', RECENT, false)).toBe(0);
  });
});

describe('B878 purge holds Workday boards read only partly', () => {
  it.each([
    ['src-company-site-valmet', 0],
    ['ats-workday-valmet', 1],
  ])('%s: removed %i', async (source, removed) => {
    const { store, purge } = setup(0);
    const url = 'https://valmet.wd103.myworkdayjobs.com/job/Oslo/Engineer_R1';
    store.replaceSourceSlice(source, [{ ...vacancy(1), id: `${source}:1`, url }, keeper(source)]);
    alive(store, source);
    store.markExpired([`${source}:1`], OLD);
    expect((await purge().step()).removed).toBe(removed);
  });
});
