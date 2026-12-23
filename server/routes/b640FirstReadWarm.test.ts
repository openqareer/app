import { afterEach, describe, expect, it } from 'vitest';
import { MatchedPoolPrecompute } from '../vacancies/matchedPoolPrecompute';
import { createB640Harness, poolItem, type PoolRow } from '../testHelpers/b640VacancyHarness';

const URL_LIST = '/api/v1/candidate/b640/matched-vacancies';
const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
});

const ROWS: PoolRow[] = Array.from({ length: 12 }, (_, index) => ({
  id: `cluster-${index}`,
  title: 'Инженер данных',
  company: `Компания ${index}`,
  location: 'Москва',
}));

async function freshProcess(relocationHelpOnly: boolean) {
  const logLines: string[] = [];
  const harness = await createB640Harness({
    pool: () => ROWS.map(poolItem),
    logLines,
    precompute: ({ candidateStore, engine }) =>
      new MatchedPoolPrecompute({ candidateStore, engine: engine as never, pauseMs: 0 }),
  });
  closers.push(harness.close);
  const candidateId = harness.candidateIds['flagged.test'];
  if (relocationHelpOnly) {
    harness.candidates.decisionProfileRepo.put(
      candidateId,
      { citizenship: [], languages: [], workFormats: [], relocationHelpOnly: true },
      new Date().toISOString(),
    );
  }
  const served = () =>
    logLines
      .map((line) => JSON.parse(line) as Record<string, unknown>)
      .filter((line) => line.msg === 'b640-matched-timing')
      .map((line) => line.served);
  return { harness, candidateId, served };
}

describe('B702: the first read of the screen is warmed with the address the screen sends', () => {
  for (const relocationHelpOnly of [false, true]) {
    it(`a new process, nobody opened anything: warm, then the screen's own request is served fresh, builds nothing (relocationHelpOnly ${relocationHelpOnly})`, async () => {
      const { harness, candidateId, served } = await freshProcess(relocationHelpOnly);
      harness.matchedPoolPrecompute?.prioritizeCampaign(candidateId);
      await harness.matchedPoolPrecompute?.run();
      const readsAfterWarm = harness.poolReads();

      const response = await harness.get(
        `${URL_LIST}?roles=campaign&relocationHelp=1&tz=Europe/Moscow`,
        'flagged.test',
      );

      expect(response.statusCode).toBe(200);
      expect(served().at(-1)).toBe('fresh');
      expect(harness.poolReads()).toBe(readsAfterWarm);
    });
  }
});
