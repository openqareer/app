import type { FastifyBaseLogger } from 'fastify';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import type { RouteDeps } from './deps';
import { admitBackgroundFit, enqueueTicketed } from './fitCalculationGate';
import { sentApplicationFor } from './sentApplicationGuard';
import { readVacancyFitTarget, vacancyFitContext } from './vacancyFitContext';

/**
 * B990: профиль изменился после расчёта, а человек открыл неотправленный отклик: оценка ставится заново.
 * Экран её не ждёт: до готовности действует прежняя. Один вызов на профиль и вакансию: если такая
 * постановка уже была, даже неудачная, открытие новой не ставит, повторы ведёт сама очередь (B999).
 */
function queueRefit(deps: RouteDeps, candidateId: string, cluster: VacancyCluster): boolean {
  const runtime = deps.vacancyMechanics;
  const target = runtime && readVacancyFitTarget(deps, cluster.id);
  if (!runtime || !target || sentApplicationFor(deps, candidateId, cluster.id, cluster)) return false;
  const input = vacancyFitContext(deps, candidateId, target, []);
  const isStale = runtime.view(input, { queueRequirements: false }).state === 'refreshing';
  if (!isStale || runtime.hasFitJob(input)) return false;
  // Расчёта человек не просил: из его квоты открытие отклика ничего не тратит.
  const ticket = admitBackgroundFit(deps, candidateId, input, 'system');
  if (!ticket) return false;
  enqueueTicketed(ticket, () => runtime.enqueue(input));
  return true;
}

/** Оценка обновляется в фоне: её сбой открытию отклика не мешает. */
export function refitOpenedResponse(
  deps: RouteDeps,
  candidateId: string,
  cluster: VacancyCluster,
  log: Pick<FastifyBaseLogger, 'warn'>,
): boolean {
  try {
    return queueRefit(deps, candidateId, cluster);
  } catch (error) {
    log.warn({ err: error }, 'opened-response-refit-failed');
    return false;
  }
}
