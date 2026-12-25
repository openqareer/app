import type { ApplicationView } from '../domain/applicationDerivedFields';
import type { RouteDeps } from './deps';

/** Приложение увидело, что вакансия закрыта: неотправленный отклик уходит в архив с этой причиной. */
export function archiveClosedCards(
  { candidateStore }: Pick<RouteDeps, 'candidateStore'>,
  candidateId: string,
  isThis: (card: ApplicationView) => boolean,
): string | null {
  const unsent = candidateStore
    .listApplications(candidateId)
    .filter((card) => card.stage === 'saved' && isThis(card));
  for (const { id } of unsent) candidateStore.archiveClosedVacancy(candidateId, id);
  return unsent[0]?.id ?? null;
}
