import { expect, it } from 'vitest';
import type { ResumeDraft } from './domain/resumeDraft';
import { removeVacancy, seedResume, setup, type Candidates } from './testHelpers/letterApprovalHarness';

const URL = '/api/v1/candidate/vacancies/cluster-99';

function withCity(candidates: Candidates, candidateId: string, location: string): void {
  const { draft } = candidates.getSnapshot(candidateId).resume!;
  const next: ResumeDraft = { ...draft, candidate: { ...draft.candidate, contact: { ...draft.candidate.contact, location } } };
  candidates.saveResumeDraft(candidateId, next, []);
}

async function approvedFree(vacancy = {}) {
  const context = await setup('Head of Platform', { billingEnforcement: true, vacancy });
  withCity(context.candidates, context.candidateId, 'Мадрид, Испания');
  const approval = (await context.approve()).json().data;
  const general = (of: string) => context.call('GET', `${URL}/general-resume?of=${of}`);
  const attach = (payload: object) => context.call('PUT', `${URL}/letter-resume`, payload);
  return { ...context, approval, general, attach };
}

const titles = (response: { json: () => { data: { document: { experience: { title: { value: string } }[] } } } }) =>
  response.json().data.document.experience.map((item) => item.title.value);

it('профиль изменился после одобрения: отклику остаётся снимок, новое — только после одобрения', async () => {
  const { candidates, candidateId, approval, general, attach, readApproval } = await approvedFree();
  expect(approval.resume.kind).toBe('master');
  expect((await general('approved')).json().data.changed).toBe(false);

  seedResume(candidates, candidateId, 'Директор по платформе');
  const kept = await general('approved');
  expect(titles(kept)).toEqual(['Head of Platform']);
  expect(kept.json().data.changed).toBe(true);
  expect((await readApproval()).json().data.approval.resume.documentId).toBe(approval.resume.documentId);

  const current = await general('current');
  expect(titles(current)).toEqual(['Директор по платформе']);
  // Прежний текст уже не показан: приложить его под видом нового нельзя.
  expect((await attach({ digest: kept.json().data.digest })).statusCode).toBe(409);
  const attached = await attach({ digest: current.json().data.digest });
  expect(attached.json().data.resume).toMatchObject({ kind: 'master' });
  const replaced = await general('approved');
  expect(titles(replaced)).toEqual(['Директор по платформе']);
  expect(replaced.json().data.changed).toBe(false);
  expect((await readApproval()).json().data.approval.resume.documentId).toBe(attached.json().data.resume.documentId);
});

it('повторный импорт с тем же текстом: одобрять заново нечего', async () => {
  const { candidates, candidateId, general } = await approvedFree();
  const { draft } = candidates.getSnapshot(candidateId).resume!;
  candidates.saveResumeDraft(candidateId, { ...draft, experience: draft.experience.map((item) => ({ ...item, id: 'imported-again' })) }, []);
  expect((await general('approved')).json().data.changed).toBe(false);
});

it('город проживания не попадает в снимок и в показ, и в вакансии того же города (B946)', async () => {
  const remote = await approvedFree();
  expect((await remote.general('approved')).json().data.document.contact.location).toBeNull();
  expect((await remote.general('current')).json().data.document.contact.location).toBeNull();
  const local = await approvedFree({ canonicalLocation: 'Мадрид', isRemote: false });
  expect((await local.general('approved')).json().data.document.contact.location).toBeNull();
  expect((await local.general('current')).json().data).toMatchObject({ changed: false, document: { contact: { location: null } } });
});

it('снимок удалён: текущее резюме не подставляется, отклик возвращается на одобрение', async () => {
  const { candidates, candidateId, approval, general, attach, prepareResume } = await approvedFree();
  candidates.deleteDocument(candidateId, approval.resume.documentId);
  const missing = await general('approved');
  expect(missing.statusCode).toBe(404);
  expect(missing.json().error.code).toBe('approved_resume_missing');
  expect((await prepareResume()).json().data).toMatchObject({ ready: true, replaceable: true });
  const { digest } = (await general('current')).json().data;
  expect((await attach({ digest })).statusCode).toBe(200);
  expect((await general('approved')).json().data).toMatchObject({ digest, changed: false });
});

it('отклик ушёл: снимок не меняется и не заменяется', async () => {
  const { candidates, candidateId, general, attach } = await approvedFree();
  candidates.recordVacancyApplication(candidateId, {
    clusterId: 'cluster-99',
    status: 'applied',
    vacancy: { title: 'Senior Platform Engineer', company: 'CloudScale Inc', url: 'https://example.com/vacancies/99', source: 'site' },
  } as never);
  seedResume(candidates, candidateId, 'Директор по платформе');
  const sent = await general('approved');
  expect(titles(sent)).toEqual(['Head of Platform']);
  expect(sent.json().data.changed).toBe(false);
  const { digest } = (await general('current')).json().data;
  expect((await attach({ digest })).statusCode).toBe(409);
});

it('без одобренного письма и с чужим значением — отказ', async () => {
  const { call } = await setup('Head of Platform', { billingEnforcement: true });
  expect((await call('GET', `${URL}/general-resume?of=approved`)).statusCode).toBe(404);
  expect((await call('GET', `${URL}/general-resume?of=other`)).statusCode).toBe(400);
  expect((await call('PUT', `${URL}/letter-resume`, { digest: 'a'.repeat(64) })).statusCode).toBe(409);
  expect((await call('PUT', `${URL}/letter-resume`, { digest: 'x' })).statusCode).toBe(400);
});

it('письмо одобрили ещё раз: прежний снимок остаётся, новое резюме одобряют отдельно', async () => {
  const { candidates, candidateId, approval, approve, general } = await approvedFree();
  seedResume(candidates, candidateId, 'Директор по платформе');
  const again = (await approve({ body: 'Добрый день. Другой текст. Резюме приложено.' })).json().data;
  expect(again.resume.documentId).toBe(approval.resume.documentId);
  expect((await general('approved')).json().data.changed).toBe(true);
});

it('B953: прежнее приложение читает резюме по versionId и получает снимок, а не изменившееся', async () => {
  const { candidates, candidateId, approval, readApproval, call } = await approvedFree();
  seedResume(candidates, candidateId, 'Директор по платформе');
  const { resume } = (await readApproval()).json().data.approval;
  expect(resume.versionId).toBe(approval.resume.versionId);
  const read = () => call('GET', `/api/v1/candidate/resume/versions/${resume.versionId}`);
  const { version } = (await read()).json().data;
  expect(version.snapshot.document.experience[0].title.value).toBe('Head of Platform');
  expect(version.snapshot.document.contact.location).toBeNull();
  candidates.deleteDocument(candidateId, resume.documentId);
  expect((await read()).statusCode).toBe(404);
});

it('вакансии уже нет в базе: остаётся одобренное резюме, одобрять заново нечего', async () => {
  const { candidates, candidateId, approval, general, readApproval, engine } = await approvedFree();
  seedResume(candidates, candidateId, 'Директор по платформе');
  expect((await readApproval()).json().data.approval.resumeOutdated).toBe(true);
  removeVacancy(engine);

  const kept = await general('approved');
  expect(kept.statusCode).toBe(200);
  expect(titles(kept)).toEqual(['Head of Platform']);
  expect(kept.json().data.changed).toBe(false);
  const read = (await readApproval()).json().data.approval;
  expect(read.resume.documentId).toBe(approval.resume.documentId);
  expect(read).not.toHaveProperty('resumeOutdated');
});
