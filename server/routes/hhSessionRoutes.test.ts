import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { buildApp } from '../app';
import { config as baseConfig, noSessions } from '../appTestHarness';
import type { SessionAuth } from '../auth/authService';
import type { AuthPrincipal } from '../auth/authTypes';
import { SqliteCapabilityConsentStore } from '../auth/capabilityConsentStore';
import { APPLY_MANDATE_VERSION } from '../candidate/applyMandate';
import { SqliteCandidateActionRepository } from '../candidate/sqliteCandidateActionRepository';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { vacancyKeyHash } from '../domain/vacancyKeys';

type App = Awaited<ReturnType<typeof buildApp>>;
const cleanups: Array<() => Promise<void> | void> = [];
const ORIGIN = 'http://localhost:3000';
const flagged = 'token-flagged';
const plain = 'token-plain';
const other = 'token-other';
const RESUMES = '/api/v1/candidate/hh/resumes';
const APPLY = '/api/v1/candidate/hh/applications';

const SNAPSHOT = {
  resumes: [
    { id: 'abc123', title: 'Руководитель разработки', updatedLabel: 'обновлено 3 ноября' },
    { id: 'def456', title: 'Ведущий разработчик Go' },
  ],
  selected: { id: 'abc123', title: 'Руководитель разработки', text: 'Марина Соколова. Опыт 12 лет.' },
};

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-hh-session-'));
  const config = {
    ...baseConfig,
    databasePath: join(directory, 'test.sqlite'),
    cabinetB640Usernames: ['flagged.test', 'other.test'],
  };
  const candidateStore = new SqliteCandidateStore({
    databasePath: config.databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  const principal = (username: string): AuthPrincipal => ({
    userId: `user-${username}`,
    username,
    email: null,
    displayName: null,
    role: 'candidate',
    isTest: true,
    candidate: candidateStore.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' }),
  });
  const sessions = new Map([
    [flagged, principal('flagged.test')],
    [plain, principal('plain.test')],
    [other, principal('other.test')],
  ]);
  const authService: SessionAuth = {
    ...noSessions,
    authenticate: async (token: string) => sessions.get(token) ?? null,
  };
  const app = await buildApp({
    config,
    candidateStore,
    authService,
    coachProvider: {} as never,
    serveStatic: false,
  });
  cleanups.push(
    () => rmSync(directory, { recursive: true, force: true }),
    () => candidateStore.close(),
    () => app.close(),
  );
  const consents = new SqliteCapabilityConsentStore({ databasePath: config.databasePath });
  const grant = (userId: string) =>
    consents.recordConsent({ userId, capability: 'actions_on_behalf', versionId: APPLY_MANDATE_VERSION });
  const flaggedId = sessions.get(flagged)!.candidate!.id;
  for (const token of [flagged, other]) grant(sessions.get(token)!.candidate!.id);
  const revokeMandate = () => consents.revokeConsent(flaggedId, 'actions_on_behalf');
  cleanups.push(() => consents.close());
  return { app, databasePath: config.databasePath, revokeMandate, candidateStore, flaggedId };
}

function call(app: App, method: 'GET' | 'PUT' | 'POST', path: string, token?: string, payload?: unknown) {
  return app.inject({
    method,
    url: path,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), origin: ORIGIN },
    ...(payload === undefined ? {} : { payload: payload as object }),
  });
}

function tableRows(databasePath: string, table: string): Array<Record<string, unknown>> {
  const database = new DatabaseSync(databasePath);
  try {
    const exists = database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ?").get(table);
    return exists ? (database.prepare(`SELECT * FROM ${table}`).all() as never) : [];
  } finally {
    database.close();
  }
}

/** Копия, прочитанная целиком: без такого чтения она не готова (B868). */
function readWholeCopy(app: App, resumes: readonly { id: string; title: string }[]) {
  const place = { employer: 'Ромашка', title: 'CTO', period: '2020', text: 'Вёл платформу' };
  const sections = { title: 'Копия', about: '', skills: [], places: [place], placesComplete: true };
  const selected = { id: 'copy1', title: 'Копия', text: 't', sections };
  return call(app, 'PUT', RESUMES, flagged, { resumes, selected, vacancyId: 'v-read' });
}

const attempt = (overrides: Record<string, unknown> = {}) => ({
  vacancyId: '123456',
  resumeId: 'abc123',
  confirmed: true,
  ...overrides,
});

describe('B704: hh.ru session routes without the B640 flag', () => {
  it('answer like a missing address and write nothing', async () => {
    const { app, databasePath } = await setup();
    const missing = await call(app, 'GET', '/api/v1/candidate/no-such-route', plain);
    const routes: ReadonlyArray<['GET' | 'PUT' | 'POST', string, unknown?]> = [
      ['GET', RESUMES],
      ['PUT', RESUMES, SNAPSHOT],
      ['POST', APPLY, attempt()],
      ['POST', `${APPLY}/x/result`, { outcome: 'sent' }],
    ];
    for (const [method, path, payload] of routes) {
      for (const token of [plain, undefined]) {
        const response = await call(app, method, path, token, payload);
        expect(response.statusCode, `${method} ${path}`).toBe(404);
        expect(response.json().error.code).toBe(missing.json().error.code);
      }
    }
    expect(tableRows(databasePath, 'hh_resume_snapshots')).toEqual([]);
    expect(tableRows(databasePath, 'hh_apply_attempts')).toEqual([]);
  });
});

describe('B787: поручение перед откликом hh.ru', () => {
  it('без поручения отклик не начинается и попытка не тратится', async () => {
    const { app, databasePath, revokeMandate } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    revokeMandate();
    const refused = await call(app, 'POST', APPLY, flagged, attempt());
    expect(refused.statusCode).toBe(403);
    expect(refused.json().error.code).toBe('apply_mandate_required');
    expect(tableRows(databasePath, 'hh_apply_attempts')).toEqual([]);
  });
});

describe('B704: resumes read in the candidate hh.ru session', () => {
  it('are stored sealed and returned only to their candidate', async () => {
    const { app, databasePath } = await setup();
    expect((await call(app, 'GET', RESUMES, flagged)).json().data).toBeNull();
    const saved = await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    expect(saved.statusCode).toBe(200);
    expect(saved.json().data).toMatchObject({ ...SNAPSHOT, readAt: expect.any(String) });
    expect((await call(app, 'GET', RESUMES, flagged)).json().data.selected.text).toBe(
      'Марина Соколова. Опыт 12 лет.',
    );
    expect((await call(app, 'GET', RESUMES, other)).json().data).toBeNull();
    const stored = JSON.stringify(tableRows(databasePath, 'hh_resume_snapshots'));
    expect(stored).not.toContain('Марина');
    expect(stored).not.toContain('Руководитель');
  });

  it('B704: keep the read date when nothing was read from hh.ru', async () => {
    const { app } = await setup();
    const first = (await call(app, 'PUT', RESUMES, flagged, SNAPSHOT)).json().data.readAt;
    await new Promise((done) => setTimeout(done, 5));
    for (const extra of [{ contentRead: false }, { contents: [] }]) {
      const saved = await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, ...extra });
      expect(saved.json().data.readAt).toBe(first);
    }
    expect((await call(app, 'PUT', RESUMES, flagged, SNAPSHOT)).json().data.readAt).not.toBe(first);
  });

  it('B982: пометка «скрыто» из списка hh.ru сохраняется и возвращается', async () => {
    const { app } = await setup();
    const [first, second] = SNAPSHOT.resumes;
    for (const resumes of [SNAPSHOT.resumes, [first, { ...second, hidden: true }]]) {
      const saved = await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes });
      expect(saved.statusCode).toBe(200);
      const { data } = (await call(app, 'GET', RESUMES, flagged)).json();
      expect(data.resumes).toEqual(resumes);
      expect(data).not.toHaveProperty('selectedCheckedAt');
    }
    const wrong = { ...SNAPSHOT, resumes: [first, { ...second, hidden: 'да' }] };
    expect((await call(app, 'PUT', RESUMES, flagged, wrong)).statusCode).toBe(400);
  });

  it('B982: скрытое само не берётся, но начатый им отклик остаётся с ним', async () => {
    const { app } = await setup();
    const resumes = SNAPSHOT.resumes.map((item) => ({ ...item, hidden: true }));
    await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes });
    const selectedFor = async (card: string) =>
      (await call(app, 'GET', `${RESUMES}?vacancyId=${card}`, flagged)).json().data.selected?.id ?? null;
    expect(await selectedFor('card-1')).toBeNull();
    const started = await call(app, 'POST', APPLY, flagged, attempt({ cardId: 'card-1' }));
    expect(started.statusCode).toBeLessThan(300);
    expect(await selectedFor('card-1')).toBe('abc123');
    expect(await selectedFor('card-2')).toBeNull();
  });

  it('reject a selected resume that is not in the list and malformed input', async () => {
    const { app } = await setup();
    const bad = [
      { ...SNAPSHOT, selected: { ...SNAPSHOT.selected, id: 'zzz999' } },
      { ...SNAPSHOT, resumes: [{ id: 'a b', title: 'x' }] },
      { ...SNAPSHOT, resumes: Array.from({ length: 21 }, (_, index) => ({ id: `r${index}`, title: 'x' })) },
      { ...SNAPSHOT, selected: { ...SNAPSHOT.selected, text: 'x'.repeat(40_001) } },
      { ...SNAPSHOT, extra: true },
    ];
    for (const payload of bad) expect((await call(app, 'PUT', RESUMES, flagged, payload)).statusCode).toBe(400);
  });
});

describe('B704: an hh.ru application on the candidate behalf', () => {
  it('needs the candidate confirmation and a resume from the session', async () => {
    const { app, databasePath } = await setup();
    expect((await call(app, 'POST', APPLY, flagged, attempt())).statusCode).toBe(409);
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    expect((await call(app, 'POST', APPLY, flagged, attempt({ confirmed: false }))).statusCode).toBe(400);
    expect((await call(app, 'POST', APPLY, flagged, attempt({ resumeId: 'zzz999' }))).statusCode).toBe(409);
    expect((await call(app, 'POST', APPLY, flagged, attempt({ vacancyId: '0x1' }))).statusCode).toBe(400);
    expect(tableRows(databasePath, 'hh_apply_attempts')).toEqual([]);
    const started = await call(app, 'POST', APPLY, flagged, attempt());
    expect(started.statusCode).toBe(201);
    expect(started.json().data).toMatchObject({ remainingToday: 14 });
  });

  it('records the outcome once and refuses a second application to the same vacancy', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const { attemptId } = (await call(app, 'POST', APPLY, flagged, attempt())).json().data;
    // Пока отклик идёт, второй на ту же вакансию не начинается.
    expect((await call(app, 'POST', APPLY, flagged, attempt())).json().error.code).toBe('hh_apply_in_progress');
    expect((await call(app, 'POST', `${APPLY}/${attemptId}/result`, other, { outcome: 'sent' })).statusCode).toBe(
      404,
    );
    const done = await call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, { outcome: 'sent' });
    expect(done.statusCode).toBe(200);
    expect((await call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, { outcome: 'failed' })).statusCode).toBe(
      409,
    );
    expect((await call(app, 'POST', APPLY, flagged, attempt())).json().error.code).toBe('hh_already_applied');
  });

  // P1 30.12: отклик отмечен отправленным без попытки hh — второго отклика работодателю нет.
  it.each([
    ['по номеру вакансии hh', { clusterId: 'cluster-src-hh-search:123456' }, {}],
    ['по вакансии карточки', { clusterId: 'cluster-other' }, { cardId: 'cluster-other' }],
  ])('отправленный отклик без попытки hh отклоняет новую (%s)', async (_name, sent, extra) => {
    const { app, databasePath, candidateStore, flaggedId } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const { id } = candidateStore.createApplication(flaggedId, {
      stage: 'applied',
      ...sent,
      vacancy: { title: 'CTO', company: 'Ромашка', url: 'https://hh.ru/vacancy/123456', source: 'hh.ru' },
    });
    const refused = await call(app, 'POST', APPLY, flagged, attempt(extra));
    expect(refused.statusCode).toBe(409);
    expect(refused.json().error).toMatchObject({ code: 'already_applied', details: { applicationId: id } });
    expect(tableRows(databasePath, 'hh_apply_attempts')).toEqual([]);
  });

  it('after a failure the candidate may try the same vacancy again', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const { attemptId } = (await call(app, 'POST', APPLY, flagged, attempt())).json().data;
    await call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, { outcome: 'failed', failureCode: 'no_button' });
    expect((await call(app, 'POST', APPLY, flagged, attempt())).statusCode).toBe(201);
  });

  it('B922: отклик рукой закрепляет вакансию до отправки, автоотклик её больше не берёт', async () => {
    const { app, databasePath } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    expect((await call(app, 'POST', APPLY, flagged, attempt())).statusCode).toBe(201);
    const rows = tableRows(databasePath, 'candidate_vacancy_sends') as {
      candidate_id: string;
      vacancy_key: string;
    }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows).toEqual(rows.map((row) => ({ ...row, owner_id: 'by-hand' })));
    expect(rows.map((row) => row.vacancy_key)).toContain(
      vacancyKeyHash(rows[0]!.candidate_id, 'hh:123456'),
    );
  });

  it('B922: приложение уже отправляет эту вакансию на другой площадке: рукой на hh.ru не начать', async () => {
    const { app, databasePath } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    await call(app, 'POST', APPLY, flagged, attempt());
    const [{ candidate_id: candidateId }] = tableRows(databasePath, 'candidate_vacancy_sends') as [{ candidate_id: string }];
    const actions = new SqliteCandidateActionRepository({ databasePath });
    const now = new Date().toISOString();
    actions.reserveVacancy(candidateId, 'auto-1', ['hh:777'], now);
    actions.recordReceipt({
      id: 'auto-1', batchId: 'auto-1', candidateId, platform: 'linkedin', actionKind: 'linkedin_easy_apply', status: 'pending', executedAt: now,
    });
    const refused = await call(app, 'POST', APPLY, flagged, attempt({ vacancyId: '777' }));
    expect([refused.statusCode, refused.json().error.code]).toEqual([409, 'hh_apply_in_progress']);
    actions.close();
  });

  it.each([
    ['attempted', 'no_confirmation'],
    ['failed', 'check_not_sent'],
  ] as const)('B922: %s, %s — отклик рукой только по слову кандидата', async (status, failureCode) => {
    const { app, databasePath } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    expect((await call(app, 'POST', APPLY, flagged, attempt())).statusCode).toBe(201);
    const [{ candidate_id: candidateId }] = tableRows(databasePath, 'candidate_vacancy_sends') as [{ candidate_id: string }];
    const actions = new SqliteCandidateActionRepository({ databasePath });
    cleanups.push(() => actions.close());
    const executedAt = new Date().toISOString();
    actions.reserveVacancy(candidateId, 'auto-1', ['hh:777'], executedAt);
    actions.recordReceipt({
      id: 'auto-1', batchId: 'auto-1', candidateId, platform: 'hh', actionKind: 'hh_apply', status, failureCode, executedAt,
    });
    const send = (extra: object = {}) => call(app, 'POST', APPLY, flagged, attempt({ vacancyId: '777', ...extra }));
    const attempts = () => tableRows(databasePath, 'hh_apply_attempts').length;
    // Прежнее приложение этот код знает и показывает «hh.ru не подтвердил отклик».
    const refused = await send();
    expect([refused.statusCode, refused.json().error.code]).toEqual([409, 'no_confirmation']);
    expect(attempts()).toBe(1);
    expect((await send({ repeat: true })).statusCode).toBe(201);
    expect(attempts()).toBe(2);
    // Другой вакансии вопрос не касается.
    expect((await send({ vacancyId: '888' })).statusCode).toBe(201);
  });

  it('B922: hh.ru показал закрытую вакансию — в архив уходит только её неотправленный отклик', async () => {
    const { app, candidateStore, flaggedId } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const card = (id: string, stage: 'saved' | 'applied') =>
      candidateStore.createApplication(flaggedId, {
        stage,
        vacancy: { title: `CTO ${id} ${stage}`, company: 'Acme', url: `https://hh.ru/vacancy/${id}`, source: 'hh' },
      }).id;
    const [closed, neighbour] = [card('123456', 'saved'), card('777', 'saved')];
    const { attemptId } = (await call(app, 'POST', APPLY, flagged, attempt())).json().data;
    const report = { outcome: 'failed', failureCode: 'vacancy_closed' };
    expect((await call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, report)).statusCode).toBe(200);
    expect(candidateStore.getApplication(flaggedId, closed)?.archiveReason).toBe('vacancy_closed');
    expect(candidateStore.getApplication(flaggedId, neighbour)?.stage).toBe('saved');
  });

  it('after a captcha hh.ru gets an hour of pause before the next application', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const { attemptId } = (await call(app, 'POST', APPLY, flagged, attempt())).json().data;
    await call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, { outcome: 'failed', failureCode: 'captcha' });
    const paused = await call(app, 'POST', APPLY, flagged, attempt({ vacancyId: '777' }));
    expect(paused.statusCode).toBe(429);
    expect(paused.json().error.code).toBe('hh_cooldown');
  });

  it('B708: a response finished in the hh.ru window turns the failed attempt into a sent one', async () => {
    const { app, databasePath } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const { attemptId } = (await call(app, 'POST', APPLY, flagged, attempt())).json().data;
    const result = `${APPLY}/${attemptId}/result`;
    await call(app, 'POST', result, flagged, { outcome: 'failed', failureCode: 'captcha' });
    const late = { outcome: 'sent', vacancyId: '123456' };

    expect((await call(app, 'POST', result, other, late)).statusCode).toBe(404);
    expect((await call(app, 'POST', result, flagged, { ...late, vacancyId: '777' })).statusCode).toBe(409);
    expect((await call(app, 'POST', result, flagged, { outcome: 'sent' })).statusCode).toBe(409);
    expect((await call(app, 'POST', result, flagged, { ...late, outcome: 'questionnaire' })).statusCode).toBe(409);
    expect((await call(app, 'POST', result, flagged, late)).statusCode).toBe(200);
    expect((await call(app, 'POST', result, flagged, late)).statusCode).toBe(409);

    expect((await call(app, 'POST', APPLY, flagged, attempt())).json().error.code).toBe('hh_already_applied');
    // Пауза после проверки hh.ru остаётся: код сбоя не стирается.
    expect((await call(app, 'POST', APPLY, flagged, attempt({ vacancyId: '777' }))).json().error.code).toBe(
      'hh_cooldown',
    );
    expect(tableRows(databasePath, 'hh_apply_attempts')).toMatchObject([{ outcome: 'sent', failure_code: 'captcha' }]);
  });

  it('B708: a late response is refused after the deadline and for failures that leave no vacancy window', async () => {
    const { app, databasePath } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const failedWith = async (vacancyId: string, failureCode: string) => {
      const { attemptId } = (await call(app, 'POST', APPLY, flagged, attempt({ vacancyId }))).json().data;
      await call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, { outcome: 'failed', failureCode });
      return () => call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, { outcome: 'sent', vacancyId });
    };
    const noWindow = await failedWith('111', 'no_response_button');
    expect((await noWindow()).statusCode).toBe(409);
    const stale = await failedWith('222', 'popup_missing');
    const database = new DatabaseSync(databasePath);
    database
      .prepare('UPDATE hh_apply_attempts SET finished_at = ?')
      .run(new Date(Date.now() - 16 * 60_000).toISOString());
    database.close();
    expect((await stale()).statusCode).toBe(409);
  });

  it('B868: попытки, остановленные проверкой VPN, в дневной лимит не идут', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    for (let index = 0; index < 15; index += 1) {
      const started = await call(app, 'POST', APPLY, flagged, attempt({ vacancyId: String(2000 + index) }));
      expect(started.statusCode, `attempt ${index}`).toBe(201);
      const { attemptId } = started.json().data;
      await call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, { outcome: 'failed', failureCode: 'hh_vpn_check' });
    }
    expect((await call(app, 'POST', APPLY, flagged, attempt({ vacancyId: '9999' }))).statusCode).toBe(201);
  });

  it('keeps to the daily limit of hh.ru applications', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    for (let index = 0; index < 15; index += 1) {
      const started = await call(app, 'POST', APPLY, flagged, attempt({ vacancyId: String(1000 + index) }));
      expect(started.statusCode, `attempt ${index}`).toBe(201);
    }
    const over = await call(app, 'POST', APPLY, flagged, attempt({ vacancyId: '9999' }));
    expect(over.statusCode).toBe(429);
    expect(over.json().error.code).toBe('hh_daily_limit_reached');
  });
});

describe('B704: hh.ru vacancy number from its address', () => {
  it('takes only hh.ru vacancy pages', () => {
    expect(hhVacancyIdFromUrl('https://hh.ru/vacancy/123456')).toBe('123456');
    expect(hhVacancyIdFromUrl('https://spb.hh.ru/vacancy/77/')).toBe('77');
    expect(hhVacancyIdFromUrl('http://hh.ru/vacancy/1')).toBeNull();
    expect(hhVacancyIdFromUrl('https://hh.ru.evil.com/vacancy/1')).toBeNull();
    expect(hhVacancyIdFromUrl('https://hh.ru/employer/1')).toBeNull();
    expect(hhVacancyIdFromUrl('not a url')).toBeNull();
    expect(hhVacancyIdFromUrl(null)).toBeNull();
  });
});

describe('B787: согласие по поручению', () => {
  const CONSENT = { text: 'Согласен на обработку персональных данных', url: 'https://hh.ru/policy' };
  const JOURNAL = '/api/v1/candidate/apply-consents';

  async function start() {
    const { app, databasePath } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const { attemptId, consent } = (await call(app, 'POST', APPLY, flagged, attempt())).json().data;
    expect(consent).toBe(true);
    const finish = (result: Record<string, unknown>) =>
      call(app, 'POST', `${APPLY}/${attemptId}/result`, flagged, result);
    const entries = async () => (await call(app, 'GET', JOURNAL, flagged)).json().data.entries;
    return { app, databasePath, finish, entries };
  }

  it('галочка пишется в запечатанный журнал с действующим поручением', async () => {
    const { finish, entries, databasePath } = await start();
    const sent = { outcome: 'sent', consents: [CONSENT], employer: 'Ромашка', applicationId: 'foreign' };
    expect((await finish(sent)).statusCode).toBe(200);
    expect((await finish(sent)).statusCode).toBe(409);
    expect(await entries()).toMatchObject([
      {
        host: 'hh.ru',
        employer: 'Ромашка',
        applicationId: null,
        checkboxText: CONSENT.text,
        policyUrl: CONSENT.url,
        mandateVersion: APPLY_MANDATE_VERSION,
        results: [{ result: 'sent' }],
      },
    ]);
    expect(JSON.stringify(tableRows(databasePath, 'apply_consent_journal'))).not.toContain(CONSENT.text);
  });

  it('неподтверждённая отправка записана, поздний отклик дописывает результат', async () => {
    const { finish, entries } = await start();
    await finish({ outcome: 'failed', failureCode: 'no_confirmation', consents: [CONSENT] });
    expect((await entries())[0].results).toMatchObject([{ result: 'unconfirmed' }]);
    expect((await finish({ outcome: 'sent', vacancyId: '123456' })).statusCode).toBe(200);
    expect((await entries())[0].results).toMatchObject([{ result: 'unconfirmed' }, { result: 'sent' }]);
  });

  it.each(['http://hh.ru/policy', 'javascript:alert(1)'])('ссылка на политику только https: %s', async (url) => {
    const { finish, entries } = await start();
    expect((await finish({ outcome: 'sent', consents: [{ ...CONSENT, url }] })).statusCode).toBe(400);
    expect(await entries()).toEqual([]);
  });

  it('отклик не ушёл — согласие не записано; already_applied закрывает повтор', async () => {
    const { app, finish, entries } = await start();
    await finish({ outcome: 'failed', failureCode: 'already_applied', consents: [CONSENT] });
    expect(await entries()).toEqual([]);
    const again = await call(app, 'POST', APPLY, flagged, attempt());
    expect(again.json().error.code).toBe('hh_already_applied');
  });
});

describe('B787: копия резюме hh.ru под вакансию', () => {
  const COPY = { sourceId: 'abc123', knownIds: ['abc123'], copyId: 'copy1', stage: 'hidden' };
  const put = (app: App, copy: unknown) => call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy });

  it('хранится за вакансией, переживает новое чтение резюме и снимается', async () => {
    const { app } = await setup();
    expect((await put(app, COPY)).statusCode).toBe(409);
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    expect((await put(app, COPY)).json().data.copy).toEqual(COPY);
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    const read = async (query: string) => (await call(app, 'GET', `${RESUMES}${query}`, flagged)).json().data;
    expect((await read('?vacancyId=v-1')).copy).toEqual(COPY);
    // Неотправленная копия того же исходного предлагается другой вакансии (перепривязка).
    expect((await read('?vacancyId=v-2')).copy).toEqual(COPY);
    expect((await read('')).copies).toBeUndefined();
    expect((await put(app, null)).json().data.copy).toBeUndefined();
  });

  it('копия перепривязывается к новой вакансии и у прежней больше не числится', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    await put(app, COPY);
    const moved = await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-2', copy: COPY });
    expect(moved.json().data.copy).toEqual(COPY);
    const v1 = (await call(app, 'GET', `${RESUMES}?vacancyId=v-1`, flagged)).json().data;
    // У v-1 своей копии нет — ей та же предлагается снова, пока отклик не ушёл; записи у v-1 нет.
    expect(v1.copy).toEqual(COPY);
  });

  it('копия, с которой отклик ушёл, другой вакансии не предлагается', async () => {
    const { app } = await setup();
    const resumes = [...SNAPSHOT.resumes, { id: 'copy1', title: 'Копия' }];
    await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes });
    await readWholeCopy(app, resumes);
    await call(app, 'PUT', `${RESUMES}/copy`, flagged, {
      vacancyId: '123456',
      copy: { ...COPY, stage: 'ready' },
    });
    const started = (await call(app, 'POST', APPLY, flagged, attempt({ resumeId: 'copy1' }))).json().data;
    await call(app, 'POST', `${APPLY}/${started.attemptId}/result`, flagged, { outcome: 'sent' });
    const other = (await call(app, 'GET', `${RESUMES}?vacancyId=v-2`, flagged)).json().data;
    expect(other.copy).toBeUndefined();
  });

  it.each([
    { ...COPY, copyId: 'abc123' },
    { ...COPY, copyId: undefined },
    { ...COPY, knownIds: ['zzz'] },
    { ...COPY, stage: 'x' },
  ])('не принимает чужое или неполное: %j', async (copy) => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, SNAPSHOT);
    expect((await put(app, copy)).statusCode).toBe(400);
  });

  it('незаполненной копией отклик не начинается', async () => {
    const { app } = await setup();
    const resumes = [...SNAPSHOT.resumes, { id: 'copy1', title: 'Копия' }];
    await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes });
    await readWholeCopy(app, resumes);
    await put(app, COPY);
    const refused = await call(app, 'POST', APPLY, flagged, attempt({ resumeId: 'copy1' }));
    expect([refused.statusCode, refused.json().error.code]).toEqual([409, 'hh_copy_not_ready']);
    await put(app, { ...COPY, stage: 'ready' });
    expect((await call(app, 'POST', APPLY, flagged, attempt({ resumeId: 'copy1' }))).json().error?.code).not.toBe('hh_copy_not_ready');
  });
});

describe('B868: испорченной копией отклик не уходит', () => {
  const COPY = { sourceId: 'abc123', knownIds: ['abc123'], copyId: 'copy1', stage: 'ready' };
  const PLACE = { employer: 'Ромашка', title: 'CTO', period: '2020', text: 'Вёл платформу' };
  const resumes = [...SNAPSHOT.resumes, { id: 'copy1', title: 'Копия' }];
  const read = (places: (typeof PLACE)[]) => ({
    resumes,
    selected: {
      id: 'copy1',
      title: 'Копия',
      text: 't',
      sections: { title: 'Копия', about: '', skills: [], places, placesComplete: true },
    },
    vacancyId: 'v-1',
  });
  const copyOf = async (app: App, vacancyId: string) =>
    (await call(app, 'GET', `${RESUMES}?vacancyId=${vacancyId}`, flagged)).json().data.copy;
  const refusal = async (app: App, resumeId: string) =>
    (await call(app, 'POST', APPLY, flagged, attempt({ resumeId }))).json().error?.code;

  async function withCopy(places: (typeof PLACE)[] = [PLACE]) {
    const built = await setup();
    await call(built.app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes });
    await call(built.app, 'PUT', RESUMES, flagged, read(places));
    await call(built.app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: COPY });
    return built;
  }

  it('две версии одного места в прочитанной копии — не готова, пока чтение не покажет одну', async () => {
    const { app } = await withCopy([PLACE, { ...PLACE, text: 'Вырастил платформу' }]);
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
    expect(await copyOf(app, 'v-1')).toMatchObject({ copyId: 'copy1', stage: 'hidden' });
    await call(app, 'PUT', RESUMES, flagged, read([PLACE]));
    expect(await copyOf(app, 'v-1')).toMatchObject({ stage: 'ready' });
    expect(await refusal(app, 'copy1')).toBeUndefined();
  });

  it('в копии мест не столько, сколько в исходном резюме, — не готова', async () => {
    const { app } = await withCopy();
    const whole = (id: string, places: (typeof PLACE)[]) => ({
      id,
      title: 'CTO',
      text: 't',
      sections: { title: 'CTO', about: '', skills: [], places, placesComplete: true },
    });
    const put = (source: (typeof PLACE)[]) =>
      call(app, 'PUT', RESUMES, flagged, {
        ...read([PLACE]),
        selected: whole('copy1', [PLACE]),
        contents: [whole('abc123', source)],
      });
    await put([PLACE, { ...PLACE, employer: 'Банк' }]);
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
    await put([PLACE]);
    expect(await refusal(app, 'copy1')).toBeUndefined();
  });

  it('копия, прочитанная не целиком, не готова', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes });
    await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: COPY });
    const cut = read([PLACE]);
    const sections = { ...cut.selected.sections, placesComplete: false };
    await call(app, 'PUT', RESUMES, flagged, { ...cut, selected: { ...cut.selected, sections } });
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
  });

  const TWICE = [PLACE, { ...PLACE, text: 'Вырастил платформу' }];
  const view = async (app: App, query: string) =>
    (await call(app, 'GET', `${RESUMES}${query}`, flagged)).json().data;
  const ids = (data: { resumes: { id: string }[] }) => data.resumes.map((item) => item.id);

  it('копия с двумя версиями не предлагается ни своей вакансии, ни чужой', async () => {
    const { app } = await withCopy(TWICE);
    for (const query of ['?vacancyId=v-1', '?vacancyId=v-2', '']) {
      const data = await view(app, query);
      // Список остаётся как на hh.ru: по нему отправка различает одноимённые резюме.
      expect(ids(data)).toContain('copy1');
      expect(data.selected?.id).not.toBe('copy1');
      expect(data.spoiled).toEqual(['copy1']);
    }
    // Своей вакансии запись остаётся: по ней приложение делает чистую взамен.
    expect((await view(app, '?vacancyId=v-1')).copy).toMatchObject({ copyId: 'copy1', stage: 'hidden' });
    expect((await view(app, '?vacancyId=v-2')).copy).toBeUndefined();
  });

  it('выбранная вакансии копия с двумя версиями заменяется её исходным', async () => {
    const { app } = await withCopy(TWICE);
    await call(app, 'PUT', `${RESUMES}/choice`, flagged, { vacancyId: 'v-1', resumeId: 'copy1' });
    expect((await view(app, '?vacancyId=v-1')).selected.id).toBe('abc123');
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
  });

  it('заменённая копия не предлагается и после того, как запись заняла чистая', async () => {
    const { app } = await withCopy();
    const next = { ...COPY, copyId: 'copy2', replaces: 'copy1' };
    const saved = await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: next });
    expect(saved.statusCode).toBe(200);
    const listed = [...resumes, { id: 'copy2', title: 'Копия 2' }];
    await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes: listed });
    const data = await view(app, '?vacancyId=v-1');
    expect(ids(data)).toEqual(['abc123', 'def456', 'copy1', 'copy2']);
    expect(data.spoiled).toEqual(['copy1']);
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
  });

  const unflagged = () => {
    const { sections, ...content } = read([PLACE]).selected;
    const { placesComplete: _flag, ...old } = sections;
    return { ...read([PLACE]), selected: { ...content, sections: old } };
  };

  it('копия, прочитанная без отметки о всех местах, не годится, пока не перечитана', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes });
    await call(app, 'PUT', RESUMES, flagged, unflagged());
    await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: COPY });
    expect(await copyOf(app, 'v-1')).toMatchObject({ stage: 'hidden' });
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
    await call(app, 'PUT', RESUMES, flagged, read([PLACE]));
    expect(await copyOf(app, 'v-1')).toMatchObject({ stage: 'ready' });
    expect(await refusal(app, 'copy1')).toBeUndefined();
  });

  it('исходное прочитано без отметки и в нём было чему свернуться — копия ждёт перечитывания', async () => {
    const three = [PLACE, { ...PLACE, employer: 'Банк' }, { ...PLACE, employer: 'Завод' }];
    const content = (id: string, flag: { placesComplete?: true }) => ({
      id,
      title: 'CTO',
      text: 't',
      sections: { title: 'CTO', about: '', skills: [], places: three, ...flag },
    });
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, { resumes, selected: content('abc123', {}) });
    const copyRead = content('copy1', { placesComplete: true });
    await call(app, 'PUT', RESUMES, flagged, { resumes, selected: copyRead, vacancyId: 'v-1' });
    await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: COPY });
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
    await call(app, 'PUT', RESUMES, flagged, {
      resumes,
      selected: copyRead,
      contents: [content('abc123', { placesComplete: true })],
      vacancyId: 'v-1',
    });
    expect(await refusal(app, 'copy1')).toBeUndefined();
  });

  it('новая копия вместо прежней помнит, откуда взялась, а прежнюю больше не предлагают', async () => {
    const { app } = await setup();
    const three = [...resumes, { id: 'copy2', title: 'Копия' }];
    await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes: three });
    await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: COPY });
    const next = { ...COPY, copyId: 'copy2', replaces: 'copy1', afterDamage: true, sourcePlaces: 2 };
    const put = await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: next });
    expect(put.statusCode).toBe(200);
    const data = (await call(app, 'GET', `${RESUMES}?vacancyId=v-1`, flagged)).json().data;
    expect(data.copy).toMatchObject({ copyId: 'copy2', afterDamage: true, sourcePlaces: 2 });
    expect(data.spoiled).toEqual(['copy1']);
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
  });

  it('копия, которую сервер не читал, не годится', async () => {
    const { app } = await setup();
    await call(app, 'PUT', RESUMES, flagged, { ...SNAPSHOT, resumes });
    await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: COPY });
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
  });

  it('число мест сверяется с последним чтением исходного, а не с прежним выбранным', async () => {
    const whole = (id: string, places: (typeof PLACE)[]) => ({
      id,
      title: 'CTO',
      text: 't',
      sections: { title: 'CTO', about: '', skills: [], places, placesComplete: true },
    });
    const two = [PLACE, { ...PLACE, employer: 'Банк' }];
    const { app } = await setup();
    const selected = whole('abc123', [PLACE]);
    await call(app, 'PUT', RESUMES, flagged, { resumes, selected });
    await call(app, 'PUT', RESUMES, flagged, {
      resumes,
      selected: whole('copy1', two),
      contents: [whole('abc123', two)],
      vacancyId: 'v-1',
    });
    await call(app, 'PUT', `${RESUMES}/copy`, flagged, { vacancyId: 'v-1', copy: COPY });
    expect(await refusal(app, 'copy1')).toBeUndefined();
  });

  it('неподтверждённая запись возвращает копию в «не готова»', async () => {
    const { app } = await withCopy();
    const mark = (resumeId: string) =>
      call(app, 'PUT', `${RESUMES}/copy/unsettled`, flagged, { resumeId });
    expect((await mark('copy1')).statusCode).toBe(200);
    expect(await copyOf(app, 'v-1')).toMatchObject({ stage: 'hidden' });
    expect(await refusal(app, 'copy1')).toBe('hh_copy_not_ready');
    // Не копия — отметка ничего не меняет.
    expect((await mark('abc123')).statusCode).toBe(200);
    expect(await refusal(app, 'abc123')).toBeUndefined();
  });

  it('другая вакансия, выбравшая неготовую копию, видит её начатой', async () => {
    const { app } = await withCopy();
    await call(app, 'PUT', `${RESUMES}/copy/unsettled`, flagged, { resumeId: 'copy1' });
    await call(app, 'PUT', `${RESUMES}/choice`, flagged, { vacancyId: 'v-2', resumeId: 'copy1' });
    expect(await copyOf(app, 'v-2')).toMatchObject({ copyId: 'copy1', stage: 'hidden' });
  });
});

describe('B868: чужая копия как общее выбранное резюме', () => {
  it('другой вакансии показывается исходное, а не переписанная под чужую копия', async () => {
    const { app } = await setup();
    const resumes = [...SNAPSHOT.resumes, { id: 'copy1', title: 'Копия' }];
    const selected = { id: 'copy1', title: 'Копия', text: 't' };
    await call(app, 'PUT', RESUMES, flagged, { resumes, selected });
    await call(app, 'PUT', `${RESUMES}/copy`, flagged, {
      vacancyId: 'v-1',
      copy: { sourceId: 'abc123', knownIds: ['abc123'], copyId: 'copy1', stage: 'ready' },
    });
    const read = async (vacancyId: string) =>
      (await call(app, 'GET', `${RESUMES}?vacancyId=${vacancyId}`, flagged)).json().data;
    expect((await read('v-2')).selected.id).toBe('abc123');
    expect((await read('v-1')).selected.id).toBe('copy1');
  });
});
