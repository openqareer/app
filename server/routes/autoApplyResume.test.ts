import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { setup } from '../testHelpers/letterApprovalHarness';
import { NO_EDIT_CHOICES, type ResumeEditChoices } from '../../shared/resumeVacancyEdits';
import { autoApplyResume, hasAutoApplyResume } from './autoApplyResume';
import type { ResumeEditDeps } from './resumeEditRoutes';

const AT = '2026-12-22T10:00:00.000Z';
/** Язык резюме совпадает с языком вакансии стенда. */
const ROLE = 'Руководитель платформы разработки';
afterEach(() => vi.restoreAllMocks());

async function harness(role?: string, choices: ResumeEditChoices = NO_EDIT_CHOICES) {
  const context = await setup(role);
  const deps = {
    config: { dataEncryptionKey: Buffer.alloc(32, 8) },
    candidateStore: context.candidates,
    multiSourceEngine: context.engine,
    resumeEdits: { read: () => choices, save: () => undefined },
  } as unknown as ResumeEditDeps;
  const card = context.candidates.createApplication(context.candidateId, {
    clusterId: 'cluster-99',
    stage: 'saved',
    draft: true,
    manualVacancy: { title: 'Head of Platform', company: 'Acme', url: 'https://www.linkedin.com/jobs/view/501', source: 'LinkedIn' },
  });
  const item = {
    id: 'item-1', candidateId: context.candidateId, applicationId: card.id, payload: { clusterId: 'cluster-99' },
  } as unknown as CandidateAutomationQueueItem;
  return { ...context, deps, item, card };
}

describe('B922: резюме автоотклика', () => {
  it('отклик одобрило правило: прикладывается резюме под вакансию, повтор новых снимков не создаёт', async () => {
    const { deps, item, card, linkedResume, resumeDocuments, versions } = await harness(ROLE);
    const resume = autoApplyResume(deps, item, AT);
    expect(resume).toMatchObject({ kind: 'targeted', versionId: expect.any(String) });
    expect(linkedResume(card.id)).toBe(resume!.documentId);
    expect(autoApplyResume(deps, item, AT)).toEqual(resume);
    expect(resumeDocuments()).toHaveLength(1);
    // B952: одобрило правило, а не кандидат.
    expect(versions()).toMatchObject([{ id: resume!.versionId, status: 'draft' }]);
  });

  it('перевода на язык вакансии ещё нет: резюме на другом языке само не уходит', async () => {
    const { deps, item, resumeDocuments } = await harness(ROLE, { ...NO_EDIT_CHOICES, lang: 'en' });
    expect(autoApplyResume(deps, item, AT)).toBeNull();
    expect(resumeDocuments()).toHaveLength(0);
  });

  it('письмо одобрил кандидат: уходит то резюме, которое он видел', async () => {
    const { deps, item, approve } = await harness(ROLE);
    const approved = (await approve()).json().data;
    expect(autoApplyResume(deps, item, AT)).toEqual(approved.resume);
  });

  it('опыта работы нет или снимок не создался: прикладывать нечего', async () => {
    const empty = await harness();
    expect(hasAutoApplyResume(empty.deps, empty.candidateId)).toBe(false);
    expect(autoApplyResume(empty.deps, empty.item, AT)).toBeNull();

    const failing = await harness(ROLE);
    expect(hasAutoApplyResume(failing.deps, failing.candidateId)).toBe(true);
    vi.spyOn(SqliteCandidateStore.prototype, 'createResumeVersion').mockImplementation(() => {
      throw new Error('disk I/O error');
    });
    expect(autoApplyResume(failing.deps, failing.item, AT)).toBeNull();
  });
});
