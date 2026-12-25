import { describe, expect, it, vi } from 'vitest';

const render = vi.hoisted(() => ({
  pdf: vi.fn(async (_sheet: unknown, template: string) => Buffer.from(`pdf:${template}`)),
  docx: vi.fn(async (_sheet: unknown, template: string) => Buffer.from(`docx:${template}`)),
}));
vi.mock('../resumeBuilder/resumePdf', async (original) => ({
  ...(await original<object>()),
  renderResumePdf: render.pdf,
}));
vi.mock('../resumeBuilder/resumeDocx', async (original) => ({
  ...(await original<object>()),
  renderResumeDocx: render.docx,
}));

const { removeVacancy, seedResume, setup } = await import('../testHelpers/letterApprovalHarness');

const EDITS = '/api/v1/candidate/vacancies/cluster-99/resume-edits';
const ORIGIN = 'http://localhost:3000';

async function stand() {
  const base = await setup('Head of Platform');
  const approved = (await base.approve()).json().data;
  const url = (id: string) => `/api/v1/candidate/approved-resumes/${id}/file`;
  const file = (id: string = approved.resume.documentId, payload: object = { format: 'pdf' }) =>
    base.app.inject({
      method: 'POST',
      url: url(id),
      headers: { cookie: base.cookie, origin: ORIGIN },
      payload,
    });
  const built = async (id?: string, payload?: object) =>
    Buffer.from((await file(id, payload)).json().data.base64, 'base64').toString('utf8');
  const choose = async (template: string) => {
    expect((await base.call('PUT', EDITS, { action: 'template', template })).statusCode).toBe(200);
  };
  const markSent = async () => {
    const [application] = (await base.call('GET', '/api/v1/candidate/applications')).json().data;
    const response = await base.call('PATCH', `/api/v1/candidate/applications/${application.id}`, {
      expectedVersion: application.version,
      stage: 'applied',
      occurredAt: new Date().toISOString(),
    });
    expect(response.statusCode).toBe(200);
  };
  const latest = async () => (await base.readApproval()).json().data.approval;
  return { ...base, approved, url, file, built, choose, markSent, latest };
}

describe('B975: файл одобренного резюме отклика', { timeout: 90_000 }, () => {
  it('шаблон не выбирали — «Строгий»', async () => {
    const { call, built } = await stand();
    expect((await call('GET', EDITS)).json().data.template).toBe('strict');
    expect(await built()).toBe('pdf:strict');
  });

  it('выбор хранится на сервере, действует на PDF и DOCX и не снимает одобрение', async () => {
    const { call, built, choose, latest } = await stand();
    const before = await latest();
    await choose('modern');
    expect((await call('GET', EDITS)).json().data.template).toBe('modern');
    expect(await built()).toBe('pdf:modern');
    expect(await built(undefined, { format: 'docx' })).toBe('docx:modern');
    expect(await latest()).toEqual(before);
  });

  it('отправленное остаётся в шаблоне, с которым ушло, даже без вакансии', async () => {
    const { engine, built, choose, markSent } = await stand();
    await choose('compact');
    expect(await built()).toBe('pdf:compact');
    await markSent();
    await choose('modern');
    expect(await built()).toBe('pdf:compact');
    // Новая выдача запись не меняет.
    expect(await built()).toBe('pdf:compact');
    removeVacancy(engine);
    expect(await built()).toBe('pdf:compact');
  });

  it('у отправленного без записи о шаблоне — «Строгий»', async () => {
    const { built, choose, markSent } = await stand();
    await markSent();
    await choose('modern');
    expect(await built()).toBe('pdf:strict');
  });

  it('название шаблона от экрана не принимается', async () => {
    const { file } = await stand();
    expect((await file(undefined, { format: 'pdf', template: 'modern' })).statusCode).toBe(400);
  });

  it('чужое, неодобренное и не резюме отклика — отказ, файл не собирается', async () => {
    const { app, approved, url, file, candidates, candidateId, prepareResume } = await stand();
    render.pdf.mockClear();
    const anonymous = await app.inject({
      method: 'POST',
      url: url(approved.resume.documentId),
      headers: { origin: ORIGIN },
      payload: { format: 'pdf' },
    });
    expect(anonymous.statusCode).toBe(401);
    const own = candidates.saveDocument(candidateId, {
      kind: 'resume',
      source: 'upload',
      fileName: 'cv.txt',
      mimeType: 'text/plain',
      contentBase64: Buffer.from('Резюме').toString('base64'),
      parseStatus: 'ready',
    } as never).document;
    const { versionId } = (await prepareResume()).json().data;
    for (const id of [own.id, versionId, approved.documentId]) {
      const response = await file(id);
      expect(response.statusCode, id).toBe(404);
      expect(response.json().error).toMatchObject({
        code: 'approved_resume_missing',
        message: 'Сначала одобрите резюме',
      });
    }
    expect(render.pdf).not.toHaveBeenCalled();
  });

  it('документ другого кандидата не отдаётся', async () => {
    const { candidates, candidateId, approved, file } = await stand();
    const read = candidates.getDocument.bind(candidates);
    const owners: string[] = [];
    vi.spyOn(candidates, 'getDocument').mockImplementation((owner, id) => {
      owners.push(owner);
      // Документ лежит у другого кандидата: у вошедшего его нет.
      return id === approved.resume.documentId ? null : read(owner, id);
    });
    expect((await file()).statusCode).toBe(404);
    expect(new Set(owners)).toEqual(new Set([candidateId]));
  });

  it('к отклику одобрена новая версия — прежняя больше не выдаётся', async () => {
    const { candidates, candidateId, approve, approved, file, built } = await stand();
    seedResume(candidates, candidateId, 'VP Platform Engineering');
    const next = (await approve()).json().data;
    expect(next.resume.documentId).not.toBe(approved.resume.documentId);
    const old = await file();
    expect(old.statusCode).toBe(409);
    expect(old.json().error.code).toBe('approved_resume_replaced');
    expect(await built(next.resume.documentId)).toBe('pdf:strict');
  });
});
