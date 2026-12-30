import type { FastifyInstance } from 'fastify';
import type { ApplicationQuestionnaire } from '../../shared/applicationQuestionnaire';
import {
  SqliteCandidateAutomationRepository,
  type CandidateAutomationQueueItem,
} from '../candidate/sqliteCandidateAutomationRepository';
import type { CandidateAutomationQueueStatus } from '../domain/candidateAutomation';
import { STANDARD_QUESTION_PREFIX } from '../domain/manualApplyQuestions';
import type { RouteDeps } from './deps';

const WAITING: ReadonlySet<CandidateAutomationQueueStatus> = new Set(['letter_not_ready', 'pending_approval', 'approved']);

/**
 * B922: форму работодателя заполнит приложение, а её вопросы заранее не читаются. Типовые вопросы тогда
 * ни на что не влияют: кандидат видит контакты, которые уйдут.
 */
export function isAutoApplyForm(
  item: Pick<CandidateAutomationQueueItem, 'payload' | 'status'> | null,
  questions: readonly { readonly id: string }[],
): boolean {
  if (item?.payload.platform !== 'site' || !WAITING.has(item.status)) return false;
  return questions.length > 0 && questions.every(({ id }) => id.startsWith(STANDARD_QUESTION_PREFIX));
}

export type AutoApplyFormMark = (candidateId: string, view: ApplicationQuestionnaire) => ApplicationQuestionnaire;

export function createAutoApplyFormMark(app: FastifyInstance, deps: RouteDeps): AutoApplyFormMark {
  if (!deps.config.autoApplyUsernames?.length) return (_candidateId, view) => view;
  const queue = new SqliteCandidateAutomationRepository({
    databasePath: deps.config.databasePath,
    encryptionKey: deps.config.dataEncryptionKey,
  });
  app.addHook('onClose', async () => queue.close());
  return (candidateId, view) =>
    isAutoApplyForm(queue.getQueueItemByCluster(candidateId, view.vacancyId), view.questions)
      ? { ...view, autoApply: true }
      : view;
}
