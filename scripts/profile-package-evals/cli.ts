import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { buildPackageRequest } from '../../server/domain/profilePackageRequest';
import { buildProfilePackageComposer } from '../../server/providers/profilePackageComposer';
import { readOpenRouterKey } from '../coach-evals/liveClients';
import { scoreStory } from './score';
import { DISPUTE_STORIES } from './disputeStories';
import { MIXED_STORIES } from './mixedStories';
import { REQUEST_STORIES } from './requestStories';
import { STORIES, type StoryCase } from './stories';

/**
 * Рассказы на настоящей модели: `npm run profile-package:eval -- [--id nurse] [--repeats 3] [--print]`.
 * `--file путь.json` берёт свой рассказ в том же виде, что в stories.ts, и только печатает пакет.
 */
const { values } = parseArgs({
  options: {
    id: { type: 'string' },
    model: { type: 'string' },
    file: { type: 'string' },
    repeats: { type: 'string', default: '1' },
    print: { type: 'boolean', default: false },
  },
});

const cases: readonly StoryCase[] = values.file
  ? [JSON.parse(readFileSync(values.file, 'utf8')) as StoryCase]
  : [...STORIES, ...MIXED_STORIES, ...REQUEST_STORIES, ...DISPUTE_STORIES].filter(
      ({ id }) => !values.id || id.startsWith(values.id),
    );
const composer = buildProfilePackageComposer({
  providerCredentials: { openrouter: readOpenRouterKey() },
  ...(values.model ? { onlyModel: values.model } : {}),
  onStageFailure: (model, error) =>
    process.stderr.write(
      `  ступень ${model}: ${error instanceof Error ? error.message : 'сбой'}\n`,
    ),
});
if (!composer) throw new Error('нет ключа модели');

async function runOne(story: StoryCase, attempt: number) {
  const started = Date.now();
  const request = buildPackageRequest({
    draft: story.draft,
    memory: story.memory,
    story: story.story,
    ...(story.question ? { question: story.question } : {}),
    today: '2026-12-23',
  });
  const composed = await composer!.compose(request);
  const problems = composed ? scoreStory(story, composed.content) : ['нет ответа'];
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  const lines = composed?.content.lines ?? [];
  const head = `${problems.length === 0 ? 'ДА ' : 'НЕТ'} ${story.id} #${attempt} ${composed?.model ?? '-'} строк ${lines.length}, отброшено ${composed?.refused ?? 0}, вызовов ${composed?.calls ?? 0}, ${seconds} с, $${(composed?.costUsd ?? 0).toFixed(5)}`;
  const body = values.print
    ? lines.map(
        (line) =>
          `    [${line.kind}] ${line.group ? `${line.group}: ` : ''}${line.text}${line.fields ? ` ${JSON.stringify(line.fields)}` : ''}${line.previous ? `\n        было: ${line.previous.slice(0, 160)}` : ''}`,
      )
    : [];
  process.stdout.write(
    `${[head, ...(composed?.content.clarify ? [`    ? ${composed.content.clarify}`] : []), ...(composed?.content.undone ?? []).map(({ text }) => `    не внесено: ${text}`), ...problems.map((problem) => `    ! ${problem}`), ...body].join('\n')}\n`,
  );
  return { passed: problems.length === 0, cost: composed?.costUsd ?? 0 };
}

const repeats = Number(values.repeats);
const jobs = cases.flatMap((story) =>
  Array.from({ length: repeats }, (_, index) => runOne(story, index + 1)),
);
const results = await Promise.all(jobs);
const cost = results.reduce((sum, item) => sum + item.cost, 0);
process.stdout.write(
  `Верно ${results.filter((item) => item.passed).length} из ${results.length}, средняя цена $${(cost / results.length).toFixed(5)}\n`,
);
