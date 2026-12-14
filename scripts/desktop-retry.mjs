#!/usr/bin/env node
// B851: macOS-раннер не выдан («due to capacity») — job отменён без единого шага, выпуск не
// публикуется. Тогда «Desktop release» запускает себя заново (workflow_dispatch: единственное,
// что GITHUB_TOKEN может запустить; события workflow_run для таких запусков нет).
//   node scripts/desktop-retry.mjs   (JSON {attempt, newerRuns, jobs} на stdin; «retry …» или «skip …»)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const MAX_RETRIES = 2;

const STEP_RAN = new Set(['success', 'failure', 'cancelled']);
const noRunner = (job) =>
  job.conclusion === 'cancelled' && !(job.steps ?? []).some((s) => STEP_RAN.has(s.conclusion));

/**
 * attempt — сколько повторов уже было; newerRuns — запуски выпуска новее этого (повтор вытеснил
 * бы ожидающий более новый); jobs: [{ name, conclusion, steps }] текущего запуска.
 */
export function decideRetry({ attempt, newerRuns, jobs }) {
  if (attempt >= MAX_RETRIES) return { retry: false, reason: 'повторы исчерпаны' };
  if (newerRuns > 0) return { retry: false, reason: 'есть запуск новее' };
  const broken = jobs.filter(
    (job) => job.conclusion === 'failure' || job.conclusion === 'timed_out',
  );
  const cancelled = jobs.filter((job) => job.conclusion === 'cancelled');
  if (broken.length > 0 || !cancelled.every(noRunner))
    return { retry: false, reason: 'есть упавшая или прерванная на ходу сборка' };
  if (cancelled.length === 0) return { retry: false, reason: 'раннеры были выданы' };
  return { retry: true, reason: cancelled.map((job) => job.name).join(', ') };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const decision = decideRetry(JSON.parse(readFileSync(0, 'utf8')));
  console.log(`${decision.retry ? 'retry' : 'skip'} ${decision.reason}`);
}
