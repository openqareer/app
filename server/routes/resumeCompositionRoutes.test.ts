import { describe, expect, it } from 'vitest';
import type { ResumeEditsState } from '../../shared/resumeVacancyEdits';
import { seedResume, setup } from '../testHelpers/letterApprovalHarness';

const PATH = '/api/v1/candidate/vacancies/cluster-99/resume-edits';
const LINES = ['Вела платформу.', 'Наняла команду.', 'Описала процессы.'];

async function profile() {
  const h = await setup();
  seedResume(h.candidates, h.candidateId, 'Head of Platform', LINES);
  const state = async () => (await h.call('GET', PATH)).json().data as ResumeEditsState;
  const decide = (payload: object) => h.call('PUT', PATH, payload);
  const built = async () => (await h.prepareResume()).json().data.versionId as string;
  const bullets = async () =>
    h.candidates
      .getResumeVersion(h.candidateId, await built())!
      .snapshot.document.experience.flatMap((place) => place.bullets.map(({ value }) => value));
  return { ...h, state, decide, built, bullets };
}

describe('состав резюме под вакансию: маршрут', () => {
  it('чтение состава версий не создаёт и сборку не меняет', async () => {
    const h = await profile();
    const { composition } = await h.state();
    expect(h.versions()).toHaveLength(0);
    expect(composition?.included.map(({ text }) => text)).toEqual(expect.arrayContaining(LINES));
    const before = await h.built();
    await h.state();
    expect(await h.built()).toBe(before);
  });

  it('«Убрать» и «Вернуть»: лист следует решению, профиль прежний', async () => {
    const h = await profile();
    const draft = () => JSON.stringify(h.candidates.getSnapshot(h.candidateId).resume?.draft);
    const [before, version] = [draft(), await h.built()];
    const { id } = (await h.state()).composition!.included.find(({ text }) => text === LINES[1])!;
    const removed = await h.decide({ action: 'remove', id });
    expect(removed.statusCode).toBe(200);
    expect(removed.json().data.composition.left).toMatchObject([{ id, text: LINES[1] }]);
    expect(await h.bullets()).not.toContain(LINES[1]);
    expect((await h.decide({ action: 'return', id })).statusCode).toBe(200);
    expect(await h.bullets()).toEqual(expect.arrayContaining(LINES));
    expect(await h.built()).toBe(version);
    expect(draft()).toBe(before);
  });

  it('новая строка профиля в закреплённый состав сама не входит', async () => {
    const h = await profile();
    const { id } = (await h.state()).composition!.included.find(({ text }) => text === LINES[2])!;
    await h.decide({ action: 'remove', id });
    seedResume(h.candidates, h.candidateId, 'Head of Platform', [...LINES, 'Запустила сервис.']);
    expect(await h.bullets()).not.toContain('Запустила сервис.');
    expect((await h.state()).composition?.left.map(({ text }) => text)).toContain(
      'Запустила сервис.',
    );
  });

  it('чужая строка и лишние поля не принимаются', async () => {
    const h = await profile();
    expect((await h.decide({ action: 'remove', id: 'skills:none' })).statusCode).toBe(409);
    expect(
      (await h.decide({ action: 'projectName', id: 'projects:none', name: 'profile' })).statusCode,
    ).toBe(409);
    expect((await h.decide({ action: 'remove', id: 'skills:none', text: 'x' })).statusCode).toBe(
      400,
    );
  });

  it('одобряется показанный состав', async () => {
    const h = await profile();
    const { id } = (await h.state()).composition!.included.find(({ text }) => text === LINES[0])!;
    await h.decide({ action: 'remove', id });
    const shown = await h.built();
    const { resume } = (await h.approve({ shownResumeVersionId: shown })).json().data;
    expect(resume.versionId).toBe(shown);
    expect(await h.built()).toBe(shown);
  });

  it('«Вернуть как было» снимает решения: лист снова прежний', async () => {
    const h = await profile();
    const before = await h.built();
    expect((await h.state()).composition?.changed).toBe(false);
    const { id } = (await h.state()).composition!.included[0]!;
    const { composition } = (await h.decide({ action: 'remove', id })).json().data;
    expect(composition.changed).toBe(true);
    expect((await h.decide({ action: 'reset' })).json().data.composition).toMatchObject({
      changed: false,
      left: [],
    });
    expect(await h.built()).toBe(before);
  });

  it('состав одобренного изменён: одобренная версия цела, показана новая и ждёт одобрения', async () => {
    const h = await profile();
    const { resume } = (await h.approve({ shownResumeVersionId: await h.built() })).json().data;
    const { id } = (await h.state()).composition!.included.find(({ text }) => text === LINES[0])!;
    await h.decide({ action: 'remove', id });
    const next = (await h.prepareResume()).json().data;
    expect(next).toMatchObject({ replaceable: true });
    expect(next.versionId).not.toBe(resume.versionId);
    expect(h.versions().map((version) => [version.id, version.status])).toEqual(
      expect.arrayContaining([
        [resume.versionId, 'approved'],
        [next.versionId, 'draft'],
      ]),
    );
    expect((await h.readApproval()).json().data.approval.resume.versionId).toBe(resume.versionId);
  });

  it('города проживания нет ни в листе, ни среди строк, которые можно вернуть', async () => {
    const h = await profile();
    const { draft } = h.candidates.getSnapshot(h.candidateId).resume!;
    const candidate = {
      ...draft.candidate,
      contact: { location: 'Тверь' },
      about: 'Живу в Твери. Строю платформы.',
    };
    h.candidates.saveResumeDraft(h.candidateId, { ...draft, candidate }, []);
    const { id } = (await h.state()).composition!.included[0]!;
    const { composition } = (await h.decide({ action: 'remove', id })).json().data;
    expect(JSON.stringify(composition)).not.toMatch(/Твер/u);
    const { document } = h.candidates.getResumeVersion(h.candidateId, await h.built())!.snapshot;
    expect(document.contact.location).toBeNull();
    expect(JSON.stringify(document)).not.toMatch(/Твер/u);
  });

  it('состав сменился, а на экране прежний лист: одобрить его нельзя ни отдельно, ни с письмом', async () => {
    const h = await profile();
    const old = await h.built();
    const { resume } = (await h.approve({ shownResumeVersionId: old })).json().data;
    const { id } = (await h.state()).composition!.included.find(({ text }) => text === LINES[0])!;
    await h.decide({ action: 'remove', id });
    const attach = (versionId: string) =>
      h.call('PUT', '/api/v1/candidate/vacancies/cluster-99/letter-resume', { versionId });
    expect((await attach(old)).statusCode).toBe(409);
    expect((await h.approve({ shownResumeVersionId: old })).statusCode).toBe(409);
    const read = async () => (await h.readApproval()).json().data.approval;
    expect(await read()).toMatchObject({ resumeRecomposed: true });
    const file = (documentId: string) =>
      h.app.inject({
        method: 'POST',
        url: `/api/v1/candidate/approved-resumes/${documentId}/file`,
        headers: { cookie: h.cookie, origin: 'http://localhost:3000' },
        payload: { format: 'pdf' },
      });
    expect((await file(resume.documentId)).statusCode).toBe(409);

    const next = await attach(await h.built());
    expect(next.statusCode).toBe(200);
    expect(await read()).not.toHaveProperty('resumeRecomposed');
    expect((await file(next.json().data.resume.documentId)).statusCode).toBe(200);
  });
});
