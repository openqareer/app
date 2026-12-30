import { referralsAllowed } from '../domain/networkConsent';
import { authorResolver, postVanity, type AuthorOf } from '../linkedinQueue/postAuthor';
import { connectionRecords } from './candidateConnectionRoutes';
import type { RouteDeps } from './deps';

/**
 * Авторы постов из связей кандидата. Связи читаются, только когда в адресах есть имя
 * профиля: их бывают тысячи, и каждая запись расшифровывается.
 */
export function postAuthors(
  deps: Pick<RouteDeps, 'recruiterContactsRepo' | 'capabilityConsentStore'>,
  candidateId: string,
  postUrls: readonly (string | null)[],
): AuthorOf {
  const repository = deps.recruiterContactsRepo;
  if (!repository || !postUrls.some((url) => postVanity(url))) return () => null;
  // C9: без «Связей для рекомендаций» знакомых не называем.
  if (!referralsAllowed(deps.capabilityConsentStore, candidateId)) return () => null;
  return authorResolver(connectionRecords(repository, candidateId));
}
