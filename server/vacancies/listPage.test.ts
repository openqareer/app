import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { WorkdayDetailResponse } from './detailFetch';
import { isListPage } from './listPage';
import { takeRetiredListPages } from './listPageStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const links = (count: number, path = (n: number) => `/job/${1000 + n}-role`) =>
  Array.from({ length: count }, (_, n) => `<a href="${path(n)}">Role ${n}</a>`).join('');
const posting = `<script type="application/ld+json">${JSON.stringify({
  '@type': 'JobPosting',
  title: 'Role',
  description: 'Text',
})}</script>`;
const page = (body: string) => `<html><body>${body}</body></html>`;

describe('B974: список это или вакансия, по содержимому', () => {
  const url = 'https://www.example.com/jobs/wien/informatik';

  it.each([
    ['рубрика с карточками', links(14)],
    [
      'страница 2 с кодами в адресе',
      links(12, (n) => `/role-${n}/job/E8A3A8BC3AA641845EE5C9207E80D0${n}`),
    ],
  ])('список: %s', (_name, body) => {
    expect(isListPage(page(body), url)).toBe(true);
  });

  it.each([
    ['разметка вакансии и похожие под ней', posting + links(20)],
    ['без разметки, три похожие', `<h1>Pipefitter</h1>${links(3)}`],
    ['поле описания и похожие', `<div itemprop="description">Fit pipes</div>${links(20)}`],
    ['много ссылок на рубрики', links(20, (n) => `/jobs/city-${String.fromCharCode(97 + n)}`)],
    ['одна вакансия, повторённая', links(20, () => '/job/1234-role')],
  ])('вакансия: %s', (_name, body) => {
    expect(isListPage(page(body), url)).toBe(false);
  });

  it('настоящая вакансия с адресом, похожим на поиск, остаётся', () => {
    const haskell = 'https://careers.haskell.com/jobs/search/cortez-pipefitter-7121';
    expect(isListPage(page('<h1>Pipefitter</h1><p>Cortez, CO</p>'), haskell)).toBe(false);
  });
});

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  vi.unstubAllEnvs();
});

const SOURCE = 'src-company-site-acme';
const listed = (n: number): UnifiedVacancy => ({
  id: `${SOURCE}:${n}`,
  fingerprint: `${SOURCE}:${n}`,
  title: 'Informatik',
  company: 'Acme',
  description: 'Informatik',
  requiredSkills: [],
  url: `https://acme.example/jobs/informatik-${n}`,
  provenance: {
    sourceType: 'career_site',
    sourceId: SOURCE,
    sourceUrl: 'https://acme.example/jobs',
    observedAt: new Date().toISOString(),
  },
  publishedAt: new Date().toISOString(),
  status: 'active',
});

function open() {
  const directory = mkdtempSync(join(tmpdir(), 'list-page-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const database = (store as unknown as { database: DatabaseSync }).database;
  const column = (sql: string) =>
    database
      .prepare(sql)
      .all()
      .map((row) => String(row.id));
  return {
    store,
    database,
    noted: () => column('SELECT id FROM vacancy_list_page ORDER BY id'),
    expired: () => column('SELECT id FROM vacancy_pool WHERE expired_at IS NOT NULL'),
  };
}

async function readPage(store: SqliteVacancyPoolStore) {
  const answer: WorkdayDetailResponse = { status: 200, payload: '', listPage: true };
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId, limit, excludeIds) =>
        store.loadVacanciesWithoutFullText(sourceId, limit, excludeIds),
      mergeSourceSlice: (sourceId, vacancies) => store.mergeSourceSlice(sourceId, vacancies),
      markExpired: (ids, atIso) => store.markExpired(ids, atIso),
      textAbsent: (vacancies) => store.markTextAbsent(vacancies),
      listPage: (found) => store.noteListPage(found),
      sourcesNeedingText: () => new Set([SOURCE]),
    },
    sourceIds: () => [SOURCE],
    familyPerTick: 50,
    maxInFlight: 50,
    fetchDetail: async () => answer,
    sleep: async () => undefined,
  });
  return backfill.step();
}

describe('B974: правило страниц-списков при чтении страницы', () => {
  it.each([undefined, 'off'])('выключено (%s): ничего не пишет и не закрывает', async (mode) => {
    vi.stubEnv('OPENQAREER_LIST_PAGE', mode);
    const { store, database, expired } = open();
    store.mergeSourceSlice(SOURCE, [listed(1)]);

    await readPage(store);

    expect(expired()).toEqual([]);
    expect(
      database.prepare("SELECT 1 FROM sqlite_master WHERE name = 'vacancy_list_page'").get(),
    ).toBeUndefined();
  });

  it('count: только список', async () => {
    vi.stubEnv('OPENQAREER_LIST_PAGE', 'count');
    const { store, noted, expired } = open();
    store.mergeSourceSlice(SOURCE, [listed(1)]);

    await readPage(store);

    expect(noted()).toEqual([`${SOURCE}:1`]);
    expect(expired()).toEqual([]);
  });

  it('on: записанную раньше не трогает, новую закрывает и следующее чтение списка не открывает', async () => {
    const { store, expired } = open();
    store.mergeSourceSlice(SOURCE, [listed(1)]);
    await new Promise((resolve) => setTimeout(resolve, 5));
    vi.stubEnv('OPENQAREER_LIST_PAGE', 'on');
    store.noteListPage({ id: 'first-on', url: 'https://acme.example/' });
    await new Promise((resolve) => setTimeout(resolve, 5));
    store.mergeSourceSlice(SOURCE, [listed(1), listed(2)]);

    await readPage(store);
    await readPage(store);

    expect(expired()).toEqual([`${SOURCE}:2`]);
    store.mergeSourceSlice(SOURCE, [listed(1), listed(2)]);
    expect(expired()).toEqual([`${SOURCE}:2`]);
  });

  it('возврат отдаёт закрытые один раз', async () => {
    vi.stubEnv('OPENQAREER_LIST_PAGE', 'on');
    const { store, database, expired } = open();
    store.noteListPage({ id: 'first-on', url: 'https://acme.example/' });
    await new Promise((resolve) => setTimeout(resolve, 5));
    store.mergeSourceSlice(SOURCE, [listed(3)]);
    await readPage(store);

    const ids = takeRetiredListPages(database, 100);
    expect(ids).toEqual([`${SOURCE}:3`]);
    store.reinstateExpired(ids);

    expect(expired()).toEqual([]);
    expect(takeRetiredListPages(database, 100)).toEqual([]);
  });

  it('undo в движке: такт текстов возвращает закрытые правилом', async () => {
    vi.stubEnv('OPENQAREER_LIST_PAGE', 'on');
    const { store, expired } = open();
    store.noteListPage({ id: 'first-on', url: 'https://acme.example/' });
    await new Promise((resolve) => setTimeout(resolve, 5));
    store.mergeSourceSlice(SOURCE, [listed(4)]);
    await readPage(store);
    expect(expired()).toEqual([`${SOURCE}:4`]);

    vi.stubEnv('OPENQAREER_LIST_PAGE', 'undo');
    const engine = new MultiSourceVacancyEngine({
      pool: store,
      sources: [],
      recluster: { mode: 'keyed', batchSize: 100 },
    });
    await engine.runWorkdayDescriptionStep();

    expect(expired()).toEqual([]);
    expect(engine.getVacancy(`${SOURCE}:4`)?.status).toBe('active');
  });
});
