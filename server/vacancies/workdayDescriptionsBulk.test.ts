import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { reasonForError } from './textFillFailures';
import {
  fetchWorkdayDetail,
  WorkdayDescriptionBackfill,
  type WorkdayDescriptionPool,
  type WorkdayDetailResponse,
} from './workdayDescriptions';
import { textBulkSize } from './multiSourceVacancyEngine';
import type { PageEvidence } from './pageGoneTrust';

const ORACLE = 'ats-oracle-acme.fa.ocs.oraclecloud.com/CX_1';

function oracleRow(n: number): UnifiedVacancy {
  const id = `${ORACLE}:${n}`;
  const url = `https://acme.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/${n}`;
  return {
    id,
    fingerprint: id,
    title: 'Operator',
    company: 'Acme',
    location: 'Moscow',
    description: '',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: ORACLE,
      sourceUrl: url,
      observedAt: '2026-12-22T00:00:00Z',
    },
    publishedAt: '2026-12-21T00:00:00Z',
    status: 'active',
  };
}

const rows = (count: number) => Array.from({ length: count }, (_, index) => oracleRow(index + 1));

class Pool implements WorkdayDescriptionPool {
  readonly merged: string[] = [];
  readonly mergeSizes: number[] = [];
  readonly expired: string[] = [];
  constructor(private readonly rows: UnifiedVacancy[]) {}
  loadVacanciesWithoutFullText(_sourceId: string, limit: number, excludeIds: readonly string[]) {
    return this.rows
      .filter((row) => !excludeIds.includes(row.id))
      .filter((row) => !this.merged.includes(row.id) && !this.expired.includes(row.id))
      .slice(0, limit);
  }
  mergeSourceSlice(_sourceId: string, vacancies: readonly UnifiedVacancy[]) {
    this.mergeSizes.push(vacancies.length);
    this.merged.push(...vacancies.map((row) => row.id));
  }
  markExpired(ids: readonly string[]) {
    this.expired.push(...ids);
    return ids.length;
  }
}

function askedIds(url: string): number[] {
  const list = url.match(/Id=%22(.+?)%22/)?.[1] ?? '';
  return list.split('%2C').map(Number);
}

/** Ответ Oracle: по записи на каждый номер, кроме пропущенных. */
function answer(
  ids: readonly number[],
  options: { missing?: readonly number[]; textless?: readonly number[]; hasMore?: boolean } = {},
): WorkdayDetailResponse {
  const items = ids
    .filter((id) => !options.missing?.includes(id))
    .map((id) => ({
      Id: String(id),
      ExternalDescriptionStr: options.textless?.includes(id)
        ? ''
        : `<p>Operate line ${id} every day.</p>`,
    }));
  return { status: 200, payload: { items, hasMore: options.hasMore ?? false } };
}

function harness(
  count: number,
  respond: (ids: number[], call: number) => WorkdayDetailResponse | Error,
  bulkSize: number | undefined = 50,
  evidence?: PageEvidence,
) {
  let clock = 0;
  const pool = new Pool(rows(count));
  const calls: number[][] = [];
  const urls: string[] = [];
  const pauses: number[] = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool,
    sourceIds: () => [ORACLE],
    bulkSize,
    ...(evidence ? { evidence } : {}),
    now: () => clock,
    random: () => 0,
    sleep: (ms) => {
      pauses.push(ms);
      return Promise.resolve();
    },
    fetchDetail: (url) => {
      urls.push(url);
      calls.push(askedIds(url));
      const result = respond(askedIds(url), calls.length);
      return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
    },
  });
  const step = async () => {
    const report = await backfill.step();
    clock += 60_000;
    return report;
  };
  return { pool, calls, urls, pauses, step };
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);
const idsOf = (numbers: readonly number[]) => numbers.map((n) => `${ORACLE}:${n}`);

describe('B891: Oracle списком', () => {
  it('до 50 номеров одним запросом, запись порциями по 10 с паузами', async () => {
    const { pool, calls, urls, pauses, step } = harness(60, (ids) => answer(ids));
    const report = await step();
    expect(calls).toEqual([range(1, 50)]);
    expect(urls[0]).toContain('limit=50');
    expect(urls[0]).toContain('siteNumber=CX_1');
    expect(report).toMatchObject({ requested: 50, loaded: 50, failed: 0 });
    expect(pool.mergeSizes).toEqual([10, 10, 10, 10, 10]);
    expect(pauses).toHaveLength(4);
  });

  it('размер пачки задаётся снаружи; без него — по одной карточке', async () => {
    const small = harness(30, (ids) => answer(ids), 10);
    await small.step();
    expect(small.calls).toEqual([range(1, 10)]);
    const off = harness(30, (ids) => answer(ids), 0);
    await off.step();
    expect(off.calls).toEqual([[1]]);
    expect(textBulkSize(undefined)).toEqual({});
    expect(textBulkSize('1')).toEqual({});
    expect(textBulkSize('51')).toEqual({});
    expect(textBulkSize('10')).toEqual({ bulkSize: 10 });
  });

  it('пропавший из ответа номер не закрывается; закрывает только одиночный пустой ответ', async () => {
    const { pool, calls, step } = harness(4, (ids) =>
      ids.length === 1 ? answer(ids, { missing: ids }) : answer(ids, { missing: [2, 3] }),
    );
    const first = await step();
    expect(first).toMatchObject({ requested: 4, loaded: 2, failed: 2, gone: 0 });
    expect(first.failedBy).toEqual({ 'ats-oracle': { not_listed: 2 } });
    expect(pool.expired).toEqual([]);
    await step();
    await step();
    expect(calls.slice(1)).toEqual([[2], [3]]);
    expect(pool.expired).toEqual(idsOf([2, 3]));
  });

  it('карточка без описания подтверждает, что площадка жива: пропавшая соседняя снимается', async () => {
    const opened: string[] = [];
    const evidence: PageEvidence = {
      opened: (_source, id) => void opened.push(id),
      mayRetire: (_source, id) => opened.some((other) => other !== id),
    };
    const empty = harness(2, (ids) => answer(ids, { textless: [1], missing: [2] }), 50, evidence);
    await empty.step();
    expect(await empty.step()).toMatchObject({ requested: 1, gone: 1 });
    expect(empty.pool.expired).toEqual(idsOf([2]));

    opened.length = 0;
    const silent = harness(2, (ids) => answer(ids, { missing: [1, 2] }), 50, evidence);
    for (let turn = 0; turn < 6; turn += 1) await silent.step();
    expect(silent.pool.expired).toEqual([]);
  });

  it('упавшая пачка делится пополам и никому не тратит попытку', async () => {
    const timeout = Object.assign(new Error('slow'), { name: 'TimeoutError' });
    const { pool, calls, step } = harness(4, (ids, call) => (call === 1 ? timeout : answer(ids)));
    const first = await step();
    expect(first).toMatchObject({ requested: 1, loaded: 0, failed: 1 });
    await step();
    await step();
    expect(calls).toEqual([range(1, 4), [1, 2], [3, 4]]);
    expect(pool.merged).toEqual(idsOf(range(1, 4)));
  });

  it('карточка, на которой падает любой запрос, остаётся одна; соседи с текстом', async () => {
    const { pool, calls, step } = harness(4, (ids) =>
      ids.includes(3) ? { status: 500 } : answer(ids),
    );
    for (let index = 0; index < 12; index += 1) await step();
    expect(pool.merged).toEqual(idsOf([1, 2, 4]));
    expect(pool.expired).toEqual([]);
    // Три одиночные попытки, дальше карточку не спрашивают.
    expect(calls.filter((ids) => ids.length === 1 && ids[0] === 3)).toHaveLength(3);
  });

  it('ответ не того вида делит пачку', async () => {
    const { calls, pool, step } = harness(2, (ids, call) =>
      call === 1 ? { status: 200, payload: { title: 'oops' } } : answer(ids),
    );
    await step();
    await step();
    await step();
    expect(calls).toEqual([[1, 2], [1], [2]]);
    expect(pool.merged).toEqual(idsOf([1, 2]));
  });

  it('обрезанный ответ: пришедшее записано, остальные без попытки спрошены снова', async () => {
    const { calls, pool, step } = harness(4, (ids, call) =>
      call === 1 ? answer(ids, { missing: [3, 4], hasMore: true }) : answer(ids),
    );
    const first = await step();
    expect(first).toMatchObject({ loaded: 2, gone: 0 });
    expect(first.failedBy).toEqual({ 'ats-oracle': { bad_body: 1 } });
    await step();
    await step();
    expect(calls.slice(1)).toEqual([[3], [4]]);
    expect(pool.merged).toEqual(idsOf(range(1, 4)));
    expect(pool.expired).toEqual([]);
  });

  it('карточка в ответе без текста не переспрашивается', async () => {
    const { calls, step } = harness(3, (ids) => answer(ids, { textless: [2] }));
    const first = await step();
    expect(first.failedBy).toEqual({ 'ats-oracle': { no_text: 1 } });
    await step();
    expect(calls).toHaveLength(1);
  });

  it('429 ставит площадку на паузу и пачку не теряет', async () => {
    const { calls, pool, step } = harness(3, (ids, call) =>
      call === 1 ? { status: 429 } : answer(ids),
    );
    expect(await step()).toMatchObject({ throttled: 1, failed: 0 });
    for (let index = 0; index < 11; index += 1) await step();
    expect(calls[1]).toEqual([1, 2, 3]);
    expect(pool.merged).toEqual(idsOf([1, 2, 3]));
  });
});

describe('B891: предел размера ответа', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('ответ больше 8 МБ обрывается с причиной too_large', async () => {
    const huge = JSON.stringify({ items: ['x'.repeat(9 * 1024 * 1024)] });
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(huge)));
    const error = await fetchWorkdayDetail('https://acme.example/', 'json').catch((e) => e);
    expect(reasonForError(error)).toBe('too_large');
  });
});
