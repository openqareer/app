import type { FastifyBaseLogger } from 'fastify';
import { PostgresUserDirectory } from '../auth/postgres/postgresUserDirectory';
import { usersPostgresPoolFor } from '../data/postgres/usersPostgresPool';
import { forgetMemberNetwork } from './networkIndexFeed';
import type { RouteDeps } from './deps';
import { cancelFootprintRunForCandidate } from '../osint/candidateFootprintWorker';
import { notificationRepositoryFor } from './notificationRepositoryAccess';
import { forgetOwnVacancies } from '../vacancies/ownVacancy/ownVacancyStore';

/**
 * Стирает данные кандидата. Зовут немедленное удаление и (B689) обход
 * отсроченных удалений, у которого нет запроса, — поэтому журнал передаётся.
 */
export async function purgeCandidateAccount(
  deps: RouteDeps,
  candidateId: string,
  log: FastifyBaseLogger,
  stillDue: () => boolean = () => true,
): Promise<void> {
  let purged = false;
  await deps.authService.eraseCandidateAccount(candidateId, () => {
    if (!stillDue()) return false;
    purgeCandidateData(deps, candidateId, log);
    purged = true;
    return true;
  });
  // Запрос снимается только после удаления пользователя: при сбое обход повторит стирание целиком.
  if (purged) deps.accountDeletionStore?.remove(candidateId);
}

function purgeCandidateData(deps: RouteDeps, candidateId: string, log: FastifyBaseLogger): void {
  const { candidateStore, candidateReputationRepo, recruiterContactsRepo } = deps;
  cancelFootprintRunForCandidate(candidateId);
  deps.capabilityConsentStore?.deleteForCandidate(candidateId);
  forgetMemberNetwork(deps, candidateId, log);
  notificationRepositoryFor(deps).deleteByCandidate(candidateId);
  candidateReputationRepo?.deleteFootprintAuditsByCandidateId(candidateId);
  candidateReputationRepo?.deleteAuditsByCandidateId(candidateId);
  forgetOwnVacancies(deps, candidateId);
  deps.vacancyMechanics?.deleteCandidate(candidateId);
  deps.multiSourceEngine.forgetHhTextRoleTarget(candidateId);
  candidateStore.deleteCandidate(candidateId);
  recruiterContactsRepo?.deleteContactsByCandidateId(candidateId);
  recruiterContactsRepo?.deleteJobsByCandidateId(candidateId);
}

/** B859: при пользователях на PostgreSQL учётную запись читаем оттуда; сбой базы — ошибка, не пустая выгрузка. */
export async function exportIdentityFromPostgres(config: RouteDeps['config'], candidateId: string) {
  const pool = usersPostgresPoolFor(config);
  return pool ? new PostgresUserDirectory(pool).exportIdentity(candidateId) : undefined;
}
