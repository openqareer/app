#!/usr/bin/env node
// B851: «стоп-линия». Красный CI на main после слияния: задача main-red открыта, merge-ready снят
// со всех PR, батчер не берёт группы, пока main не позеленеет (одно падение иначе разносится по
// десятку PR). Зелёный прогон main закрывает задачу. Решение — чистая функция, действия — в
// .github/workflows/main-stopline.yml.
//   node scripts/main-stopline.mjs   (JSON {run, openIssue} на stdin; печатает open | close | none)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const STOPLINE_LABEL = 'main-red';

/**
 * run: { event, head_branch, conclusion, status }; openIssue: номер открытой задачи или null.
 * Считаются прогоны main после слияния (push) и полные прогоны батчера (workflow_dispatch на main);
 * прогоны PR и отменённые стоп-линию не двигают.
 */
export function stoplineAction(run, openIssue) {
  if (run.head_branch !== 'main') return 'none';
  if (run.event !== 'push' && run.event !== 'workflow_dispatch') return 'none';
  if (run.conclusion === 'failure') return openIssue ? 'none' : 'open';
  if (run.conclusion === 'success') return openIssue ? 'close' : 'none';
  return 'none';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { run, openIssue } = JSON.parse(readFileSync(0, 'utf8'));
  console.log(stoplineAction(run, openIssue ?? null));
}
