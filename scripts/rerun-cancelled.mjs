#!/usr/bin/env node
// B851: один раз перезапускает прогон PR, в котором шарды закончились «cancelled» или
// «timed_out» (сбой раннера), а упавших тестов нет. Сегодня из 23 красных PR настоящих ошибок
// было 2; остальное — отмены и таймауты раннера.
//   node scripts/rerun-cancelled.mjs   (JSON {run, jobs} на stdin; печатает «rerun» или причину)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/** Сводные ворота падают вслед за шардами и сами по себе ничего не значат. */
const GATES = new Set(['Verify']);
const RUNNER_ENDS = new Set(['cancelled', 'timed_out']);

/**
 * run: { event, conclusion, run_attempt }; jobs: [{ name, conclusion }].
 * Перезапуск — только у прогона PR, на первой попытке, если красный из-за отмен/таймаутов раннера
 * и ни одна задача не упала по существу (упавший тест — дело автора: новый push даст новый прогон).
 */
export function decideRerun(run, jobs) {
  if (run.event !== 'pull_request') return { rerun: false, reason: 'не прогон PR' };
  if (run.conclusion !== 'failure')
    return { rerun: false, reason: `прогон ${run.conclusion}: отменён целиком или зелёный` };
  if ((run.run_attempt ?? 1) > 1) return { rerun: false, reason: 'повтор уже был' };
  const real = jobs.filter((job) => job.conclusion === 'failure' && !GATES.has(job.name));
  if (real.length > 0)
    return {
      rerun: false,
      reason: `упала задача по существу: ${real.map((j) => j.name).join(', ')}`,
    };
  const ended = jobs.filter((job) => RUNNER_ENDS.has(job.conclusion));
  if (ended.length === 0) return { rerun: false, reason: 'нет отменённых и таймаутов раннера' };
  return { rerun: true, reason: ended.map((job) => `${job.name}: ${job.conclusion}`).join('; ') };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { run, jobs } = JSON.parse(readFileSync(0, 'utf8'));
  const decision = decideRerun(run, jobs);
  console.log(decision.rerun ? `rerun ${decision.reason}` : `skip ${decision.reason}`);
}
