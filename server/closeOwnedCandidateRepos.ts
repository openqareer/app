import type { FastifyBaseLogger } from 'fastify';
import type { RouteDeps } from './routes/deps';

type OwnedRepos = Pick<
  RouteDeps,
  'candidateCompanyWantsRepo' | 'networkIndexRepo' | 'companyDirectoryRepo' | 'accountDeletionStore' | 'candidateMailStore'
>;

/** Закрывает только хранилища, которые приложение открыло само: переданные закрывает тот, кто их передал. */
export function closeOwnedCandidateRepos(options: OwnedRepos, deps: OwnedRepos, log: Pick<FastifyBaseLogger, 'error'>): void {
  if (!options.candidateCompanyWantsRepo) deps.candidateCompanyWantsRepo?.close();
  if (!options.networkIndexRepo) deps.networkIndexRepo?.close();
  if (!options.companyDirectoryRepo) deps.companyDirectoryRepo?.close();
  if (!options.accountDeletionStore) deps.accountDeletionStore?.close();
  if (!options.candidateMailStore) {
    void deps.candidateMailStore?.close().catch(() => log.error('candidate-mail-close-failed'));
  }
}
