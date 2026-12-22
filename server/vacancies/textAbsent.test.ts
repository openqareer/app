import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { WorkdayDetailResponse } from './detailFetch';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { TEXT_ABSENT_MS } from './textAbsent';
import { createTextNeedFamilyFill } from './textNeedFamilyFill';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const HOST = 'acme.fa.ocs.oraclecloud.com';
const BOARD = `ats-oracle-${HOST}/CX_1`;
const NOW = Date.parse('2026-12-22T06:00:00.000Z');
const HOUR = 60 * 60_000;

const cleanups: (() => void)[] = [];
beforeEach(() => void vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  vi.useRealTimers();
});

/** Меньше номер — свежее вакансия, она раньше в очереди. */
function card(n: number, title = `Role ${n}`): UnifiedVacancy {
  const url = `https://${HOST}/hcmUI/CandidateExperience/en/sites/CX_1/job/${n}`;
  const at = new Date(NOW - n * 60_000).toISOString();
  return {
    id: `${BOARD}:${n}`,
    fingerprint: `${BOARD}:${n}`,
    title,
    company: 'Acme',
    location: 'Perth',
    description: '',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId: BOARD, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}
const cards = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => card(from + index));
const numbers = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

function open() {
  const directory = mkdtempSync(join(tmpdir(), 'text-absent-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const database = (store as unknown as { database: DatabaseSync }).database;
  const queued = () =>
    database
      .prepare('SELECT id FROM vacancy_text_need')
      .all()
      .map((row) => Number(String(row.id).split(':').at(-1)))
      .sort((a, b) => a - b);
  return { store, database, queued };
}

/** Площадка: у карточек из `withText` описание есть, у остальных пусто. */
function platform(withText: ReadonlySet<number>) {
  const asked: number[] = [];
  const fetchDetail = async (url: string): Promise<WorkdayDetailResponse> => {
    const ids = [...decodeURIComponent(url).matchAll(/\d+/g)]
      .map(([id]) => Number(id))
      .filter((id) => id >= 1_000);
    asked.push(...ids);
    const items = ids.map((id) => ({
      Id: String(id),
      ExternalDescriptionStr: withText.has(id) ? '<p>Operate the plant line every day.</p>' : '',
    }));
    return { status: 200, payload: { items, count: items.length, hasMore: false } };
  };
  return { asked, fetchDetail };
}

function start(
  store: SqliteVacancyPoolStore,
  fetchDetail: (url: string) => Promise<WorkdayDetailResponse>,
  overrides: { textAbsent?: (vacancies: readonly UnifiedVacancy[]) => void } = {},
) {
  const clock = { now: 0 };
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId, limit, excludeIds) =>
        store.loadVacanciesWithoutFullText(sourceId, limit, excludeIds),
      mergeSourceSlice: (sourceId, vacancies) => store.mergeSourceSlice(sourceId, vacancies),
      markExpired: (ids, atIso) => store.markExpired(ids, atIso),
      textAbsent: (vacancies) => store.markTextAbsent(vacancies),
      ...overrides,
    },
    sourceIds: () => [BOARD],
    fetchDetail,
    sleep: async () => undefined,
    now: () => clock.now,
    random: () => 0,
    massFill: () => true,
    bulkSize: 10,
  });
  const steps = async (count: number) => {
    for (let index = 0; index < count; index += 1) {
      await backfill.step();
      clock.now += 60_000;
    }
  };
  return { steps, clock };
}

describe('B886: карточки без описания на самой площадке', () => {
  it('пустые в голове очереди не держат доску, перезапуск между пачками их не возвращает', async () => {
    const { store, queued } = open();
    store.mergeSourceSlice(BOARD, cards(1_001, 1_040));
    const { asked, fetchDetail } = platform(new Set(numbers(1_031, 1_040)));
    // Каждый запуск успевает одну пачку: раньше все четыре спросили бы 1001–1010.
    for (let run = 0; run < 4; run += 1) await start(store, fetchDetail).steps(1);
    expect(asked).toEqual(numbers(1_001, 1_040));
    expect(queued()).toEqual([]);
    expect(store.getVacancy(`${BOARD}:1040`)?.fullDescription).toContain('Operate the plant');
  });

  it('доска целиком без описаний: пауза после пяти пачек, каждая карточка спрошена один раз', async () => {
    const { store, queued } = open();
    store.mergeSourceSlice(BOARD, cards(1_001, 1_070));
    const { asked, fetchDetail } = platform(new Set());
    const { steps, clock } = start(store, fetchDetail);
    await steps(8);
    expect(asked).toEqual(numbers(1_001, 1_050));
    clock.now += 6 * HOUR;
    await steps(8);
    expect(asked).toEqual(numbers(1_001, 1_070));
    expect(queued()).toEqual([]);
  });

  it('одна пачка с текстом обнуляет счёт пустых', async () => {
    const { store } = open();
    store.mergeSourceSlice(BOARD, cards(1_001, 1_090));
    const { asked, fetchDetail } = platform(new Set([1_045]));
    await start(store, fetchDetail).steps(9);
    expect(asked).toEqual(numbers(1_001, 1_090));
  });

  it('в очередь карточку возвращают изменение записи или срок, но не повторный опрос', async () => {
    const { store, database, queued } = open();
    const family = () =>
      createTextNeedFamilyFill(database, (operation) => operation(), ['ats-oracle-'])(1_000);
    store.mergeSourceSlice(BOARD, cards(1_001, 1_002));
    const { fetchDetail } = platform(new Set());
    await start(store, fetchDetail).steps(1);
    expect(queued()).toEqual([]);

    store.mergeSourceSlice(BOARD, cards(1_001, 1_002));
    store.replaceSourceSlice(BOARD, cards(1_001, 1_002));
    family();
    expect(queued()).toEqual([]);

    store.mergeSourceSlice(BOARD, [card(1_001, 'Senior role')]);
    expect(queued()).toEqual([1_001]);

    vi.setSystemTime(NOW + TEXT_ABSENT_MS + 1);
    store.mergeSourceSlice(BOARD, [card(1_002)]);
    expect(queued()).toEqual([1_001, 1_002]);
  });

  it('открытая человеком пустая карточка не спрашивается при каждом открытии', () => {
    const { store } = open();
    store.mergeSourceSlice(BOARD, [card(1_001)]);
    const id = `${BOARD}:1001`;
    store.requestDetailTextPriority([id]);
    expect(store.peekDetailTextPriority(BOARD, 5)).toEqual([id]);
    expect(store.sourcesWithDetailTextPriority(Date.now())).toEqual([BOARD]);
    expect(store.sourcesWithDetailTextPriority(Date.now() + 1)).toEqual([]);
    store.markTextAbsent([card(1_001)]);
    store.requestDetailTextPriority([id]);
    expect(store.peekDetailTextPriority(BOARD, 5)).toEqual([]);
    expect(store.sourcesWithDetailTextPriority()).toEqual([]);
  });

  it('отжившие отметки удаляются при новых записях', () => {
    const { store, database } = open();
    store.markTextAbsent([card(1_001)]);
    vi.setSystemTime(NOW + TEXT_ABSENT_MS + 1);
    store.markTextAbsent([card(1_002)]);
    expect(database.prepare('SELECT id FROM vacancy_text_absent').all()).toEqual([
      { id: `${BOARD}:1002` },
    ]);
  });

  it('отметка не записалась: карточку до перезапуска помнит процесс', async () => {
    const { store, queued } = open();
    store.mergeSourceSlice(BOARD, cards(1_001, 1_002));
    const { asked, fetchDetail } = platform(new Set());
    const busy = () => {
      throw new Error('database is locked');
    };
    await start(store, fetchDetail, { textAbsent: busy }).steps(4);
    expect(asked).toEqual([1_001, 1_002]);
    expect(queued()).toEqual([1_001, 1_002]);
  });
});
