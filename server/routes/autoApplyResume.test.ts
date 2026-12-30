import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { seedResume, setup } from '../testHelpers/letterApprovalHarness';
import { NO_EDIT_CHOICES, type ResumeEditChoices } from '../../shared/resumeVacancyEdits';
import { autoApplyResume, hasAutoApplyResume, isQueuedResumeTrue } from './autoApplyResume';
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

  it('после одобрения изменили состав: прежний файл сам не уходит, пока его не одобрят заново', async () => {
    const { deps, item, approve, candidates, candidateId } = await harness(ROLE);
    seedResume(candidates, candidateId, ROLE, ['Вела платформу.', 'Наняла команду.']);
    const choices = { current: NO_EDIT_CHOICES };
    const live = { ...deps, resumeEdits: { ...deps.resumeEdits, read: () => choices.current } } as unknown as ResumeEditDeps;
    await approve();
    expect(isQueuedResumeTrue(live, item)).toBe(true);
    const later = '2999-01-01T00:00:00.000Z';
    // Решение отменили: версия снова та же, что одобрена.
    choices.current = { ...NO_EDIT_CHOICES, composedAt: later };
    expect(isQueuedResumeTrue(live, item)).toBe(true);
    const composition = { kept: [], pinned: [], displaced: [], removed: [] };
    choices.current = { ...choices.current, composition };
    expect(isQueuedResumeTrue(live, item)).toBe(false);
  });

  it('состав вернули: одобрение держится, пока не изменились язык и напечатанное в файле', async () => {
    const { deps, item, approve, candidates, candidateId } = await harness(ROLE);
    const lines = ['Вела платформу.', 'Наняла команду.'];
    seedResume(candidates, candidateId, ROLE, lines);
    const choices = { current: NO_EDIT_CHOICES };
    const live = { ...deps, resumeEdits: { ...deps.resumeEdits, read: () => choices.current } } as unknown as ResumeEditDeps;
    const { resume } = (await approve()).json().data;
    const approvedText = () => JSON.stringify(candidates.getResumeVersion(candidateId, resume.versionId)!.snapshot.document);
    const before = approvedText();
    const reset = { ...NO_EDIT_CHOICES, composedAt: '2999-01-01T00:00:00.000Z' };
    choices.current = reset;
    expect(isQueuedResumeTrue(live, item)).toBe(true);

    choices.current = { ...reset, lang: 'en' };
    expect(isQueuedResumeTrue(live, item)).toBe(false);

    choices.current = reset;
    // B990: новая строка профиля одобренного файла не меняет, а изменённая напечатанная меняет.
    seedResume(candidates, candidateId, ROLE, [...lines, 'Запустила сервис.']);
    expect(isQueuedResumeTrue(live, item)).toBe(true);
    seedResume(candidates, candidateId, ROLE, lines.slice(0, 1));
    expect(isQueuedResumeTrue(live, item)).toBe(false);
    // Приложенным остаётся одобренный снимок, его текст прежний.
    expect(autoApplyResume(live, item, AT)).toMatchObject({ documentId: resume.documentId, versionId: resume.versionId });
    expect(approvedText()).toBe(before);
  });
});
