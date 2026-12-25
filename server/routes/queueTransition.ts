import { t } from '../../shared/i18n/t';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import { transitionCandidateAutomationQueue, type CandidateAutomationQueueAction } from '../domain/candidateAutomation';

const RESUME_NOT_APPROVED = 'automation_resume_not_approved';

/** B955: отклик, который вернулся за новым резюме, из очереди не одобряется: он вернулся бы снова. */
export function assertTransition(
  { status, payload }: CandidateAutomationQueueItem,
  action: CandidateAutomationQueueAction,
): void {
  transitionCandidateAutomationQueue(status, action, payload.letterText.trim().length > 0);
  if (action === 'approve' && payload.awaitsResume) throw new Error(RESUME_NOT_APPROVED);
}

export function transitionMessage(code: string): string {
  if (code === 'automation_letter_not_ready') return t('Сначала подготовьте письмо.');
  if (code === RESUME_NOT_APPROVED) return t('Сначала одобрите резюме');
  return t('Для этой записи действие недоступно.');
}
