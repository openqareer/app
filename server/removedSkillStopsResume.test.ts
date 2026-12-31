import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CandidateAutomationQueueItem } from './candidate/sqliteCandidateAutomationRepository';
import type { ResumeSkillInput } from './domain/resumeDraft';

type Sheet = { readonly skills: string };
const render = vi.hoisted(() => ({
  pdf: vi.fn(async (_sheet: unknown) => Buffer.from('pdf')),
  docx: vi.fn(async (_sheet: unknown) => Buffer.from('docx')),
}));
vi.mock('./resumeBuilder/resumePdf', async (original) => ({ ...(await original<object>()), renderResumePdf: render.pdf }));
vi.mock('./resumeBuilder/resumeDocx', async (original) => ({ ...(await original<object>()), renderResumeDocx: render.docx }));

const { NO_EDIT_CHOICES } = await import('../shared/resumeVacancyEdits');
const { autoApplyResume, isQueuedResumeTrue } = await import('./routes/autoApplyResume');
const { setup } = await import('./testHelpers/letterApprovalHarness');

const VACANCY = '/api/v1/candidate/vacancies/cluster-99';
const QUEUE = '/api/v1/candidate/manual-applications';
const skill = (name: string, id = `s${Buffer.from(name).toString('hex')}`): ResumeSkillInput => ({ id, name });
const APPROVED = [skill('SAP MM'), skill('C'), skill('C++')];

async function stand(isFree: boolean, primaryUrl: string) {
  const base = await setup('Руководитель платформы разработки', { billingEnforcement: isFree, cabinetB640: true, vacancy: { primaryUrl } });
  const { candidates, candidateId, call } = base;
  const setSkills = (skills: readonly ResumeSkillInput[]) => {
    const { draft } = candidates.getSnapshot(candidateId).resume!;
    candidates.saveResumeDraft(candidateId, { ...draft, skills }, []);
  };
  setSkills(APPROVED);
  const { resume, applicationId } = (await base.approve()).json().data;
  const file = (format = 'pdf', id: string = resume.documentId) =>
    call('POST', `/api/v1/candidate/approved-resumes/${id}/file`, { format });
  const deps = {
    config: { dataEncryptionKey: Buffer.alloc(32, 8) },
    candidateStore: candidates,
    multiSourceEngine: base.engine,
    resumeEdits: { read: () => NO_EDIT_CHOICES, save: () => undefined },
  } as unknown as Parameters<typeof autoApplyResume>[0];
  const item = { id: 'item-1', candidateId, applicationId, payload: { clusterId: 'cluster-99' } } as unknown as CandidateAutomationQueueItem;
  const approval = async () => (await base.readApproval()).json().data.approval;
  const listed = async () => (await call('GET', '/api/v1/candidate/b640/responses/summary')).json().data.outdatedResumeIds;
  return { ...base, setSkills, resume, applicationId, file, deps, item, approval, listed };
}

const printedSkills = () => (render.pdf.mock.lastCall?.[0] as Sheet).skills;

beforeEach(() => {
  render.pdf.mockClear();
  render.docx.mockClear();
});

describe.each([
  ['общее резюме', true, 'master'],
  ['резюме под вакансию', false, 'targeted'],
] as const)('B953: %s и навыки профиля', { timeout: 60_000 }, (_name, isFree, kind) => {
  // Форма LinkedIn и форма сайта берут файл одним маршрутом: по адресу вакансии он не отличается.
  it.each([
    ['LinkedIn', 'https://www.linkedin.com/jobs/view/99'],
    ['сайт компании', 'https://jobs.lever.co/acme/99'],
  ])('навык убрали, %s: ни автоотклик, ни очередь, ни форма, ни PDF прежнее резюме не получают', async (_place, url) => {
    const h = await stand(isFree, url);
    expect(h.resume.kind).toBe(kind);
    expect((await h.call('POST', QUEUE, { vacancyId: 'cluster-99', reason: 'linkedin' })).statusCode).toBeLessThan(300);
    expect(isQueuedResumeTrue(h.deps, h.item)).toBe(true);
    expect(await h.listed()).toEqual([]);

    h.setSkills([skill('SAP MM'), skill('C++')]);

    expect(isQueuedResumeTrue(h.deps, h.item)).toBe(false);
    expect((await h.approval()).resumeOutdated).toBe(true);
    expect(await h.listed()).toEqual([h.applicationId]);
    for (const format of ['pdf', 'docx']) {
      const refused = await h.file(format);
      expect(refused.statusCode).toBe(409);
      expect(refused.json().error).toMatchObject({
        code: 'approved_resume_outdated',
        message: 'Профиль изменился, проверьте новое резюме',
      });
    }
    expect(render.pdf).not.toHaveBeenCalled();
    expect(render.docx).not.toHaveBeenCalled();
  });

  it('одобрили новое резюме: уходит оно, без убранного навыка', async () => {
    const h = await stand(isFree, 'https://jobs.lever.co/acme/99');
    h.setSkills([skill('SAP MM'), skill('C++')]);
    const choice = isFree
      ? { digest: (await h.call('GET', `${VACANCY}/general-resume?of=current`)).json().data.digest }
      : { versionId: (await h.prepareResume()).json().data.versionId };
    const next = (await h.call('PUT', `${VACANCY}/letter-resume`, choice)).json().data.resume;
    expect((await h.approval()).resumeOutdated).toBeUndefined();
    expect(await h.listed()).toEqual([]);
    expect(isQueuedResumeTrue(h.deps, h.item)).toBe(true);
    expect((await h.file('pdf', next.documentId)).statusCode).toBe(200);
    expect(printedSkills()).toBe('SAP MM, C++');
  });

  it('навык добавили, переставили и записали иначе: уходит ровно одобренный снимок', async () => {
    const h = await stand(isFree, 'https://jobs.lever.co/acme/99');
    h.setSkills([skill('Новый навык'), skill('c++', 'n1'), skill(' sap  mm ', 'n2'), skill('C')]);
    expect(isQueuedResumeTrue(h.deps, h.item)).toBe(true);
    expect((await h.approval()).resumeOutdated).toBeUndefined();
    expect(await h.listed()).toEqual([]);
    expect(autoApplyResume(h.deps, h.item, new Date().toISOString())!.documentId).toBe(h.resume.documentId);
    expect((await h.file()).statusCode).toBe(200);
    expect(printedSkills()).toBe('SAP MM, C, C++');
  });

  it('отклик уже ушёл: его файл остаётся прежним', async () => {
    const h = await stand(isFree, 'https://jobs.lever.co/acme/99');
    const { version } = h.candidates.getApplication(h.candidateId, h.applicationId)!;
    h.candidates.patchApplication(h.candidateId, h.applicationId, { stage: 'applied', expectedVersion: version });
    h.setSkills([]);
    expect((await h.file()).statusCode).toBe(200);
    expect(printedSkills()).toBe('SAP MM, C, C++');
  });
});
