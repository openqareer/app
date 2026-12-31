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
function staleFit(deps: RouteDeps, candidateId: string, cluster: VacancyCluster): (() => boolean) | null {
  const runtime = deps.vacancyMechanics;
  const target = runtime && readVacancyFitTarget(deps, cluster.id);
  if (!runtime || !target || sentApplicationFor(deps, candidateId, cluster.id, cluster)) return null;
  const input = vacancyFitContext(deps, candidateId, target, []);
  const isStale = runtime.view(input, { queueRequirements: false }).state === 'refreshing';
  if (!isStale) return null;
  return () => {
    if (runtime.hasFitJob(input)) return false;
    // Расчёта человек не просил: из его квоты открытие отклика ничего не тратит.
    const ticket = admitBackgroundFit(deps, candidateId, input, 'system');
    if (!ticket) return false;
    enqueueTicketed(ticket, () => runtime.enqueue(input, { opened: true }));
    return true;
  };
}

/**
 * Оценка обновляется в фоне: её сбой открытию отклика не мешает. Устарела ли она, читается сразу, а
 * ставит её вызов результата: запись нового резюме сбрасывает прочитанный профиль (B989).
 */
export function openedResponseRefit(
  deps: RouteDeps,
  candidateId: string,
  cluster: VacancyCluster,
  log: Pick<FastifyBaseLogger, 'warn'>,
): () => boolean {
  const guarded = <T>(step: () => T, otherwise: T): T => {
    try {
      return step();
    } catch (error) {
      log.warn({ err: error }, 'opened-response-refit-failed');
      return otherwise;
    }
  };
  const refit = guarded(() => staleFit(deps, candidateId, cluster), null);
  return () => (refit ? guarded(refit, false) : false);
}
