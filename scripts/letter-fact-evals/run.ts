import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { letterFactInput } from '../../server/domain/letterFactCheck';
import { createBulkLlmRuntime } from '../../server/providers/bulkLlmRuntime';
import { createLetterFactChecker } from '../../server/providers/letterFactChecker';
import { readOpenRouterKey } from '../coach-evals/liveClients';
import { FRESH_BROKEN, FRESH_LETTERS } from './fresh';
import { HELD_BROKEN, HELD_LETTERS } from './heldOut';
import { MEASURE_BROKEN } from './measure';
import { SILENT_BROKEN } from './silent';
import { BROKEN, LETTERS, type BrokenLetter, type Letter } from './letters';
import { writtenLetters } from './written';

/** B1012: живой замер сверки письма. Тот же канал и журнал расхода, что на проде, но своя временная база. */
const PARALLEL = 4;
const NOW = new Date('2026-12-31T00:00:00Z');

const runtime = createBulkLlmRuntime({
  databasePath: path.join(mkdtempSync(path.join(tmpdir(), 'letter-facts-')), 'spend.db'),
  env: {
    OPENQAREER_BULK_LLM_ENABLED: 'true',
    OPENQAREER_OPENROUTER_API_KEY: readOpenRouterKey(),
    OPENQAREER_BULK_LLM_RUN_USD: '1',
    OPENQAREER_BULK_LLM_DAY_USD: '1',
    OPENQAREER_BULK_LLM_MONTH_USD: '1',
    OPENQAREER_BULK_LLM_REQUEST_USD: '0.01',
  },
  vertex: null,
  onEvent: ({ reason }) => console.error(reason),
});
const check = createLetterFactChecker(runtime.client, (error) => console.error(String(error)));

async function each<T extends Letter>(letters: readonly T[]) {
  const results: { letter: T; missing: readonly string[] | null; later: boolean }[] = [];
  const queue = [...letters];
  const work = async () => {
    for (let letter = queue.shift(); letter; letter = queue.shift()) {
      const verdict = await check(letterFactInput(letter.profile, letter.text, { now: NOW }));
      results.push({ letter, missing: verdict.kind === 'missing' ? verdict.phrases : verdict.kind === 'true' ? [] : null, later: verdict.kind === 'later' });
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, work));
  const answered = results.filter(({ later }) => !later);
  if (answered.length < results.length) console.log('канал не ответил', results.length - answered.length);
  return answered;
}

const repeats = Number(process.argv[2] ?? 1);
const SETS = {
  own: async () => [LETTERS, BROKEN] as const,
  held: async () => [HELD_LETTERS, HELD_BROKEN] as const,
  fresh: async () => [FRESH_LETTERS, FRESH_BROKEN] as const,
  silent: async () => [[], SILENT_BROKEN] as const,
  measure: async () => [[], MEASURE_BROKEN] as const,
  written: async () => [await writtenLetters(), []] as const,
};
const [letters, broken] = await SETS[(process.argv[3] ?? 'own') as keyof typeof SETS]();
const good = await each(Array.from({ length: repeats }, () => letters).flat());
const bad = await each<BrokenLetter>(Array.from({ length: repeats }, () => broken).flat());
const stopped = good.filter(({ missing }) => missing?.length !== 0);
const missed = bad.filter(({ missing }) => missing?.length === 0);
for (const { letter, missing } of stopped) console.log('остановлено', letter.id, missing);
if (process.argv[4] === 'show') for (const { letter } of stopped) console.log(`--- ${letter.id}\n${letter.text}`);
for (const { letter } of missed) console.log('ПРОПУСК', letter.id, letter.kind, letter.wrong);
for (const kind of ['position', 'company', 'term', 'number'] as const) {
  for (const language of ['ru', 'en'] as const) {
    const all = bad.filter(({ letter }) => letter.kind === kind && letter.language === language);
    const caught = all.filter(({ missing }) => missing?.length !== 0);
    console.log(kind, language, `${caught.length}/${all.length}`, 'без ответа', all.filter(({ missing }) => missing === null).length);
  }
}
console.log('ложных остановок', stopped.length, 'из', good.length);
console.log(
  runtime.ledger.db
    .prepare('SELECT model, status, COUNT(*) AS calls, SUM(cost) AS cost, AVG(prompt_tokens) AS input, AVG(completion_tokens) AS output FROM bulk_llm_spend GROUP BY model, status')
    .all(),
  'цена письма $',
  Number((runtime.ledger.db.prepare('SELECT SUM(cost) AS cost FROM bulk_llm_spend').get() as { cost: number }).cost) / (good.length + bad.length),
);
runtime.close();
