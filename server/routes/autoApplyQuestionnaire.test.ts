import { describe, expect, it } from 'vitest';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import type { CandidateAutomationQueueStatus } from '../domain/candidateAutomation';
import { isAutoApplyForm } from './autoApplyQuestionnaire';

const item = (status: CandidateAutomationQueueStatus, platform: 'hh' | 'linkedin' | 'site' = 'site') =>
  ({ status, payload: { platform } }) as CandidateAutomationQueueItem;
const STANDARD = [{ id: 'std-phone' }, { id: 'std-salary' }];

describe('B922: анкета автоотклика на сайте работодателя', () => {
  it.each(['pending_approval', 'letter_not_ready', 'approved'] as const)('%s: вопросы типовые — вместо них контакты', (status) => {
    expect(isAutoApplyForm(item(status), STANDARD)).toBe(true);
  });

  it.each([
    ['отклика в очереди нет', null, STANDARD],
    ['кандидат откликается сам', item('removed'), STANDARD],
    ['отклик уже ушёл', item('sent'), STANDARD],
    ['LinkedIn спрашивает типовые вопросы сам', item('pending_approval', 'linkedin'), STANDARD],
    ['вопросы прочитаны из формы', item('pending_approval'), [...STANDARD, { id: 'ats-1' }]],
    ['вопросов нет', item('pending_approval'), []],
  ])('%s: анкета прежняя', (_name, queued, questions) => {
    expect(isAutoApplyForm(queued, questions)).toBe(false);
  });
});
