import type { FastifyBaseLogger } from 'fastify';
import { publicEmployerName } from '../../shared/privateEmployer';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import { snapshotWithDescription } from './applicationVacancyText';
import type { RouteDeps } from './deps';
import { sentApplicationFor } from './sentApplicationGuard';

export interface AutomationCardInput {
  readonly applicationId?: string;
  readonly cluster: VacancyCluster;
  readonly source: 'hh.ru' | 'LinkedIn';
  /** Адрес вакансии на площадке отклика. */
  readonly url: string;
}

/** Карточка отклика для автоочереди; `null` — отклик уже отправлен или карточку вести нельзя. */
export function ensureSavedApplication(
  deps: RouteDeps,
  log: Pick<FastifyBaseLogger, 'warn'>,
  candidateId: string,
  { applicationId, cluster, source, url }: AutomationCardInput,
): string | null {
  // B801: отклик на эту вакансию уже отправлен — второй в автоочередь не встаёт.
  if (sentApplicationFor(deps, candidateId, cluster.id, cluster)) return null;
  if (applicationId) {
    const existing = deps.candidateStore.getApplication(candidateId, applicationId);
    return existing?.clusterId === cluster.id && existing.stage === 'saved' ? existing.id : null;
  }
  try {
    const application = deps.candidateStore.createApplication(candidateId, {
      clusterId: cluster.id,
      stage: 'saved',
      draft: true,
      manualVacancy: snapshotWithDescription(deps.multiSourceEngine, cluster.id, {
        title: cluster.canonicalTitle,
        company: publicEmployerName(cluster.canonicalCompany, cluster.employerIsPerson),
        url,
        source,
      }),
    });
    return application.stage === 'saved' ? application.id : null;
  } catch (error) {
    const failureType = error instanceof Error ? error.name : 'UnknownError';
    log.warn({ event: 'automation-application-create-failed', candidateId, failureType }, 'candidate-automation-queue');
    return null;
  }
}
