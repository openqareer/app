import { afterEach, describe, expect, it } from 'vitest';
import { createB640Harness, poolItem } from '../testHelpers/b640VacancyHarness';
import { listYieldWaitMs } from './b640ListBuild';

const URL_LIST = '/api/v1/candidate/b640/matched-vacancies';
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
});

interface ListAnswer {
  readonly data: readonly unknown[];
  readonly meta: { readonly building?: boolean; readonly total: number };
}

/** Прод 23.12 15:13 МСК: снимок готов за 2,7 с, а список поверх него собирался ещё до 14 с. */
describe('долгая сборка списка отвечает «собираем» (B939, B940)', () => {
  it('экран не ждёт сборку до конца, повтор её не удваивает и получает строки', async () => {
    const logLines: string[] = [];
    const release: Array<() => void> = [];
    const harness = await createB640Harness({
      pool: () => [poolItem({ id: 'cluster-1', title: 'Инженер данных', company: 'Альфа' })],
      logLines,
      engine: {
        closedSelectionAsync: async () => {
          await new Promise<void>((resolve) => release.push(resolve));
          return new Set<string>();
        },
      },
    });
    closers.push(harness.close);
    const ask = async () => (await harness.get(URL_LIST, 'flagged.test')).json() as ListAnswer;

    const first = await ask();
    expect(first.data).toEqual([]);
    expect(first.meta.building).toBe(true);

    const retry = ask();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(release).toHaveLength(1);
    release.forEach((finish) => finish());
    const answer = await retry;
    expect(answer.meta.building).toBeUndefined();
    expect(answer.data).toHaveLength(1);

    const building = logLines
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .filter((line) => line.msg === 'b640-matched-building');
    expect(building).toMatchObject([{ step: 'list', builds: { running: 0, waiting: 0 } }]);
  }, 15_000);
});

describe('listYieldWaitMs: ожидание между порциями отдельно от работы', () => {
  it('фазы подготовки в список не входят', () => {
    const list = { listMs: 1_000, phasesMs: { prepareRolesWall: 700, finish: 150, filters: 50 } };
    expect(listYieldWaitMs(list)).toBe(800);
  });

  it('не бывает отрицательным', () => {
    expect(listYieldWaitMs({ listMs: 10, phasesMs: { finish: 10.4 } })).toBe(0);
  });
});
