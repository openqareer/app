import type { FastifyBaseLogger } from 'fastify';
import { PostgresUserDirectory } from '../auth/postgres/postgresUserDirectory';
import { usersPostgresPoolFor } from '../data/postgres/usersPostgresPool';
import { forgetMemberNetwork } from './networkIndexFeed';
import type { AuthPrincipal } from '../auth/authTypes';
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
  // Письма в своей базе стираются первыми: не вышло — аккаунт остаётся, и обход повторит всё целиком.
  if (stillDue()) await deps.candidateMailStore?.purge(candidateId);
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

/**
 * B1013: адрес, аккаунты на сайтах и письма для выгрузки; кодов и ключей в ней нет. Письма видит только
 * сам владелец: ни вход администратора «от имени», ни токен без сессии их не получают.
 */
export async function exportCandidateMail(
  { candidateMailStore: store }: RouteDeps,
  { candidate, principal }: { readonly candidate: { readonly id: string }; readonly principal: AuthPrincipal | null },
) {
  const isOwner = principal?.candidate?.id === candidate.id && !principal.impersonatedBy;
  const box = isOwner ? await store?.mailbox(candidate.id) : null;
  if (!store || !box) return {};
  const [accounts, claims, letters] = await Promise.all([
    store.accounts(candidate.id),
    box.locked ? [] : store.claims(candidate.id),
    box.locked ? [] : store.letters(candidate.id, 'all'),
  ]);
  return {
    mail: {
      address: box.address,
      // Письма закрыты: прежнюю личную почту не узнает и тот, кто вошёл с новым паролем.
      forwardedTo: box.locked ? null : box.personalEmail,
      language: box.language,
      accounts,
      // Код, ссылка и отпечаток устройства — не для файла: поля перечислены явно.
      registrations: claims.map(({ host, company, platform, state, senderDomain, createdAt, expiresAt }) => ({
        host, company, platform, state, senderDomain, createdAt, expiresAt,
      })),
      letters,
    },
  };
}
