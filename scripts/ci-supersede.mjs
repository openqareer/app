#!/usr/bin/env node
// Очередь слияния при перестройке группы не отменяет прогон прежней: он доезжает впустую и
// занимает раннеры, а при том же имени ветки новый прогон ещё и ждёт за ним (14.12: 48 мин).
//   node scripts/ci-supersede.mjs   (список прогонов на stdin; печатает id лишних)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const QUEUE_BRANCH = /^(?:refs\/heads\/)?(gh-readonly-queue\/.+\/pr-\d+-)[0-9a-f]+$/;

/**
 * self: { id, ref }; runs: [{ id, head_branch, status }].
 * Лишние — незавершённые прогоны того же PR в очереди, запущенные раньше этого.
 */
export function supersededRuns(self, runs) {
  const prefix = QUEUE_BRANCH.exec(self.ref)?.[1];
  if (!prefix) return [];
  return runs
    .filter(
      (run) =>
        run.id < self.id &&
        run.status !== 'completed' &&
        QUEUE_BRANCH.exec(run.head_branch)?.[1] === prefix,
    )
    .map((run) => run.id);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const runs = JSON.parse(readFileSync(0, 'utf8'));
  const self = { id: Number(process.env.GITHUB_RUN_ID), ref: process.env.GITHUB_REF };
  for (const id of supersededRuns(self, runs)) console.log(id);
}
