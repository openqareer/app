import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { WorkdayDetailResponse } from './detailFetch';
import { detailTextSourceFor } from './detailTextSources';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createTextNeedFamilyFill } from './textNeedFamilyFill';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

const OBSERVED = '2026-12-20T00:00:00.000Z';
const LONG = 'Полное описание вакансии со всеми разделами. '.repeat(8);
/** Разбор идёт в потоке загрузки: ответ несёт готовый текст. */
const PAGE = LONG.trim();
const site = (name: string) => `src-company-site-${name}`;

function vacancy(name: string, n: number, url: string, description = 'Инженер'): UnifiedVacancy {
  const sourceId = site(name);
  return {
    id: `${sourceId}:${n}`,
    fingerprint: `${sourceId}:${n}`,
    title: `Role ${n}`,
    company: 'Acme',
    description,
    requiredSkills: [],
    url,
    provenance: { sourceType: 'career_site', sourceId, sourceUrl: url, observedAt: OBSERVED },
    publishedAt: OBSERVED,
    status: 'active',
  };
}

function open() {
  const directory = mkdtempSync(join(tmpdir(), 'site-page-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const reopen = () => {
    const next = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
    cleanups.unshift(() => next.close());
    return next;
  };
  const database = (store as unknown as { database: DatabaseSync }).database;
  const ids = (sql: string) =>
    database
      .prepare(sql)
      .all()
      .map((row) => String(row.id));
  return {
    store,
    reopen,
    database,
    queued: () => ids('SELECT id FROM vacancy_text_need ORDER BY id'),
    expired: () => ids('SELECT id FROM vacancy_pool WHERE expired_at IS NOT NULL ORDER BY id'),
  };
}

function reader(
  store: SqliteVacancyPoolStore,
  names: readonly string[],
  answer: (url: string) => WorkdayDetailResponse | Promise<WorkdayDetailResponse>,
  options: { queue?: boolean; load?: () => UnifiedVacancy[] } = {},
) {
  const asked: string[] = [];
  const clock = { now: 1_000_000 };
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId, limit, excludeIds) =>
        options.load?.() ?? store.loadVacanciesWithoutFullText(sourceId, limit, excludeIds),
      mergeSourceSlice: (sourceId, vacancies) => store.mergeSourceSlice(sourceId, vacancies),
      markExpired: (ids, atIso) => store.markExpired(ids, atIso),
      textAbsent: (vacancies) => store.markTextAbsent(vacancies),
      ...(options.queue === false
        ? {}
        : { sourcesNeedingText: () => new Set(names.map(site)) as ReadonlySet<string> }),
    },
    sourceIds: () => names.map(site),
    fetchDetail: async (url) => {
      asked.push(url);
      return answer(url);
    },
    sleep: async () => undefined,
    now: () => clock.now,
    random: () => 0,
    familyPerTick: 50,
    maxInFlight: 50,
  });
  return { backfill, asked, clock };
}

describe('B886: страницы сайтов компаний', () => {
  it('адрес берётся с любого сайта, кроме главной страницы и чужих протоколов', () => {
    const urlOf = (url: string) => detailTextSourceFor(site('a'))!.detailUrl(site('a'), { url });
    expect(urlOf('https://jobs.acme.com/job/A-1/?a=1&amp;b=2#top')).toBe(
      'https://jobs.acme.com/job/A-1/?a=1&b=2',
    );
    expect(urlOf('https://jobs.acme.com/')).toBeUndefined();
    expect(urlOf('javascript:alert(1)')).toBeUndefined();
    expect(urlOf('не адрес')).toBeUndefined();
    expect(urlOf('https://acme.com/files/job.PDF')).toBeUndefined();
  });

  it('хосты площадок со своим чтецом не запрашиваются, вакансия выходит из очереди', async () => {
    const { store, queued } = open();
    store.mergeSourceSlice(site('a'), [
      vacancy('a', 1, 'https://acme.wd5.myworkdayjobs.com/job/Perth/Engineer_R1'),
    ]);
    const { backfill, asked } = reader(store, ['a'], () => ({ status: 200, payload: PAGE }));
    await backfill.step();
    expect(asked).toEqual([]);
    expect(queued()).toEqual([]);
  });

  it('в очередь идут только вакансии без описания: и при записи, и проходом по старым', () => {
    const { store, database, queued } = open();
    store.mergeSourceSlice(site('a'), [
      vacancy('a', 1, 'https://a.com/job/1'),
      vacancy('a', 2, 'https://a.com/job/2', LONG),
    ]);
    expect(queued()).toEqual([`${site('a')}:1`]);

    database.exec('DELETE FROM vacancy_text_need');
    createTextNeedFamilyFill(database, (operation) => operation(), ['src-company-site-'])(1_000);
    expect(queued()).toEqual([`${site('a')}:1`]);
  });

  it('текст записан целиком, вакансия выходит из очереди', async () => {
    const { store, queued } = open();
    store.mergeSourceSlice(site('a'), [vacancy('a', 1, 'https://a.com/job/1')]);
    const { backfill } = reader(store, ['a'], () => ({ status: 200, payload: PAGE }));
    expect(await backfill.step()).toMatchObject({ requested: 1, loaded: 1 });
    expect(queued()).toEqual([]);
    expect(store.getVacancy(`${site('a')}:1`)?.fullDescription).toBe(LONG.trim());
  });

  it('снятой вакансию делает только 410; 404, запрет и страница без текста лишь снимают вопрос', async () => {
    const { store, queued, expired } = open();
    const answers: Record<string, WorkdayDetailResponse> = {
      a: { status: 410 },
      b: { status: 404 },
      c: { status: 0, disallowed: true },
      d: { status: 200, payload: '' },
      e: { status: 503 },
    };
    const names = Object.keys(answers);
    for (const name of names)
      store.mergeSourceSlice(site(name), [vacancy(name, 1, `https://${name}.com/job/1`)]);
    const { backfill } = reader(store, names, (url) => answers[new URL(url).hostname[0]!]!);
    const report = await backfill.step();
    expect(expired()).toEqual([`${site('a')}:1`]);
    expect(queued()).toEqual([`${site('e')}:1`]);
    expect(report.failedBy?.['src-company-site']).toEqual({
      http_4xx: 1,
      robots: 1,
      no_text: 1,
      http_5xx: 1,
    });
  });

  it('пустая страница, запрет и 4xx не возвращаются в очередь ни опросом списка, ни перезапуском', async () => {
    const { store, reopen, database, queued } = open();
    const answers: Record<string, WorkdayDetailResponse> = {
      a: { status: 404 },
      b: { status: 0, disallowed: true },
      c: { status: 200, payload: '' },
    };
    const names = Object.keys(answers);
    const list = names.map((name) => vacancy(name, 1, `https://${name}.com/job/1`));
    names.forEach((name, index) => store.mergeSourceSlice(site(name), [list[index]!]));
    await reader(store, names, (url) => answers[new URL(url).hostname[0]!]!).backfill.step();
    expect(queued()).toEqual([]);

    const restarted = reopen();
    names.forEach((name, index) => restarted.mergeSourceSlice(site(name), [list[index]!]));
    createTextNeedFamilyFill(database, (operation) => operation(), ['src-company-site-'])(1_000);
    expect(queued()).toEqual([]);

    // Сайт поправил вакансию: страницу стоит открыть снова.
    restarted.mergeSourceSlice(site('a'), [{ ...list[0]!, title: 'Role 1, Perth' }]);
    expect(queued()).toEqual([`${site('a')}:1`]);
  });

  it('проверка Cloudflare: сайт не трогаем шесть часов, вакансия остаётся в очереди', async () => {
    const { store, queued } = open();
    store.mergeSourceSlice(site('a'), [vacancy('a', 1, 'https://a.com/job/1')]);
    const { backfill, asked, clock } = reader(store, ['a'], () => ({
      status: 403,
      challenged: true,
    }));
    expect(await backfill.step()).toMatchObject({
      throttled: 1,
      failedBy: { 'src-company-site': { challenge: 1 } },
    });
    expect(queued()).toEqual([`${site('a')}:1`]);
    clock.now += 5 * 60 * 60_000;
    await backfill.step();
    expect(asked).toHaveLength(1);
    clock.now += 60 * 60_000;
    await backfill.step();
    expect(asked).toHaveLength(2);
  });

  it('сайты на одном хосте читаются по одному, с паузой хоста и сроком из robots.txt', async () => {
    const { store } = open();
    for (const name of ['a', 'b'])
      store.mergeSourceSlice(site(name), [vacancy(name, 1, `https://shared.com/${name}/1`)]);
    const { backfill, asked, clock } = reader(store, ['a', 'b'], () => ({
      status: 200,
      payload: PAGE,
      crawlDelayMs: 10_000,
    }));
    await backfill.step();
    expect(asked).toHaveLength(1);
    clock.now += 5_000;
    await backfill.step();
    expect(asked).toHaveLength(1);
    clock.now += 6_000;
    await backfill.step();
    expect(asked).toEqual(['https://shared.com/a/1', 'https://shared.com/b/1']);
  });

  it('неудачи одного сайта не попадают в исключения выборки другого', async () => {
    const { store } = open();
    for (const name of ['a', 'b'])
      store.mergeSourceSlice(site(name), [vacancy(name, 1, `https://${name}.com/job/1`)]);
    const { backfill, clock } = reader(store, ['a', 'b'], () => ({ status: 503 }));
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await backfill.step();
      clock.now += 60_000;
    }
    const excluded = new Map<string, readonly string[]>();
    const load = store.loadVacanciesWithoutFullText.bind(store);
    store.loadVacanciesWithoutFullText = (sourceId, limit, ids) => {
      excluded.set(sourceId, ids);
      return load(sourceId, limit, ids);
    };
    await backfill.step();
    expect([...excluded]).toEqual([
      [site('a'), [`${site('a')}:1`]],
      [site('b'), [`${site('b')}:1`]],
    ]);
  });

  it('открытая карточка с описанием из ленты страницу не запрашивает', async () => {
    const { store } = open();
    const known = vacancy('a', 1, 'https://a.com/job/1', LONG);
    store.mergeSourceSlice(site('a'), [known]);
    store.requestDetailTextPriority([known.id]);
    const { backfill, asked } = reader(store, ['a'], () => ({ status: 200, payload: PAGE }), {
      load: () => store.reloadVacanciesWithoutFullText(site('a'), [known.id]),
    });
    await backfill.step();
    expect(asked).toEqual([]);
    expect(store.peekDetailTextPriority(site('a'), 5)).toEqual([]);
  });

  it.each([403, 429])('%i останавливает весь хост', async (status) => {
    const { store } = open();
    for (const name of ['a', 'b'])
      store.mergeSourceSlice(site(name), [vacancy(name, 1, `https://shared.com/${name}/1`)]);
    const { backfill, asked, clock } = reader(store, ['a', 'b'], () => ({ status }));
    expect(await backfill.step()).toMatchObject({ requested: 1 });
    clock.now += 60_000;
    await backfill.step();
    expect(asked).toHaveLength(1);
  });

  it('без потока загрузки и списка нуждающихся сайты не обходятся', async () => {
    const { store } = open();
    store.mergeSourceSlice(site('a'), [vacancy('a', 1, 'https://a.com/job/1')]);
    const { backfill, asked } = reader(store, ['a'], () => ({ status: 200, payload: PAGE }), {
      queue: false,
    });
    await backfill.step();
    expect(asked).toEqual([]);
  });
});

describe('B911: место получает сайт, чей хост свободен', () => {
  const addCards = (store: SqliteVacancyPoolStore, urls: Readonly<Record<string, string>>) => {
    for (const [name, url] of Object.entries(urls))
      store.mergeSourceSlice(site(name), [vacancy(name, 1, url)]);
  };
  const ok = () => ({ status: 200, payload: PAGE });
  const lanes = (report: { lanes?: { given: Readonly<Record<string, number>> } }) =>
    report.lanes?.given['src-company-site'] ?? 0;

  it('два сайта на одном хосте берут одно место, а не два', async () => {
    const { store } = open();
    const shared = 'https://jobs.shared.com/job/';
    addCards(store, { a: `${shared}1`, b: `${shared}2`, c: 'https://c.com/job/1' });
    const { backfill, asked } = reader(store, ['a', 'b', 'c'], ok);

    const report = await backfill.step();

    expect(asked).toHaveLength(2);
    expect(lanes(report)).toBe(2);
  });

  it('хост на паузе не получает места, пока пауза не кончится', async () => {
    const { store } = open();
    addCards(store, { a: 'https://jobs.shared.com/job/1', b: 'https://jobs.shared.com/job/2' });
    const { backfill, asked, clock } = reader(store, ['a', 'b'], ok);
    await backfill.step();

    clock.now += 100;
    expect(lanes(await backfill.step())).toBe(0);
    clock.now += 10_000;
    expect(lanes(await backfill.step())).toBe(1);
    expect(asked).toHaveLength(2);
  });

  it('карточка без запроса выходит из очереди и места не занимает', async () => {
    const { store, queued } = open();
    addCards(store, { a: 'https://acme.wd5.myworkdayjobs.com/job/x', b: 'https://b.com/job/1' });
    const { backfill } = reader(store, ['a', 'b'], ok);

    expect(lanes(await backfill.step())).toBe(1);
    expect(queued()).toEqual([]);
  });
});
