#!/usr/bin/env node
// B851: перезапускает прогон, который красный только из-за сбоя раннера: шарды закончились
// «cancelled»/«timed_out», упавшего по существу нет. За 4 недели из 741 красного прогона настоящих
// ошибок было малая часть; 17 из 29 неуспешных desktop-release — macOS-раннер не выдан («due to
// capacity»): job cancelled без единого шага, выпуск не публикуется.
//   node scripts/rerun-cancelled.mjs   (JSON {workflow, run, jobs} на stdin; печатает «rerun …» или «skip …»)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/** Сводные ворота падают вслед за шардами и сами по себе ничего не значат. */
const GATES = new Set(['Verify']);
const RUNNER_ENDS = new Set(['cancelled', 'timed_out']);
const STEP_RAN = new Set(['success', 'failure', 'cancelled']);

/**
 * events — события, прогоны которых повторяем; maxReruns — сколько повторов на прогон;
 * noStepsOnly — отмену считаем сбоем раннера, только если у job не выполнился ни один шаг
 * (иначе человек мог отменить прогон на ходу); conclusions — итоги прогона, с которыми повторяем;
 * latestOnly — не повторять, если у ветки есть прогон новее: сервер не проверяет номер версии, и
 * повтор старого выпуска опубликовал бы старый код поверх нового.
 * merge_group не повторяем: группу с упавшей проверкой очередь уже выбросила.
 */
export const POLICIES = {
  'Verify and deploy': {
    events: ['pull_request'],
    maxReruns: 1,
    noStepsOnly: false,
    conclusions: ['failure'],
  },
  'Desktop release': {
    events: ['push', 'workflow_dispatch', 'pull_request'],
    maxReruns: 2,
    noStepsOnly: true,
    conclusions: ['failure', 'cancelled'],
    latestOnly: true,
  },
};

const stepsRan = (job) => (job.steps ?? []).some((step) => STEP_RAN.has(step.conclusion));

/**
 * run: { event, conclusion, run_attempt, newer_runs? }; jobs: [{ name, conclusion, steps? }].
 * Перезапуск, если красный из-за отмен/таймаутов раннера, ни одна задача не упала по существу
 * (упавший тест — дело автора) и повторов ещё меньше лимита политики.
 */
export function decideRerun(run, jobs, policy = POLICIES['Verify and deploy']) {
  if (!policy.events.includes(run.event)) return { rerun: false, reason: `событие ${run.event}` };
  if (!policy.conclusions.includes(run.conclusion))
    return { rerun: false, reason: `прогон ${run.conclusion}: зелёный или не наш случай` };
  if ((run.run_attempt ?? 1) - 1 >= policy.maxReruns)
    return { rerun: false, reason: 'повторы исчерпаны' };
  if (policy.latestOnly && (run.newer_runs ?? 0) > 0)
    return { rerun: false, reason: 'есть прогон новее' };
  const real = jobs.filter((job) => job.conclusion === 'failure' && !GATES.has(job.name));
  if (real.length > 0)
    return {
      rerun: false,
      reason: `упала задача по существу: ${real.map((j) => j.name).join(', ')}`,
    };
  const ended = jobs.filter(
    (job) => RUNNER_ENDS.has(job.conclusion) && !(policy.noStepsOnly && stepsRan(job)),
  );
  if (ended.length === 0) return { rerun: false, reason: 'нет отменённых и таймаутов раннера' };
  return { rerun: true, reason: ended.map((job) => `${job.name}: ${job.conclusion}`).join('; ') };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { workflow, run, jobs } = JSON.parse(readFileSync(0, 'utf8'));
  const policy = POLICIES[workflow];
  const decision = policy
    ? decideRerun(run, jobs, policy)
    : { rerun: false, reason: `нет политики для ${workflow}` };
  console.log(decision.rerun ? `rerun ${decision.reason}` : `skip ${decision.reason}`);
}
