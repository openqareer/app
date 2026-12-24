import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createDetailFetch, type WorkdayDetailResponse } from './detailFetch';
import { HostPace } from './textLanes';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const HOUR = 60 * 60_000;
const oracle = (n: number) => `ats-oracle-h${n}.fa.ocs.oraclecloud.com/CX_1`;
const freehireOracle = (n: number) => `src-fh-oracle-h${n}-fa-ocs-oraclecloud-com-cx-1`;
const bamboo = (n: number) => `ats-bamboohr-b${n}`;
const workday = (n: number) => `ats-workday-t${n}`;
const range = (count: number, make: (n: number) => string) =>
  Array.from({ length: count }, (_, index) => make(index + 1));

function urlOf(sourceId: string, node: string): string {
  const name = sourceId.split('-').slice(2).join('-');
  if (sourceId.startsWith('ats-oracle-'))
    return `https://${name.split('/')[0]}/hcmUI/CandidateExperience/en/sites/CX_1/job/1`;
  if (sourceId.startsWith('src-fh-oracle-'))
    return `https://${/h\d+/.exec(sourceId)![0]}.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/1`;
  if (sourceId.startsWith('ats-bamboohr-')) return `https://${name}.bamboohr.com/careers/1`;
  return `https://${name}.${node}.myworkdayjobs.com/ext/job/Oslo/Clerk_R1`;
}

interface Asked {
  readonly url: string;
  readonly answer: (response: WorkdayDetailResponse) => void;
}

/** Каждая доска всегда держит в очереди одну карточку; ответ даёт тест. */
function harness(
  boards: readonly string[],
  nodeOf: (sourceId: string) => string = () => 'wd1',
  random: () => number = () => 0,
) {
  let clock = 0;
  const asked: Asked[] = [];
  const reports: Array<Awaited<ReturnType<WorkdayDescriptionBackfill['step']>>> = [];
  const backfill = new WorkdayDescriptionBackfill({
    pool: {
      loadVacanciesWithoutFullText: (sourceId) => [
        {
          id: `${sourceId}:1`,
          title: 'Clerk',
          company: 'Acme',
          description: '',
          requiredSkills: [],
          url: urlOf(sourceId, nodeOf(sourceId)),
        } as unknown as UnifiedVacancy,
      ],
      mergeSourceSlice: () => undefined,
      markExpired: () => 0,
    },
    sourceIds: () => boards,
    boardUrl: (sourceId) => urlOf(sourceId, nodeOf(sourceId)),
    now: () => clock,
    random,
    maxAttempts: 99,
    maxInFlight: 8,
    fetchDetail: (url) => new Promise((answer) => asked.push({ url, answer })),
  });
  // Обороты цикла, а не миллисекунды: на занятой машине такт иначе не успевает.
  const settle = async () => {
    for (let turn = 0; turn < 50; turn += 1) await new Promise((resolve) => setImmediate(resolve));
  };
  const step = async (afterMs = 0) => {
    // Ответы, данные тестом, доходят раньше следующего такта.
    await settle();
    clock += afterMs;
    void backfill.step().then((report) => reports.push(report));
    await settle();
  };
  const count = (part: string) => asked.filter(({ url }) => url.includes(part)).length;
  return { asked, reports, step, settle, count };
}

describe('B886: места в работе делятся между площадками', () => {
  it('тысячи неспрошенных досок одной площадки не оставляют Oracle без места', async () => {
    const lanes = harness([...range(40, bamboo), ...range(40, oracle)]);
    for (let tick = 0; tick < 4; tick += 1) await lanes.step(10_000);
    expect(lanes.asked).toHaveLength(8);
    // Место Oracle приносит до 50 текстов, место одиночной карточки один.
    expect(lanes.count('oraclecloud')).toBe(6);
    expect(lanes.count('bamboohr')).toBe(2);
  });

  it('освободившееся место получает площадка, у которой в работе меньше всего', async () => {
    const lanes = harness([...range(40, bamboo), ...range(40, oracle)]);
    for (let tick = 0; tick < 4; tick += 1) await lanes.step(10_000);
    const slow = lanes.asked.filter(({ url }) => url.includes('oraclecloud'));
    for (const { answer } of slow.slice(0, 2)) answer({ status: 500 });
    await lanes.step(10_000);
    expect(lanes.asked).toHaveLength(10);
    expect(lanes.count('oraclecloud')).toBe(8);
  });
});

describe('B886: первый круг после перезапуска', () => {
  // Служба перезапускается каждые 7–10 минут и за это время доходит до полутора сотен досок.
  const boards = [...range(40, freehireOracle), ...range(360, (n) => oracle(n + 100))];
  const firstBoards = async (seed: number) => {
    let state = seed;
    const random = () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
    const lanes = harness(boards, undefined, random);
    await lanes.step();
    return lanes.asked.map(({ url }) => Number(/h(\d+)/.exec(url)![1]));
  };

  it('доски в начале списка не занимают места всякий раз', async () => {
    const starts = await Promise.all([7, 77, 777].map(firstBoards));
    expect(starts.map((asked) => asked.length)).toEqual([5, 5, 5]);
    expect(new Set(starts.flat()).size).toBeGreaterThan(12);
    expect(starts.flat().filter((n) => n <= 40).length).toBeLessThan(5);
  });
});

describe('B886: доли мест', () => {
  it('Oracle с тремя свободными хостами берёт три места, пока ждут десять одиночных площадок', async () => {
    const single = [
      bamboo(1),
      'ats-paylocity-p1',
      'ats-paycom-p1',
      'ats-breezy-b1',
      'ats-coveto-c1',
      'ats-taleo-t1.taleo.net/2',
      'ats-hireclick-h1',
      workday(1),
      'ats-join-j1',
      'ats-smartrecruiters-s1',
    ];
    const lanes = harness([...single, ...range(3, oracle)]);
    await lanes.step();
    for (const { answer } of lanes.asked) answer({ status: 500 });
    await lanes.settle();
    const { given } = lanes.reports[0]!.lanes!;
    expect(given['ats-oracle']).toBe(3);
    // Мест восемь: остальные пять достались пяти разным площадкам.
    expect(Object.values(given).sort()).toEqual([1, 1, 1, 1, 1, 3]);
  });
});

describe('B886: медленная площадка', () => {
  it('восемь медленных досок одной площадки не лишают места остальных', async () => {
    const boards = range(40, oracle);
    const lanes = harness(boards);
    for (let tick = 0; tick < 4; tick += 1) await lanes.step(10_000);
    // Работа есть только у Oracle, но два места он не занимает.
    expect(lanes.asked).toHaveLength(6);
    boards.push(bamboo(1), bamboo(2));
    await lanes.step(10_000);
    expect(lanes.count('bamboohr')).toBe(2);
  });

  it('журнал такта называет занятые места и кому достались новые', async () => {
    const boards = range(40, oracle);
    const lanes = harness(boards);
    for (let tick = 0; tick < 2; tick += 1) await lanes.step(10_000);
    boards.push(bamboo(1), bamboo(2));
    await lanes.step(10_000);
    for (const { answer } of lanes.asked) answer({ status: 500 });
    await lanes.settle();
    expect(lanes.reports.map((report) => report.lanes)).toEqual([
      { max: 8, busy: {}, given: { 'ats-oracle': 5 }, priority: 0 },
      { max: 8, busy: { 'ats-oracle': 5 }, given: { 'ats-oracle': 1 }, priority: 0 },
      { max: 8, busy: { 'ats-oracle': 6 }, given: { 'ats-bamboohr': 2 }, priority: 0 },
    ]);
  });
});

describe('B886: доски Oracle из двух списков', () => {
  it('сотни досок src-fh-oracle стоят в общем счёте Oracle и оставляют места остальным', async () => {
    const boards = range(200, freehireOracle);
    const lanes = harness(boards);
    for (let tick = 0; tick < 4; tick += 1) await lanes.step(10_000);
    expect(lanes.count('oraclecloud')).toBe(6);
    boards.push(bamboo(1), bamboo(2));
    await lanes.step(10_000);
    expect(lanes.count('bamboohr')).toBe(2);
  });

  it('одна площадка в двух списках получает один запрос за раз', async () => {
    const lanes = harness([oracle(1), freehireOracle(1), freehireOracle(2)]);
    for (let tick = 0; tick < 3; tick += 1) await lanes.step(60_000);
    expect(lanes.count('//h1.')).toBe(1);
    expect(lanes.count('//h2.')).toBe(1);
  });
});

describe('B886: пауза хоста', () => {
  it('после долгой череды отказов пауза возвращается к обычной за шесть удач', () => {
    const pace = new HostPace();
    const refuse = () => pace.refused('wd1', 0, 15 * 60_000, false);
    const pauses = Array.from({ length: 30 }, refuse);
    expect(pauses.slice(0, 6).map((ms) => ms / 60_000)).toEqual([15, 30, 60, 120, 240, 360]);
    expect(pauses.at(-1)).toBe(6 * HOUR);
    for (let success = 0; success < 6; success += 1) pace.answered('wd1');
    expect(refuse()).toBe(15 * 60_000);
  });
});

describe('B886: доски Workday делят узел', () => {
  const nodeOf = (sourceId: string) => (Number(sourceId.slice(-1)) <= 3 ? 'wd1' : 'wd12');

  it('на узел идёт один запрос, соседние узлы друг друга не ждут', async () => {
    const lanes = harness(range(6, workday), nodeOf);
    await lanes.step();
    await lanes.step(60_000);
    expect(lanes.count('.wd1.')).toBe(1);
    expect(lanes.count('.wd12.')).toBe(1);
  });

  it('после 429 ждут все доски узла, другой узел читается дальше', async () => {
    const lanes = harness(range(6, workday), nodeOf);
    await lanes.step();
    for (const { url, answer } of lanes.asked)
      answer({ status: url.includes('.wd1.') ? 429 : 500 });
    await lanes.step(60_000);
    expect(lanes.count('.wd1.')).toBe(1);
    expect(lanes.count('.wd12.')).toBe(2);
    await lanes.step(15 * 60_000);
    expect(lanes.count('.wd1.')).toBe(2);
  });

  it('доска на паузе после 429 места не занимает', async () => {
    const lanes = harness([workday(1), workday(2)]);
    await lanes.step();
    lanes.asked[0]!.answer({ status: 429 });
    await lanes.step(60_000);
    expect(lanes.reports.at(-1)?.lanes).toEqual({ max: 8, busy: {}, given: {}, priority: 0 });
  });

  it('пауза узла удваивается при повторных 429 и спадает после удачи', async () => {
    // Текст прочитанной карточки берётся из памяти, поэтому каждой доске достаётся один запрос.
    const lanes = harness(range(6, workday));
    const minute = 60_000;
    /** Отвечает на последний запрос и ищет, через сколько минут узел спросят снова. */
    const waitAfter = async (response: WorkdayDetailResponse, minutes: number) => {
      const before = lanes.asked.length;
      lanes.asked.at(-1)!.answer(response);
      await lanes.step((minutes - 1) * minute);
      expect(lanes.asked).toHaveLength(before);
      await lanes.step(minute);
      expect(lanes.asked).toHaveLength(before + 1);
    };
    await lanes.step();
    await waitAfter({ status: 429 }, 15);
    await waitAfter({ status: 429 }, 30);
    await waitAfter({ status: 429 }, 60);
    const text = { jobPostingInfo: { jobDescription: '<p>Run the front desk.</p>' } };
    lanes.asked.at(-1)!.answer({ status: 200, payload: text });
    await lanes.step(minute);
    await waitAfter({ status: 429 }, 60);
  });

  it('проверка «вы не бот» закрывает узел на 6 часов и видна в журнале', async () => {
    const lanes = harness([workday(1), workday(2)]);
    await lanes.step();
    lanes.asked[0]!.answer({ status: 429, challenged: true });
    await lanes.step(5 * HOUR);
    expect(lanes.asked).toHaveLength(1);
    expect(lanes.reports.find((report) => report.throttled > 0)).toMatchObject({
      throttled: 1,
      failed: 0,
      failedBy: { 'ats-workday': { challenge: 1 } },
    });
    await lanes.step(HOUR);
    expect(lanes.asked).toHaveLength(2);
  });
});

describe('B886: ответ с проверкой Cloudflare', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [{ 'cf-mitigated': 'challenge' }, { status: 429, challenged: true }],
    [{}, { status: 429 }],
  ])('заголовки %j', async (headers, expected) => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('<html>', { status: 429, headers })));
    expect(await createDetailFetch()('https://a.wd1.myworkdayjobs.com/x', 'json')).toEqual(
      expected,
    );
  });
});
