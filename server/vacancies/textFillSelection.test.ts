import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { WorkdayDetailResponse } from './detailFetch';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const board = (n: number) => `ats-oracle-h${n}.fa.ocs.oraclecloud.com/CX_1`;
const BOARDS = Array.from({ length: 6 }, (_, index) => board(index + 1));

const row = (sourceId: string): UnifiedVacancy =>
  ({
    id: `${sourceId}:1`,
    title: 'Operator',
    company: 'Acme',
    description: '',
    requiredSkills: [],
    url: `https://${sourceId.slice('ats-oracle-'.length).split('/')[0]}/hcmUI/CandidateExperience/en/sites/CX_1/job/1`,
  }) as unknown as UnifiedVacancy;

function harness(options: { needing?: ReadonlySet<string>; maxInFlight?: number }) {
  const looked: string[] = [];
  const answers: Array<(response: WorkdayDetailResponse) => void> = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId) => {
        looked.push(sourceId);
        return [row(sourceId)];
      },
      mergeSourceSlice: () => undefined,
      markExpired: () => 0,
      ...(options.needing ? { sourcesNeedingText: () => options.needing! } : {}),
    },
    sourceIds: () => BOARDS,
    random: () => 0,
    familyPerTick: 4,
    ...(options.maxInFlight ? { maxInFlight: options.maxInFlight } : {}),
    fetchDetail: () => new Promise((resolve) => answers.push(resolve)),
  });
  return { looked, answers, backfill };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

/** Доски одного хоста; запрос сразу получает 500, карточка остаётся в очереди. */
function smartRecruiters(options: { priority?: readonly string[]; massFill?: boolean } = {}) {
  let clock = 0;
  const looked: string[] = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId) => {
        const name = sourceId.slice(-1);
        looked.push(name);
        const url = `https://jobs.smartrecruiters.com/${name}/1`;
        return [{ ...row(BOARDS[0]!), id: `${sourceId}:1`, url }];
      },
      mergeSourceSlice: () => undefined,
      markExpired: () => 0,
      sourcesWithPriority: () => options.priority ?? [],
    },
    sourceIds: () => ['A', 'B', 'C'].map((name) => `ats-smartrecruiters-${name}`),
    now: () => clock,
    random: () => 0,
    maxAttempts: 99,
    maxInFlight: 8,
    massFill: () => options.massFill ?? true,
    fetchDetail: () => Promise.resolve({ status: 500 }),
  });
  const step = async () => {
    await backfill.step();
    clock += 60_000;
  };
  return { looked, step };
}

describe('B886: выбор досок для дочитки', () => {
  it('доски общего хоста чередуются, открытая человеком карточка — первой', async () => {
    const even = smartRecruiters();
    for (let tick = 0; tick < 4; tick += 1) await even.step();
    expect(even.looked).toEqual(['A', 'B', 'C', 'A']);
    const opened = smartRecruiters({ priority: ['ats-smartrecruiters-C'] });
    await opened.step();
    expect(opened.looked).toEqual(['C']);
  });

  it('выключенный массовый проход не останавливает площадки вне семейств', async () => {
    const { looked, step } = smartRecruiters({ massFill: false });
    await step();
    expect(looked).toEqual(['A']);
  });

  it('сразу после запуска берутся только доски с записями в очереди', async () => {
    const needing = new Set([BOARDS[4]!, BOARDS[5]!]);
    const { looked, backfill } = harness({ needing });
    void backfill.step();
    await settle();
    expect(looked).toEqual([BOARDS[4], BOARDS[5]]);
  });

  it('в работе не больше предела: пока ответы не записаны, новых запросов нет', async () => {
    const { looked, answers, backfill } = harness({ maxInFlight: 3 });
    void backfill.step();
    await settle();
    void backfill.step();
    await settle();
    expect(looked).toHaveLength(3);
    answers[0]!({ status: 500 });
    await settle();
    void backfill.step();
    await settle();
    expect(looked).toHaveLength(4);
  });

  it('доски SmartRecruiters делят один хост: одна в работе, после 429 ждут все', async () => {
    let clock = 0;
    const ids = ['A', 'B', 'C'].map((name) => `ats-smartrecruiters-${name}`);
    const asked: string[] = [];
    const answers: Array<(response: WorkdayDetailResponse) => void> = [];
    const backfill = new WorkdayDescriptionBackfill({
      pool: {
        loadVacanciesWithoutFullText: (sourceId) => [
          {
            ...row(BOARDS[0]!),
            id: `${sourceId}:1`,
            url: `https://jobs.smartrecruiters.com/${sourceId.slice('ats-smartrecruiters-'.length)}/1`,
          },
        ],
        mergeSourceSlice: () => undefined,
        markExpired: () => 0,
      },
      sourceIds: () => ids,
      now: () => clock,
      random: () => 0,
      maxInFlight: 8,
      fetchDetail: (url) => {
        asked.push(url);
        return new Promise((resolve) => answers.push(resolve));
      },
    });
    void backfill.step();
    await settle();
    clock += 60_000;
    void backfill.step();
    await settle();
    expect(asked).toHaveLength(1);
    answers[0]!({ status: 429 });
    await settle();
    clock += 60_000;
    void backfill.step();
    await settle();
    expect(asked).toHaveLength(1);
    clock += 15 * 60_000;
    void backfill.step();
    await settle();
    expect(asked).toHaveLength(2);
  });
});
