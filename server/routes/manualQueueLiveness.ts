import type { FastifyBaseLogger } from 'fastify';
import type { StoredManualApply } from '../candidate/sqliteManualApplyRepository';
import { resolveRowVacancyCluster } from '../vacancies/poolVacancyCluster';
import { closedSavedApplicationIds, savedVacancySource } from '../vacancies/savedVacancyStates';
import type { RouteDeps } from './deps';

type Log = Pick<FastifyBaseLogger, 'warn'>;

/** B909: та же проверка, что у открытой карточки. Сбой сверки отклик не останавливает. */
export async function goneBeforeApply(
  deps: RouteDeps,
  log: Log,
  vacancyId: string,
): Promise<boolean> {
  if (deps.config.livenessBeforeApply !== true) return false;
  try {
    const cluster = resolveRowVacancyCluster(deps.multiSourceEngine, vacancyId);
    if (!cluster) return false;
    return (await deps.multiSourceEngine.openedVacancyGone?.(cluster, true)) ?? false;
  } catch (error: unknown) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    log.warn({ errorName }, 'manual-apply-liveness-failed');
    return false;
  }
}

/** Снятые вакансии очередь не отдаёт: правило то же, что на экране «Отклики». */
export function withoutClosed(
  deps: RouteDeps,
  candidateId: string,
  items: readonly StoredManualApply[],
): readonly StoredManualApply[] {
  if (items.length === 0) return items;
  const applications = deps.candidateStore.listApplications(candidateId);
  const closed = closedSavedApplicationIds(
    savedVacancySource(deps.multiSourceEngine),
    applications,
  );
  return items.filter((item) => !closed.has(item.applicationId));
}

const running = new Set<string>();

/** Сверка очереди в фоне, по одной вакансии; сверенные за сутки площадку не запрашивают. */
export function recheckQueue(
  deps: RouteDeps,
  log: Log,
  candidateId: string,
  items: readonly StoredManualApply[],
): void {
  if (deps.config.livenessBeforeApply !== true || running.has(candidateId)) return;
  running.add(candidateId);
  void (async () => {
    for (const { vacancyId } of items) await goneBeforeApply(deps, log, vacancyId);
  })().finally(() => running.delete(candidateId));
}
