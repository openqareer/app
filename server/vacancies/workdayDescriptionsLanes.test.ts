import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { detailTextSourceFor } from './detailTextSources';
import {
  WorkdayDescriptionBackfill,
  type WorkdayDescriptionPool,
  type WorkdayDetailResponse,
} from './workdayDescriptions';

const ORACLE = 'ats-oracle-acme.fa.ocs.oraclecloud.com/CX_1';
const X5 = 'src-fh-x5';

function vacancy(sourceId: string, n: number, url: string): UnifiedVacancy {
  const id = `${sourceId}:${n}`;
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
      sourceId,
      sourceUrl: url,
      observedAt: '2026-12-22T00:00:00Z',
    },
    publishedAt: '2026-12-21T00:00:00Z',
    status: 'active',
  };
}

const oracleRow = (n: number) =>
  vacancy(
    ORACLE,
    n,
    `https://acme.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/${n}`,
  );
const x5Row = (n: number) =>
  vacancy(X5, n, `https://rabota.x5.ru/vacancies/5d4148a3c68db40007f5a09${n}`);

class Pool implements WorkdayDescriptionPool {
  readonly merged: string[] = [];
  constructor(private readonly rows: Map<string, UnifiedVacancy[]>) {}
  loadVacanciesWithoutFullText(sourceId: string, limit: number, excludeIds: readonly string[]) {
    return (this.rows.get(sourceId) ?? [])
      .filter((row) => !excludeIds.includes(row.id) && !this.merged.includes(row.id))
      .slice(0, limit);
  }
  mergeSourceSlice(_sourceId: string, vacancies: readonly UnifiedVacancy[]) {
    this.merged.push(...vacancies.map((row) => row.id));
  }
  markExpired() {
    return 0;
  }
}

const oracleText: WorkdayDetailResponse = {
  status: 200,
  payload: { items: [{ ExternalDescriptionStr: '<p>Operate the plant line every day.</p>' }] },
};
const empty: WorkdayDetailResponse = {
  status: 200,
  payload: { items: [{ ExternalDescriptionStr: '' }] },
};

describe('B891: медленное семейство не держит такт', () => {
  it('пока src-fh ждёт ответ, следующий такт спрашивает Oracle и не спрашивает занятый источник', async () => {
    let clock = 0;
    let release: (value: WorkdayDetailResponse) => void = () => undefined;
    const asked: string[] = [];
    const oracle = [oracleRow(1)];
    const backfill = new WorkdayDescriptionBackfill({
      pool: new Pool(
        new Map([
          [ORACLE, oracle],
          [X5, [x5Row(1), x5Row(2)]],
        ]),
      ),
      sourceIds: () => [X5, ORACLE],
      now: () => clock,
      random: () => 0,
      fetchDetail: (url) => {
        asked.push(url.includes('x5') ? 'x5' : 'oracle');
        if (!url.includes('x5')) return Promise.resolve(oracleText);
        return new Promise((resolve) => {
          release = resolve;
        });
      },
    });

    const slow = backfill.step();
    await new Promise((resolve) => setTimeout(resolve, 20));
    oracle.push(oracleRow(2));
    clock = 60_000;
    const fast = await backfill.step();
    expect(fast).toMatchObject({ requested: 1, loaded: 1 });
    expect([...asked].sort()).toEqual(['oracle', 'oracle', 'x5']);
    release({ status: 500 });
    expect(await slow).toMatchObject({ requested: 2, loaded: 1, failed: 1 });
  });

  it('отказы такта не смешиваются с отказами соседнего, идущего одновременно', async () => {
    let clock = 0;
    let release: (value: WorkdayDetailResponse) => void = () => undefined;
    const oracle = [oracleRow(1)];
    const backfill = new WorkdayDescriptionBackfill({
      pool: new Pool(
        new Map([
          [ORACLE, oracle],
          [X5, [x5Row(1)]],
        ]),
      ),
      sourceIds: () => [X5, ORACLE],
      now: () => clock,
      random: () => 0,
      fetchDetail: (url) => {
        if (!url.includes('x5')) return Promise.resolve(clock === 0 ? oracleText : empty);
        return new Promise((resolve) => {
          release = resolve;
        });
      },
    });
    const slow = backfill.step();
    await new Promise((resolve) => setTimeout(resolve, 20));
    oracle.push(oracleRow(2));
    clock = 60_000;
    const fast = await backfill.step();
    release({ status: 500 });
    expect(fast.failedBy).toEqual({ 'ats-oracle': { no_text: 1 } });
    expect((await slow).failedBy).toEqual({ 'src-fh': { http_5xx: 1 } });
  });
});

describe('B891: ответ без текста не переспрашивается зря', () => {
  it('одна карточка без текста — один запрос, площадка с пятью подряд уходит на часы', async () => {
    let clock = 0;
    const asked: string[] = [];
    const rows = [1, 2, 3, 4, 5, 6, 7].map(x5Row);
    const backfill = new WorkdayDescriptionBackfill({
      pool: new Pool(new Map([[X5, rows]])),
      sourceIds: () => [X5],
      now: () => clock,
      random: () => 0,
      fetchDetail: (url) => {
        asked.push(url.slice(-1));
        return Promise.resolve(empty);
      },
    });
    for (let index = 0; index < 7; index += 1) {
      await backfill.step();
      clock += 60_000;
    }
    expect(asked).toEqual(['1', '2', '3', '4', '5']);
    clock += 5 * 60 * 60_000;
    await backfill.step();
    expect(asked).toHaveLength(5);
    clock += 2 * 60 * 60_000;
    await backfill.step();
    clock += 60_000;
    await backfill.step();
    // После паузы одна проба; снова пусто — снова пауза.
    expect(asked).toEqual(['1', '2', '3', '4', '5', '6']);
  });
});

describe('B891: карточка X5 с 24-значным номером', () => {
  it('адрес строится и для номера вида 5d4148a3c68db40007f5a091', () => {
    const url = 'https://rabota.x5.ru/vacancies/5d4148a3c68db40007f5a091';
    expect(detailTextSourceFor(X5)?.detailUrl(X5, { url })).toBe(
      'https://rabota.x5.ru/vacancy/api/v1/public/vacancies/5d4148a3c68db40007f5a091',
    );
  });
});
