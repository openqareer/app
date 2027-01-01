import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { createExpiredPurge } from './expiredPurge';
import { PEOPLE_REFERENCES } from './expiredPurgeReferences';
import { readyForPurge } from './expiredPurgeTestHarness';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

/**
 * B891 22.12: открытые вакансии Pinpoint сняла проверка ссылок (HEAD отвечал 404), и лента
 * показывала их дальше, а они оставались снятыми. Официальная лента (площадка подбора или сайт
 * работодателя) возвращает такую запись с прежним id и адресом — но только когда открывается её
 * страница: мёртвую ссылку кандидату не показываем.
 */
const BOARD = 'ats-pinpoint-acme';
const ID = `${BOARD}:1`;
const DAY = 86_400_000;

const cleanup: Array<() => void> = [];
afterEach(() => cleanup.splice(0).forEach((run) => run()));

const source = (id: string): VacancySourceConfig => ({
  id,
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://acme.pinpointhq.com/postings.json',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

function vacancy(sourceId: string, key: string, ageDays: number): UnifiedVacancy {
  const url = `https://acme.pinpointhq.com/en/postings/${key}`;
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `${sourceId}:${key}`,
    title: `Operations Manager ${key}`,
    company: 'Acme',
    description: 'Runs the store and the team.',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceName: 'Acme',
      externalId: key,
      sourceUrl: url,
      observedAt: new Date().toISOString(),
    },
    // Свежая: старую из агрегатора приём не берёт вовсе.
    publishedAt: new Date(Date.now() - ageDays * DAY).toISOString(),
    status: 'active',
  };
}

function world(sourceId = BOARD, ageDays = 2) {
  const directory = mkdtempSync(join(tmpdir(), 'relist-'));
  const databasePath = join(directory, 'pool.db');
  const pool = new SqliteVacancyPoolStore({ databasePath, diskCritical: () => false });
  const database = new DatabaseSync(databasePath);
  cleanup.push(() => {
    database.close();
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  let listed: UnifiedVacancy[] = [];
  const page = { status: 200, asked: 0, onAsk: () => undefined as void };
  const stop = new AbortController();
  const reading = { partial: false, onRead: () => undefined as void };
  const engine = new MultiSourceVacancyEngine({
    sources: [source(sourceId)],
    pool,
    signal: stop.signal,
    fetcher: async () => {
      reading.onRead();
      return reading.partial ? { vacancies: listed, partial: true } : listed;
    },
    linkProbe: async () => {
      page.asked += 1;
      page.onAsk();
      return { status: page.status };
    },
    recluster: { mode: 'keyed', batchSize: 10 },
  });
  const read = async (...keys: string[]) => {
    listed = keys.map((key) => vacancy(sourceId, key, ageDays));
    await engine.syncSource(sourceId);
  };
  /** Так снимает проверка ссылок: дата снятия и выход из склейки. */
  const retire = (...keys: string[]) =>
    engine.retireVacancies(
      (keys.length ? keys : ['1']).map((key) => ({
        id: `${sourceId}:${key}`,
        url: vacancy(sourceId, key, ageDays).url,
      })),
    );
  const path = () =>
    (
      database
        .prepare(`SELECT path FROM catalog_entries WHERE cluster_id = ? AND status = 'active'`)
        .get(`cluster-${sourceId}:1`) as { path: string } | undefined
    )?.path;
  return { pool, database, engine, read, retire, path, page, stop, reading };
}

describe('B891: официальная лента показывает снятую вакансию', () => {
  it('запись возвращается с прежним id, карточка — по прежнему адресу', async () => {
    const { pool, read, retire, path } = world();
    await read('1', '2');
    const before = path();
    retire();
    expect(path()).toBeUndefined();

    await read('1', '2');

    expect(before).toBeDefined();
    expect(pool.expiredAtOf(ID)).toBeUndefined();
    expect(pool.getVacancy(ID)?.status).toBe('active');
    expect(path()).toBe(before);
  });

  it('страница не открывается — запись остаётся снятой, карточки нет', async () => {
    const { pool, read, retire, path, page } = world();
    await read('1', '2');
    retire();
    page.status = 404;

    await read('1', '2');

    expect(pool.expiredAtOf(ID)).toBeDefined();
    expect(path()).toBeUndefined();
  });

  it('не открывшуюся спрашивают снова через сутки, а не на каждом чтении', async () => {
    const { pool, database, read, retire, page } = world();
    await read('1');
    retire();
    page.status = 404;
    await read('1');
    await read('1');
    const askedSameDay = page.asked;

    database.exec(`UPDATE vacancy_pool_relist_closed SET checked_ms = checked_ms - ${DAY + 1}`);
    page.status = 200;
    await read('1');

    expect(askedSameDay).toBe(1);
    expect(page.asked).toBe(2);
    expect(pool.expiredAtOf(ID)).toBeUndefined();
  });

  it('вернувшуюся проверка снимает снова, когда страница отвечает 404', async () => {
    const { pool, engine, read, retire, page } = world();
    await read('1');
    retire();
    await read('1');
    page.status = 404;

    await engine.probeSourceLinks(BOARD);
    await read('1');

    expect(pool.expiredAtOf(ID)).toBeDefined();
  });

  it('«нет» и «не ответила» записываются раздельно; открывшаяся «нет» снимает', async () => {
    const { database, read, retire, page } = world();
    await read('1', '2');
    retire('1', '2');
    let asked = 0;
    page.onAsk = () => {
      asked += 1;
      page.status = asked === 1 ? 404 : 503;
    };
    const ids = (table: string) =>
      database
        .prepare(`SELECT id FROM ${table} ORDER BY id`)
        .all()
        .map((row) => row.id);

    await read('1', '2');

    expect(ids('vacancy_pool_relist_closed')).toEqual([`${BOARD}:1`, `${BOARD}:2`]);
    expect(ids('vacancy_pool_relist_gone')).toHaveLength(1);

    database.exec(`UPDATE vacancy_pool_relist_closed SET checked_ms = checked_ms - ${DAY + 1}`);
    page.onAsk = () => undefined;
    page.status = 200;
    await read('1', '2');

    expect(ids('vacancy_pool_relist_gone')).toEqual([]);
  });

  it('после остановки обслуживания страницы не спрашивает', async () => {
    const { pool, read, retire, page, stop, reading } = world();
    await read('1');
    retire();
    // Оборванное чтение всё равно принимается.
    reading.partial = true;
    reading.onRead = () => stop.abort();

    await read('1');

    expect(page.asked).toBe(0);
    expect(pool.expiredAtOf(ID)).toBeDefined();
  });

  it('остановка посреди проверки: следующие ссылки не берутся и не считаются закрытыми', async () => {
    const { database, read, retire, page, stop, reading } = world();
    const keys = ['1', '2', '3', '4'];
    await read(...keys);
    retire(...keys);
    reading.partial = true;
    page.onAsk = () => stop.abort();

    await read(...keys);

    expect(page.asked).toBe(1);
    expect(database.prepare('SELECT count(*) AS n FROM vacancy_pool_relist_closed').get()).toEqual({
      n: 0,
    });
  });

  it('вакансия из агрегатора остаётся снятой', async () => {
    const { pool, read, retire, path } = world('src-test-aggregator');
    await read('1', '2');
    retire();

    await read('1', '2');

    expect(pool.expiredAtOf('src-test-aggregator:1')).toBeDefined();
    expect(path()).toBeUndefined();
  });

  it('скрытая куратором не возвращается', async () => {
    const { pool, database, read, retire, path } = world();
    await read('1', '2');
    database.exec(
      `CREATE TABLE IF NOT EXISTS vacancy_hidden (
         vacancy_id TEXT PRIMARY KEY, company_key TEXT, source_id TEXT, hidden_at INTEGER)`,
    );
    database.prepare('INSERT INTO vacancy_hidden VALUES (?, ?, ?, 0)').run(ID, 'acme', BOARD);
    retire();

    await read('1', '2');

    expect(pool.expiredAtOf(ID)).toBeDefined();
    expect(path()).toBeUndefined();
  });

  /** Снята давно и вычищена чисткой (B878). */
  async function purged() {
    // Не Pinpoint: его снятия до 20.12 чистка не берёт и без этой правки.
    const board = 'ats-greenhouse-acme';
    const id = `${board}:1`;
    // Опубликована раньше снятия: прежнее правило «открыта заново» её не берёт.
    const setup = world(board, 40);
    const { database, read, retire, path } = setup;
    await read('1', '2');
    const before = path();
    retire();
    for (const [table, column] of PEOPLE_REFERENCES)
      database.exec(`CREATE TABLE IF NOT EXISTS ${table} (${column} TEXT)`);
    // Показ был до снятия, а само снятие старше порога чистки.
    database
      .prepare('UPDATE vacancy_pool SET expired_at = ? WHERE id = ?')
      .run(new Date(Date.now() - 10 * DAY).toISOString(), id);
    database
      .prepare('UPDATE vacancy_pool_index SET observed_ms = ? WHERE id = ?')
      .run(Date.now() - 20 * DAY, id);
    readyForPurge(database);
    createExpiredPurge(database, {
      mode: 'on',
      perDay: 10,
      total: 10,
      before: '2100-01-01',
    }).step();
    expect(database.prepare('SELECT count(*) AS n FROM vacancy_pool_gone').get()).toEqual({ n: 1 });
    return { ...setup, id, before };
  }

  it('вычищенная принимается заново, отметка об удалении снимается', async () => {
    const { pool, database, read, path, id, before } = await purged();

    await read('1', '2');

    expect(pool.getVacancy(id)?.status).toBe('active');
    expect(database.prepare('SELECT count(*) AS n FROM vacancy_pool_gone').get()).toEqual({ n: 0 });
    expect(path()).toBe(before);
  });

  it('вычищенная с мёртвой страницей не принимается', async () => {
    const { pool, read, path, page, id } = await purged();
    page.status = 404;

    await read('1', '2');

    expect(pool.getVacancy(id)).toBeUndefined();
    expect(path()).toBeUndefined();
  });
});
