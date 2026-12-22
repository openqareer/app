import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { vacancyFitFingerprint } from '../domain/vacancyFit';
import { vacancyDescriptionHash } from '../domain/vacancyRequirements';
import { HhVacancyDescriptionLoader } from './hhVacancyDescription';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const HH = 'src-hh-search';
const INTRO = 'Группа компаний расширяет отдел и приглашает ведущего инженера. '.repeat(6).trim();
/** Так текст обрывал разбор до 25.11: на заголовке раздела, записанном отдельным `div`. */
const CUT = `${INTRO}\n\nМы гарантируем:`;
/** Разметка карточки hh: заголовки разделов — `div`, пункты — список после него. */
const page = (inside: string) =>
  `<div data-qa="vacancy-description">${inside}</div><div>Похожие вакансии</div>`;
const HEADING = '<div><strong>Мы гарантируем:</strong></div>';
const FULL_PAGE = page(
  `<p>${INTRO}</p> ${HEADING} <ul> <li>работа с PostgreSQL и Kubernetes</li> <li>гибкий график</li> </ul>`,
);
/** Работодатель оставил раздел пустым: на странице текст кончается так же. */
const EMPTY_SECTION_PAGE = page(`<p>${INTRO}</p> ${HEADING}`);
const ARCHIVED_PAGE = '<script>{"status":{"archived":true,"disabled":false}}</script>';

const MATCHED = { status: 'matched', reason: 'checked' } as const;
const GATES = {
  role: MATCHED,
  level: MATCHED,
  region: MATCHED,
  workAuthorization: MATCHED,
  workFormat: MATCHED,
};

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function hh(n: number, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  const id = `${HH}:${n}`;
  const url = `https://hh.ru/vacancy/${n}`;
  const at = new Date(Date.now() - n * 3_600_000).toISOString();
  return {
    id,
    fingerprint: id,
    title: `Инженер ${n}`,
    company: 'Компания',
    location: 'Москва',
    description: '',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'hh_search', sourceId: HH, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
    ...over,
  };
}

const source: VacancySourceConfig = {
  id: HH,
  name: 'hh.ru',
  type: 'hh_search',
  enabled: true,
  targetUrl: 'https://hh.ru/search/vacancy',
  addressStatus: 'live',
  refreshIntervalMinutes: 20,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

function databasePath(): string {
  const directory = mkdtempSync(join(tmpdir(), 'hh-reread-'));
  directories.push(directory);
  return join(directory, 'pool.db');
}

function open(path = databasePath()): SqliteVacancyPoolStore {
  const store = new SqliteVacancyPoolStore({ databasePath: path });
  stores.push(store);
  return store;
}

function walk(store: SqliteVacancyPoolStore): string[] {
  const seen: string[] = [];
  let cursor: string | undefined;
  for (let turn = 0; turn < 10; turn += 1) {
    const batch = store.loadHhTextCandidates(cursor, 20);
    seen.push(...batch.ids);
    cursor = batch.cursor;
    if (cursor === undefined) break;
  }
  return seen.sort();
}

function engineFor(store: SqliteVacancyPoolStore, status: number, body: string) {
  const transport = vi.fn().mockResolvedValue({ status, body });
  const sleep = vi.fn(async () => {});
  const loader = new HhVacancyDescriptionLoader({ transport, sleep, now: () => 1_000_000 });
  const engine = new MultiSourceVacancyEngine({
    sources: [source],
    pool: store,
    descriptionLoader: loader,
  });
  return { engine, transport, sleep };
}

function stored(cards: UnifiedVacancy[]): SqliteVacancyPoolStore {
  const store = open();
  store.mergeSourceSlice(HH, cards);
  return store;
}

const ID = `${HH}:1`;

describe('B872: перечитка обрезанного текста hh', () => {
  it('идёт темпом обычного сборщика: тем же тактом и тем же загрузчиком', async () => {
    const store = stored([hh(1, { fullDescription: CUT }), hh(2, { fullDescription: CUT })]);
    const { engine, transport, sleep } = engineFor(store, 200, FULL_PAGE);

    await engine.runHhCatalogTextStep();

    expect(transport).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(1_000);
  });

  it('уступает текстам из подборок', async () => {
    const store = stored([hh(1, { fullDescription: CUT }), hh(2)]);
    store.requestHhTextPriority([ID, `${HH}:2`]);

    expect(store.peekHhTextPriority(10)).toEqual([`${HH}:2`]);
    const { engine, transport } = engineFor(store, 200, FULL_PAGE);
    await engine.runHhCatalogTextStep();
    // B901: подборка первой, свободное место такта достаётся перечитке.
    expect(transport.mock.calls.map((call) => call[0])).toEqual([
      'https://hh.ru/vacancy/2',
      'https://hh.ru/vacancy/1',
    ]);
  });

  it('отметка «прочитано» переживает перезапуск и повторный поиск', async () => {
    const path = databasePath();
    const first = open(path);
    first.mergeSourceSlice(HH, [hh(1, { fullDescription: CUT })]);
    await engineFor(first, 200, EMPTY_SECTION_PAGE).engine.loadVacancyDescription(ID);
    first.close();
    stores.splice(stores.indexOf(first), 1);

    const second = open(path);
    second.mergeSourceSlice(HH, [hh(1)]);

    expect(second.getVacancy(ID)?.descriptionShort).toBe(true);
    expect(walk(second)).toEqual([]);
    const { engine, transport } = engineFor(second, 200, FULL_PAGE);
    await expect(engine.loadVacancyDescription(ID)).resolves.toMatchObject({ status: 'cached' });
    expect(transport).not.toHaveBeenCalled();
  });

  it.each([
    ['короче прежнего', `${INTRO}\n\nМы гарантируем:`, page('<p>Ищем инженера.</p>')],
    [
      'тот же по содержанию',
      `${INTRO}\n\n-\n\nоформление\n\nМы гарантируем:`,
      page(`<p>${INTRO}</p><ul><li>оформление</li></ul>${HEADING}`),
    ],
  ])('не переписывает текст новым, если он %s', async (_name, previous, body) => {
    const store = stored([hh(1, { fullDescription: previous })]);

    await engineFor(store, 200, body).engine.loadVacancyDescription(ID);

    expect(store.getVacancy(ID)?.fullDescription).toBe(previous);
    expect(walk(store)).toEqual([]);
  });

  it('«в архиве» снимает вакансию обычным путём', async () => {
    const store = stored([hh(1, { fullDescription: CUT })]);

    await expect(
      engineFor(store, 200, ARCHIVED_PAGE).engine.loadVacancyDescription(ID),
    ).resolves.toMatchObject({ status: 'skipped', unavailable: true });

    expect(walk(store)).toEqual([]);
    expect(store.expiredAtOf(ID)).toBeDefined();
  });

  it.each([
    ['403', 403, ''],
    ['капча', 200, '<html>Подтвердите, что вы не робот <div class="captcha"></div></html>'],
  ])('%s останавливает перечитку и не тратит отметку', async (_name, status, body) => {
    const store = stored([hh(1, { fullDescription: CUT }), hh(2, { fullDescription: CUT })]);
    const { engine, transport } = engineFor(store, status, body);

    const report = await engine.runHhCatalogTextStep();

    expect(report.blocked).toBe(true);
    expect(transport.mock.calls.length).toBeLessThanOrEqual(2);
    for (const id of [ID, `${HH}:2`]) {
      expect(store.getVacancy(id)?.descriptionShort).toBeUndefined();
      expect(store.getVacancy(id)?.fullDescription).toBe(CUT);
    }
    expect(walk(store)).toEqual([ID, `${HH}:2`]);
    expect(store.loadHhTextCursor()).toBeUndefined();
  });

  it('после замены текста требования и соответствие считаются заново', async () => {
    const store = stored([hh(1, { fullDescription: CUT, requiredSkills: ['Java'] })]);
    const before = store.getVacancy(ID)!;

    await engineFor(store, 200, FULL_PAGE).engine.loadVacancyDescription(ID);
    const after = store.getVacancy(ID)!;

    expect(after.fullDescription).toContain('- гибкий график');
    expect(after.descriptionShort).toBeUndefined();
    expect(after.requiredSkills).toEqual(expect.arrayContaining(['Java', 'PostgreSQL']));
    const hashes = (vacancy: UnifiedVacancy) => [
      vacancyDescriptionHash(vacancy.fullDescription),
      vacancyFitFingerprint({
        candidateId: 'c',
        vacancyId: ID,
        description: vacancy.fullDescription!,
        requirements: [],
        facts: [],
        gates: GATES,
      }).vacancyHash,
    ];
    expect(hashes(after)[0]).not.toBe(hashes(before)[0]);
    expect(hashes(after)[1]).not.toBe(hashes(before)[1]);
  });
});
