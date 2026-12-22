import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { WorkdayDetailResponse } from './detailFetch';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

/** Две доски Paylocity: хост у площадки один, за такт читается одна карточка. */
const HELD = 'ats-paylocity-3510f6da-d695-45bb-9bd9-314280480091';
const OTHER = 'ats-paylocity-6a0e5ee3-ccb4-4915-864e-2b1444173210';
const NOW = Date.parse('2026-12-22T18:00:00.000Z');
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const OPENED = -1;

const cleanups: (() => void)[] = [];
beforeEach(() => void vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  vi.useRealTimers();
});

function card(board: string, n: number): UnifiedVacancy {
  const url = `https://recruiting.paylocity.com/Recruiting/Jobs/Details/${n}`;
  const at = new Date(NOW - n * MINUTE).toISOString();
  return {
    id: `${board}:${n}`,
    fingerprint: `${board}:${n}`,
    title: `Role ${n}`,
    company: 'Acme',
    location: 'Austin',
    description: '',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId: board, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}
const cards = (board: string, from: number, count: number) =>
  Array.from({ length: count }, (_, index) => card(board, from + index));

const page = (n: number): WorkdayDetailResponse => ({
  status: 200,
  payload: `<script type="application/ld+json">${JSON.stringify({
    '@type': 'JobPosting',
    description: `<p>Run the night shift at site ${n}.</p>`,
  })}</script>`,
});

/** За карточки 1 и 2 отвечает `answer`, остальные отдают текст. */
function lane(answer: () => WorkdayDetailResponse) {
  const directory = mkdtempSync(join(tmpdir(), 'priority-exit-'));
  const store = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanups.push(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  store.mergeSourceSlice(HELD, cards(HELD, 1, 12));
  store.mergeSourceSlice(OTHER, cards(OTHER, 101, 12));
  const asked: number[] = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId, limit, excludeIds) => {
        const ids = store.peekDetailTextPriority(sourceId, limit, excludeIds);
        const head = store.reloadVacanciesWithoutFullText(sourceId, ids);
        return head.length > 0
          ? head
          : store.loadVacanciesWithoutFullText(sourceId, limit, excludeIds);
      },
      mergeSourceSlice: (sourceId, vacancies) => store.mergeSourceSlice(sourceId, vacancies),
      markExpired: (ids, atIso) => store.markExpired(ids, atIso),
      sourcesWithPriority: (sinceMs) => store.sourcesWithDetailTextPriority(sinceMs),
      prioritySettled: (ids) => store.settleDetailTextPriority(ids),
      textAbsent: (vacancies) => store.markTextAbsent(vacancies),
    },
    sourceIds: () => [HELD, OTHER],
    // Доску подтвердить нечем: «снята» не принимается, карточка остаётся открытой.
    evidence: { opened: () => undefined, mayRetire: () => false },
    fetchDetail: async (url) => {
      const n = Number(url.split('/').at(-1));
      asked.push(n);
      return n <= 2 ? answer() : page(n);
    },
    sleep: async () => undefined,
    random: () => 0,
    maxInFlight: 8,
  });
  const steps = async (count: number) => {
    for (let index = 0; index < count; index += 1) {
      await backfill.step();
      vi.setSystemTime(Date.now() + MINUTE);
    }
  };
  const id = (n: number) => `${HELD}:${n}`;
  const first = () => store.sourcesWithDetailTextPriority();
  return { store, asked, steps, id, first };
}

describe('B886: окончательный ответ снимает карточку с первого места', () => {
  it('две закрытые карточки Paylocity не держат доску первой', async () => {
    const { store, asked, steps, id, first } = lane(() => ({ status: 404 }));
    store.requestDetailTextPriority([id(1), id(2)], 0, NOW - 2 * HOUR);
    await steps(8);
    expect(asked.slice(0, 2)).toEqual([1, 2]);
    // Дальше доски чередуются; раньше все восемь мест хоста забирала первая.
    expect(asked.filter((n) => n > 100)).toHaveLength(3);
    expect(first()).toEqual([]);
    expect(store.getVacancy(id(1))?.status).toBe('active');
  });

  it('отказ по темпу и сбой сети места не лишают', async () => {
    const throttled = lane(() => ({ status: 429 }));
    throttled.store.requestDetailTextPriority([throttled.id(1)], 0, NOW - 2 * HOUR);
    await throttled.steps(1);
    expect(throttled.first()).toEqual([HELD]);

    const offline = lane(() => {
      throw new TypeError('fetch failed');
    });
    offline.store.requestDetailTextPriority([offline.id(1)], 0, NOW - 2 * HOUR);
    await offline.steps(6);
    expect(offline.asked).toEqual([1, 1, 1, 1, 1, 1]);
    expect(offline.first()).toEqual([HELD]);
  });

  it('ошибка сервера уступает место, когда попытки кончились', async () => {
    const { store, asked, steps, id, first } = lane(() => ({ status: 500 }));
    store.requestDetailTextPriority([id(1)], 0, NOW - 2 * HOUR);
    await steps(2);
    expect(first()).toEqual([HELD]);
    await steps(1);
    expect(asked).toEqual([1, 1, 1]);
    expect(first()).toEqual([]);
  });

  it('человек возвращает карточку вперёд не чаще раза в час, подборка через сутки', () => {
    const { store, id, first } = lane(() => ({ status: 404 }));
    store.requestDetailTextPriority([id(1)], OPENED);
    store.settleDetailTextPriority([id(1)]);

    store.requestDetailTextPriority([id(1)], OPENED, NOW + 59 * MINUTE);
    expect(first()).toEqual([]);
    expect(store.peekDetailTextPriority(HELD, 5)).toEqual([]);
    store.requestDetailTextPriority([id(1)], 0, NOW + 61 * MINUTE);
    expect(first()).toEqual([]);
    store.requestDetailTextPriority([id(1)], OPENED, NOW + 61 * MINUTE);
    expect(first()).toEqual([HELD]);
    expect(store.peekDetailTextPriority(HELD, 5)).toEqual([id(1)]);

    store.settleDetailTextPriority([id(1)], NOW + 62 * MINUTE);
    store.requestDetailTextPriority([id(1)], 0, NOW + 25 * HOUR);
    expect(first()).toEqual([]);
    store.requestDetailTextPriority([id(1)], 0, NOW + 26 * HOUR);
    expect(first()).toEqual([HELD]);
  });

  it('карточка вне очереди отметки не получает', () => {
    const { store, id, first } = lane(() => ({ status: 404 }));
    store.settleDetailTextPriority([id(5)]);
    store.requestDetailTextPriority([id(5)], 0);
    expect(first()).toEqual([HELD]);
  });

  it('номер, которого нет в списке Oracle, доску первой не держит', async () => {
    const host = 'eiqg.fa.us2.oraclecloud.com';
    const board = `ats-oracle-${host}/CX_1001`;
    const url = `https://${host}/hcmUI/CandidateExperience/en/sites/CX_1001/job/`;
    const vacancies = [1, 2].map((n) => ({ ...card(board, n), url: `${url}${n}` }));
    const settled: string[] = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: {
        loadVacanciesWithoutFullText: () => vacancies,
        mergeSourceSlice: () => undefined,
        markExpired: () => 0,
        prioritySettled: (ids) => void settled.push(...ids),
      },
      sourceIds: () => [board],
      fetchDetail: async () => ({ status: 200, payload: { items: [], count: 0, hasMore: false } }),
      bulkSize: 10,
    });
    await backfill.step();
    expect(settled).toEqual(vacancies.map(({ id }) => id));
  });
});
