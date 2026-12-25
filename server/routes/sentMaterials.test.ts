import { describe, expect, it } from 'vitest';
import {
  LETTER,
  removeVacancy,
  setup,
  type SetupOptions,
} from '../testHelpers/letterApprovalHarness';

const ORIGIN = 'http://localhost:3000';
const LATER = 'Добрый день. Это письмо написано уже после отправки и никуда не уходило.';

async function sentStand(options: SetupOptions = {}) {
  const stand = await setup('Head of Platform', options);
  expect((await stand.approve()).statusCode).toBeLessThan(300);
  const application = (await stand.call('GET', '/api/v1/candidate/applications')).json().data[0];
  const sent = () =>
    stand.call('GET', `/api/v1/candidate/applications/${application.id}/sent-materials`);
  const markSent = async () => {
    const response = await stand.call('PATCH', `/api/v1/candidate/applications/${application.id}`, {
      expectedVersion: application.version,
      stage: 'applied',
      occurredAt: new Date().toISOString(),
    });
    expect(response.statusCode).toBe(200);
  };
  return { ...stand, application, sent, markSent };
}

describe('GET …/applications/:id/sent-materials (B963)', { timeout: 90_000 }, () => {
  it('до отправки отклик ничего не отдаёт', async () => {
    const { sent } = await sentStand();
    expect((await sent()).json().data).toEqual({ letter: null, resume: null });
  });

  it('отдаёт ушедшее письмо и файл резюме, удаление вакансии их не отнимает', async () => {
    const stand = await sentStand();
    await stand.markSent();
    const before = (await stand.sent()).json().data;
    expect(before.letter).toEqual({ body: LETTER.body });
    expect(before.resume.documentId).toBe(stand.linkedResume(stand.application.id));

    removeVacancy(stand.engine);

    expect((await stand.sent()).json().data).toEqual(before);
    const file = await stand.call(
      'GET',
      `/api/v1/candidate/documents/${before.resume.documentId}/download`,
    );
    expect(file.statusCode).toBe(200);
  });

  it('привязанное после отправки более старое резюме не подменяет ушедшее', async () => {
    const stand = await setup('Head of Platform');
    const older = await stand.app.inject({
      method: 'POST',
      url: '/api/v1/candidate/documents',
      headers: { cookie: stand.cookie, origin: ORIGIN },
      payload: {
        kind: 'resume',
        source: 'upload',
        fileName: 'general.txt',
        mimeType: 'text/plain',
        parseStatus: 'ready',
        contentBase64: Buffer.from('Общее резюме', 'utf8').toString('base64'),
      },
    });
    expect(older.statusCode).toBeLessThan(300);
    const olderId = older.json().data.document.id;
    expect((await stand.approve()).statusCode).toBeLessThan(300);
    const [application] = (await stand.call('GET', '/api/v1/candidate/applications')).json().data;
    const sentId = stand.linkedResume(application.id);
    await stand.call('PATCH', `/api/v1/candidate/applications/${application.id}`, {
      expectedVersion: application.version,
      stage: 'applied',
      occurredAt: new Date().toISOString(),
    });
    await new Promise((resolve) => setTimeout(resolve, 5));
    const linked = await stand.call(
      'PUT',
      `/api/v1/candidate/applications/${application.id}/materials/resume`,
      {
        documentId: olderId,
      },
    );
    expect(linked.statusCode).toBe(200);
    expect(stand.linkedResume(application.id)).toBe(olderId);

    const sent = await stand.call(
      'GET',
      `/api/v1/candidate/applications/${application.id}/sent-materials`,
    );
    expect(sent.json().data.resume).toEqual({ documentId: sentId });
  });

  it('на hh.ru ушло резюме площадки: нашего файла в отклике нет', async () => {
    const stand = await sentStand({ vacancy: { primaryUrl: 'https://hh.ru/vacancy/1234567' } });
    await stand.markSent();
    expect((await stand.sent()).json().data).toEqual({
      letter: { body: LETTER.body },
      resume: null,
    });
  });

  it('одобрение после отправки не подменяет ушедшее письмо, хотя latest отдаёт его', async () => {
    const stand = await sentStand();
    await stand.markSent();
    await new Promise((resolve) => setTimeout(resolve, 5));
    const later = await stand.approve({ body: LATER, recipient: { name: 'Анна' } });
    expect(later.statusCode).toBeLessThan(300);
    expect((await stand.readApproval()).json().data.approval.body).toBe(LATER);
    expect((await stand.sent()).json().data.letter).toEqual({ body: LETTER.body });
  });

  // Так экран отклика одобряет холодный отклик без рекрутёра: адресат — сама компания (B601).
  const toCompany = {
    circle: 3,
    recipient: {
      id: 'vacancy:cluster-99',
      name: 'Acme',
      role: 'Head of Platform',
      company: 'Acme',
    },
  };

  for (const [site, url, hasResume] of [
    ['hh.ru', 'https://hh.ru/vacancy/1234567', false],
    ['сайт компании', 'https://jobs.example.com/platform', true],
  ] as const) {
    it(`${site}: письмо компании — письмо отклика, более позднее письмо человеку его не подменяет`, async () => {
      const stand = await setup('Head of Platform', { vacancy: { primaryUrl: url } });
      expect((await stand.approve(toCompany)).statusCode).toBeLessThan(300);
      await new Promise((resolve) => setTimeout(resolve, 5));
      const toPerson = { circle: 1, recipient: { id: 'contact-1', name: 'Анна' }, body: LATER };
      expect((await stand.approve(toPerson)).statusCode).toBeLessThan(300);
      const [application] = (await stand.call('GET', '/api/v1/candidate/applications')).json().data;
      await stand.call('PATCH', `/api/v1/candidate/applications/${application.id}`, {
        expectedVersion: application.version,
        stage: 'applied',
        occurredAt: new Date().toISOString(),
      });

      const sent = await stand.call(
        'GET',
        `/api/v1/candidate/applications/${application.id}/sent-materials`,
      );
      expect(sent.json().data.letter).toEqual({ body: LETTER.body });
      expect(sent.json().data.resume !== null).toBe(hasResume);
    });
  }

  it('письмо только человеку не выдаётся за письмо отклика', async () => {
    const stand = await setup('Head of Platform');
    const recipient = { id: 'recruiter-1', name: 'Анна' };
    expect((await stand.approve({ circle: 3, recipient })).statusCode).toBeLessThan(300);
    const [application] = (await stand.call('GET', '/api/v1/candidate/applications')).json().data;
    await stand.call('PATCH', `/api/v1/candidate/applications/${application.id}`, {
      expectedVersion: application.version,
      stage: 'applied',
      occurredAt: new Date().toISOString(),
    });

    const sent = await stand.call(
      'GET',
      `/api/v1/candidate/applications/${application.id}/sent-materials`,
    );
    expect(sent.json().data.letter).toBeNull();
  });

  it('отклик, отмеченный без наших материалов, ничего не отдаёт', async () => {
    const stand = await setup();
    const vacancy = {
      title: 'Head of Platform',
      company: 'Сам нашёл',
      url: 'https://example.com/own',
      source: '',
    };
    const marked = await stand.app.inject({
      method: 'POST',
      url: '/api/v1/candidate/vacancy-applications',
      headers: { cookie: stand.cookie, origin: ORIGIN },
      payload: { clusterId: 'manual-own', status: 'applied', vacancy },
    });
    expect(marked.statusCode).toBe(200);
    const [application] = (await stand.call('GET', '/api/v1/candidate/applications')).json().data;
    const sent = await stand.call(
      'GET',
      `/api/v1/candidate/applications/${application.id}/sent-materials`,
    );
    expect(sent.json().data).toEqual({ letter: null, resume: null });
  });

  it('чужой отклик и несуществующий — 404, без входа — 401', async () => {
    const stand = await sentStand();
    await stand.markSent();
    const url = `/api/v1/candidate/applications/${stand.application.id}/sent-materials`;
    expect((await stand.app.inject({ method: 'GET', url })).statusCode).toBe(401);
    await stand.auth.seedAccounts(
      [{ username: 'candidate.other', password: 'candidate-other-password', role: 'candidate' }],
      stand.candidates,
    );
    const signedIn = await stand.app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: { origin: ORIGIN },
      payload: { username: 'candidate.other', password: 'candidate-other-password' },
    });
    const cookie = String(signedIn.headers['set-cookie']).split(';')[0]!;
    const response = await stand.app.inject({ method: 'GET', url, headers: { cookie } });
    expect(response.statusCode).toBe(404);
    expect(response.body).not.toContain(LETTER.body);
    expect(
      (await stand.call('GET', '/api/v1/candidate/applications/нет-такого/sent-materials'))
        .statusCode,
    ).toBe(404);
  });
});
