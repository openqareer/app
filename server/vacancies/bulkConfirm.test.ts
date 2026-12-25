import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { oracleVerdict } from './freehire/oracleBulkDetail';
import { textConfirmPerTurn } from './multiSourceVacancyEngine';
import {
  WorkdayDescriptionBackfill,
  type WorkdayDescriptionPool,
  type WorkdayDetailResponse,
} from './workdayDescriptions';

const ORACLE = 'ats-oracle-acme.fa.ocs.oraclecloud.com/CX_1';

function row(n: number): UnifiedVacancy {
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

class Pool implements WorkdayDescriptionPool {
  readonly merged: number[] = [];
  readonly expired: number[] = [];
  readonly absent: number[] = [];
  constructor(private readonly count: number) {}
  loadVacanciesWithoutFullText(_sourceId: string, limit: number, excludeIds: readonly string[]) {
    const gone = [...this.merged, ...this.expired, ...this.absent].map((n) => `${ORACLE}:${n}`);
    return Array.from({ length: this.count }, (_, index) => row(index + 1))
      .filter(({ id }) => !excludeIds.includes(id) && !gone.includes(id))
      .slice(0, limit);
  }
  mergeSourceSlice(_sourceId: string, vacancies: readonly UnifiedVacancy[]) {
    this.merged.push(...vacancies.map(({ id }) => Number(id.split(':')[1])));
  }
  markExpired(ids: readonly string[]) {
    this.expired.push(...ids.map((id) => Number(id.split(':')[1])));
    return ids.length;
  }
  textAbsent(vacancies: readonly UnifiedVacancy[]) {
    this.absent.push(...vacancies.map(({ id }) => Number(id.split(':')[1])));
  }
}

const closedPayload = { items: [], count: 0, hasMore: false };
const openItem = (id: number) => ({
  Id: String(id),
  ExternalPostedStartDate: '2026-12-01T00:00:00+00:00',
  ExternalDescriptionStr: `<p>Operate line ${id} every day.</p>`,
});
const ok = (payload: unknown): WorkdayDetailResponse => ({ status: 200, payload });
const askedIds = (url: string) => (url.match(/Id=%22(.+?)%22/)?.[1] ?? '').split('%2C').map(Number);

/** Пачка называет номера из `listed`; одиночный запрос отвечает тем, что вернёт `single`. */
function harness(
  count: number,
  listed: (id: number) => boolean,
  single: (id: number) => WorkdayDetailResponse | Error,
  confirmPerTurn = 25,
) {
  let clock = 0;
  const pool = new Pool(count);
  const singles: number[] = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool,
    sourceIds: () => [ORACLE],
    bulkSize: 50,
    confirmPerTurn,
    now: () => clock,
    random: () => 0,
    sleep: () => Promise.resolve(),
    fetchDetail: (url) => {
      const ids = askedIds(url);
      if (url.includes('&limit=')) {
        return Promise.resolve(ok({ items: ids.filter(listed).map(openItem), hasMore: false }));
      }
      singles.push(ids[0]!);
      const result = single(ids[0]!);
      return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
    },
  });
  const step = () => {
    clock += 60_000;
    return backfill.step();
  };
  return { pool, singles, step };
}

describe('B911: вердикт Oracle по одиночному ответу', () => {
  it('пустой полный список — закрыта, дата публикации — открыта, иначе неизвестно', () => {
    expect(oracleVerdict(closedPayload)).toBe('closed');
    expect(oracleVerdict({ items: [openItem(1)] })).toBe('open');
    expect(oracleVerdict({ items: [{ Id: '1' }] })).toBe('unknown');
    expect(oracleVerdict({ items: [] })).toBe('unknown');
    expect(oracleVerdict({ items: [], count: 1, hasMore: true })).toBe('unknown');
    expect(oracleVerdict('<html>')).toBe('unknown');
    const ending = (end: string) => ({ items: [{ ...openItem(1), ExternalPostedEndDate: end }] });
    expect(oracleVerdict(ending('2000-01-01T00:00:00+00:00'))).toBe('unknown');
    expect(oracleVerdict(ending('2999-01-01T00:00:00+00:00'))).toBe('open');
  });
});

describe('B911: пропавшие из пачки проверяются в том же ходу', () => {
  it('закрытая снимается, открытая получает текст, неизвестная откладывается', async () => {
    const h = harness(
      5,
      (id) => id <= 2,
      (id) => ok(id === 3 ? closedPayload : id === 4 ? { items: [openItem(4)] } : { items: [{}] }),
    );
    const report = await h.step();
    expect(h.singles).toEqual([3, 4, 5]);
    expect(h.pool.expired).toEqual([3]);
    expect(h.pool.merged).toEqual([1, 2, 4]);
    expect(h.pool.absent).toEqual([5]);
    expect(report.confirm).toEqual({ checked: 3, closed: 1, open: 1, unknown: 1, held: 0 });
    expect(report.gone).toBe(1);
  });

  it('не больше предела за ход, остальные — следующим ходом и не в новой пачке', async () => {
    const h = harness(
      6,
      (id) => id === 1,
      () => ok(closedPayload),
      2,
    );
    await h.step();
    expect(h.singles).toEqual([2, 3]);
    await h.step();
    expect(h.singles).toEqual([2, 3, 4, 5]);
  });

  it('все проверенные закрыты и в пачке ни одной живой — не снимаются, а откладываются', async () => {
    const h = harness(
      3,
      () => false,
      () => ok(closedPayload),
    );
    const report = await h.step();
    expect(h.pool.expired).toEqual([]);
    expect(h.pool.absent).toEqual([1, 2, 3]);
    expect(report.confirm).toEqual({ checked: 3, closed: 3, open: 0, unknown: 0, held: 3 });
  });

  it('открытая среди одиночных подтверждает площадку, и закрытая снимается', async () => {
    const h = harness(
      2,
      () => false,
      (id) => ok(id === 1 ? { items: [openItem(1)] } : closedPayload),
    );
    await h.step();
    expect(h.pool.expired).toEqual([2]);
  });

  it('429 и обрыв никого не снимают и не откладывают: карточки ждут', async () => {
    for (const failure of [{ status: 429 }, new TypeError('fetch failed')]) {
      const h = harness(
        3,
        (id) => id === 1,
        () => failure,
      );
      await h.step();
      expect(h.singles).toEqual([2]);
      expect(h.pool.expired).toEqual([]);
      expect(h.pool.absent).toEqual([]);
    }
  });

  it('последняя одиночная карточка не зацикливается на 500', async () => {
    const h = harness(
      1,
      () => false,
      () => ({ status: 500 }),
    );
    await h.step();
    await h.step();
    expect(h.singles).toEqual([1]);
    expect(h.pool.absent).toEqual([1]);
  });

  it('карточка с вечным обрывом уходит в конец и не держит остальные', async () => {
    const h = harness(
      3,
      (id) => id === 1,
      (id) => (id === 2 ? new TypeError('fetch failed') : ok(closedPayload)),
    );
    await h.step();
    await h.step();
    expect(h.pool.expired).toEqual([3]);
  });

  it('остаток сверх предела снимается по доказательству своей пачки', async () => {
    const h = harness(
      4,
      (id) => id === 1,
      () => ok(closedPayload),
      2,
    );
    await h.step();
    await h.step();
    expect(h.pool.expired).toEqual([2, 3, 4]);
  });

  it('5xx и неразобранный ответ — неизвестно: карточка уходит из головы очереди', async () => {
    const h = harness(
      3,
      (id) => id === 1,
      (id) => (id === 2 ? { status: 500 } : ok('<html>')),
    );
    const report = await h.step();
    expect(h.pool.absent).toEqual([2, 3]);
    expect(report.confirm?.unknown).toBe(2);
  });
});

describe('B911: предел проверок из env', () => {
  it('по умолчанию 25, ноль выключает, чужое значение не берётся', () => {
    expect(textConfirmPerTurn(undefined)).toEqual({ confirmPerTurn: 25 });
    expect(textConfirmPerTurn('0')).toEqual({ confirmPerTurn: 0 });
    expect(textConfirmPerTurn('50')).toEqual({ confirmPerTurn: 50 });
    expect(textConfirmPerTurn('999')).toEqual({ confirmPerTurn: 25 });
  });
});
