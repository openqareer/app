import { letterTextHash } from '../domain/letterFactCheck';
import { HH_DELIVERY_RECEIPT, markApplicationApplied } from '../candidate/candidateActionExecutor';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { AUTO_APPLY_PROTOCOL } from '../../shared/autoApply';
import { SqliteCapabilityConsentStore } from '../auth/capabilityConsentStore';
import { APPLY_MANDATE_VERSION } from '../candidate/applyMandate';
import { stopPlatform } from '../candidate/autoApplyStops';
import { SqliteCandidateActionRepository } from '../candidate/sqliteCandidateActionRepository';
import { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { autoApplyRuleKey } from '../domain/autoApply';
import { createB640Harness, poolItem, type HarnessUser } from '../testHelpers/b640VacancyHarness';
import type { ResumeDraft } from '../domain/resumeDraft';
import { seedResume } from '../testHelpers/letterApprovalHarness';

const CLAIM = '/api/v1/candidate/b640/auto-apply/claim';
const CHECKS = '/api/v1/candidate/b640/auto-apply/checks';
const STATE = '/api/v1/candidate/automation';
const checkUrl = (taskId: string) => `/api/v1/candidate/b640/auto-apply/${taskId}/check`;
const resultUrl = (taskId: string) => `/api/v1/candidate/b640/auto-apply/${taskId}/result`;
const KEY = Buffer.alloc(32, 8);
const ROLES = ['Инженер данных'];
const HH_URL = 'https://hh.ru/vacancy/101';
const HH_CONFIRM = '/api/v1/candidate/hh/resumes/auto-apply';

interface HhConfirmable { readonly id: string; readonly state: string; readonly mark?: string }

const hhSections = (text = 'Вёл хранилище данных\nСократил расходы на 40 %') => ({
  title: 'Инженер данных', about: 'О себе', skills: ['SQL', 'Python'], placesComplete: true,
  places: [{ employer: 'Ромашка', title: 'Инженер', period: '2020 — по настоящее время', text }],
});

const closers: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const close of closers.splice(0).reverse()) await close();
});

function clusterOf(id: string, url = HH_URL) {
  const { cluster } = poolItem({ id, title: 'Инженер данных', company: 'Ромашка' });
  const sourceType = url === HH_URL ? 'hh' : 'linkedin';
  return { ...cluster, primaryUrl: url, sources: [{ sourceId: sourceType, sourceType, sourceUrl: url }] };
}

async function setup(options: { readonly primaryUrl?: string; readonly usernames?: readonly string[]; readonly plan?: 'enterprise' | 'pro'; readonly mandate?: string | boolean; readonly letter?: string; readonly confirmHh?: boolean } = {}) {
  const harness = await createB640Harness({
    pool: () => [],
    billing: true,
    autoApplyUsernames: options.usernames ?? ['flagged.test'],
    engine: {
      getActiveCluster: (id: string) => clusterOf(id, options.primaryUrl), getVacancy: () => undefined,
      loadVacancyDescription: async () => ({ status: 'not_found' }),
    },
    ...(options.letter ? { coverLetterWriter: { writeCoverLetter: async () => ({ body: options.letter!, stage: 'openai:gpt-test' }) } } : {}),
  });
  closers.push(harness.close);
  const database = new DatabaseSync(harness.databasePath);
  database
    .prepare("UPDATE users SET is_test = 0, subscription_tier = ?, subscription_status = 'active'")
    .run(options.plan ?? 'enterprise');
  database.close();
  const stores = { databasePath: harness.databasePath, encryptionKey: KEY };
  const repository = new SqliteCandidateAutomationRepository(stores);
  const hh = new SqliteHhSessionRepository(stores);
  const consents = new SqliteCapabilityConsentStore({ databasePath: harness.databasePath });
  closers.push(() => repository.close(), () => hh.close(), () => consents.close());
  const candidateId = harness.candidateIds['flagged.test'];
  if (options.mandate !== false) {
    consents.recordConsent({ userId: candidateId, capability: 'actions_on_behalf', versionId: typeof options.mandate === 'string' ? options.mandate : APPLY_MANDATE_VERSION });
  }
  hh.saveSnapshot(candidateId, {
    resumes: [{ id: 'abc123', title: 'Инженер данных' }],
    selected: { id: 'abc123', title: 'Инженер данных', text: 'Опыт', sections: hhSections(), visibility: 'visible', checkedAt: new Date().toISOString() },
    readAt: new Date().toISOString(),
  } as never);
  const hhResumes = async () => (await harness.get(HH_CONFIRM, 'flagged.test')).json().data.resumes as HhConfirmable[];
  const confirmHh = (body: object) =>
    harness.app.inject({ method: 'PUT', url: HH_CONFIRM, headers: { authorization: `Bearer ${harness.tokens['flagged.test']}` }, payload: body });
  /** Подтверждает показанное сейчас: после правки опыта в профиле это нужно заново. */
  const confirmShown = async () => {
    const [shown] = await hhResumes();
    expect((await confirmHh({ confirmed: true, resumeId: 'abc123', mark: shown!.mark })).statusCode).toBe(200);
  };
  if (options.confirmHh !== false) await confirmShown();
  for (const key of ['drafts', 'send_after_approval', 'notifications'] as const) {
    repository.acceptConsent(candidateId, key, 'B452-1', key);
  }
  repository.saveSettings(candidateId, {
    enabled: true,
    mode: 'approval_required',
    rules: { roles: ROLES, minimumMatchPercent: 80, platforms: ['hh'], excludeStopCompanies: true },
  });
  // Круглосуточное окно: тест не зависит от часа запуска.
  const scheduler = repository.schedulerRepository;
  const allDay = { start: '00:00', end: '23:59', days: [0, 1, 2, 3, 4, 5, 6] };
  scheduler.saveSchedule(candidateId, {
    ...scheduler.getSchedule(candidateId),
    sendWindows: { hh: allDay, linkedin: allDay, site: allDay },
    quietWindows: [],
  });
  const card = harness.candidates.createApplication(candidateId, {
    clusterId: 'c1',
    stage: 'saved',
    draft: true,
    manualVacancy: { title: 'Инженер данных', company: 'Ромашка', url: HH_URL, source: 'hh.ru' },
  });
  const item = repository.addQueueItem(
    candidateId,
    {
      clusterId: 'c1', applicationId: card.id, platform: 'hh', title: 'Инженер данных', role: 'Инженер данных',
      company: 'Ромашка', targetUrl: HH_URL, requirements: { matched: 3, total: 4 }, letterText: 'Письмо',
      materials: [], ruleKey: autoApplyRuleKey(ROLES), fit: 90,
    },
    'today',
    false,
  );
  // Первый отклик ждёт обычную паузу после одобрения (до 9 минут): здесь она уже прошла.
  const approvedAt = new Date(Date.now() - 20 * 60_000).toISOString();
  const approve = () => repository.transitionQueueItem(candidateId, item.id, 'approve', approvedAt);
  const passPause = () => scheduler.setRuntime(candidateId, { nextSendAt: approvedAt });
  const claim = async (user: HarnessUser = 'flagged.test') => (await harness.post(CLAIM, { protocol: AUTO_APPLY_PROTOCOL }, user)).json().data;
  const resume = (query = '') =>
    harness.app.inject({
      method: 'DELETE', url: `${STATE}/pause${query}`, headers: { authorization: `Bearer ${harness.tokens['flagged.test']}` },
    });
  return { ...harness, repository, hh, candidateId, card, item, approve, passPause, claim, resume, hhResumes, confirmHh, confirmShown };
}

describe('автоотклики приложению', () => {
  it('режим письма сохраняется с правилами; «сразу» — только с отдельным согласием', async () => {
    const h = await setup();
    const put = (mode: string, extra: object = {}) =>
      h.app.inject({
        method: 'PUT', url: `${STATE}/rules`, headers: { authorization: `Bearer ${h.tokens['flagged.test']}` },
        payload: { roles: ROLES, minimumMatchPercent: 80, platforms: ['hh'], excludeStopCompanies: true, mode, ...extra },
      });
    expect((await put('automatic')).json().error.code).toBe('automatic_consent_required');
    const { rules, mode } = h.repository.getSettings(h.candidateId);
    h.repository.saveSettings(h.candidateId, { enabled: false, mode, rules });
    expect((await put('automatic', { acceptAutomatic: true })).json().data.settings).toMatchObject({
      mode: 'automatic', enabled: false,
    });
    expect(h.repository.hasActiveConsent(h.candidateId, 'automatic_submission')).toBe(true);
    expect((await put('approval_required')).json().data.settings.mode).toBe('approval_required');
    expect((await put('drafts_only')).statusCode).toBe(400);
  });

  it('без имени в списке адресов нет, а в состоянии автоотклики не включены', async () => {
    const empty = await setup({ confirmHh: false, usernames: [] });
    expect((await empty.post(CLAIM, {}, 'flagged.test')).statusCode).toBe(404);
    expect((await empty.get(STATE, 'flagged.test')).json().data.autoApply).toBeNull();

    const listed = await setup();
    expect((await listed.post(CLAIM, {}, 'other.test')).statusCode).toBe(404);
    expect((await listed.post(CLAIM, {})).statusCode).toBe(404);
    expect((await listed.get(STATE, 'other.test')).json().data.autoApply).toBeNull();
    expect((await listed.get(STATE, 'flagged.test')).json().data.autoApply).toEqual({
      stop: null, unconfirmed: null, unanswered: 0, waiting: { count: 1, company: 'Ромашка', applicationId: listed.card.id }, waitingForApp: 0,
    });
  });

  it('принявшему v1.2 автоотклики выдаются и после выхода v1.3', async () => {
    const h = await setup({ mandate: 'actions_on_behalf-v1.2', usernames: ['*'] });
    h.approve();
    expect((await h.claim()).task).not.toBeNull();
  });

  it.each([
    ['поручения нет', true, { mandate: false }, 'apply_mandate_required'],
    ['поручение прежнее', true, { mandate: 'actions_on_behalf-v1.1' }, 'apply_mandate_required'],
    ['тариф не Max', true, { plan: 'pro' }, 'max_plan_required'],
    ['автоотклики выключены', false, {}, null],
  ] as const)('открыто всем, но %s: одобренный отклик не выдаётся', async (_name, enabled, options, code) => {
    const h = await setup({ ...options, usernames: ['*'] });
    h.approve();
    if (!enabled) h.repository.saveSettings(h.candidateId, { ...h.repository.getSettings(h.candidateId), enabled });
    expect((await h.claim()).task).toBeNull();
    const { autoApply } = (await h.get(STATE, 'flagged.test')).json().data;
    expect(autoApply.stop?.code ?? null).toBe(code);
  });

  it('открыто всем: с поручением, Max и включёнными автооткликами отклик выдаётся', async () => {
    const h = await setup({ usernames: ['*'] });
    h.approve();
    expect((await h.claim()).task).toMatchObject({ platform: 'hh' });
  });

  it('в списке одно несуществующее имя: закрыто всем', async () => {
    const h = await setup({ confirmHh: false, usernames: ['auto-apply-off'] });
    h.approve();
    expect((await h.post(CLAIM, { protocol: AUTO_APPLY_PROTOCOL }, 'flagged.test')).statusCode).toBe(404);
    // Окно «Сменить резюме» по этому ответу не показывает ничего об автооткликах.
    expect((await h.get(HH_CONFIRM, 'flagged.test')).statusCode).toBe(404);
    expect((await h.get(STATE, 'flagged.test')).json().data.autoApply).toBeNull();
  });

  it('LinkedIn: старому приложению не выдаётся, шаг кандидата виден и снимается «Продолжить»', async () => {
    const h = await setup();
    const { rules, mode } = h.repository.getSettings(h.candidateId);
    h.repository.saveSettings(h.candidateId, { enabled: true, mode, rules: { ...rules, platforms: ['hh', 'linkedin'] } });
    const queued = h.repository.addQueueItem(
      h.candidateId,
      { ...h.item.payload, clusterId: 'c2', platform: 'linkedin', targetUrl: 'https://www.linkedin.com/jobs/view/501' },
      'today',
      false,
    );
    const past = new Date(Date.now() - 20 * 60_000).toISOString();
    h.repository.transitionQueueItem(h.candidateId, h.item.id, 'remove', past);
    h.repository.transitionQueueItem(h.candidateId, queued.id, 'approve', past);
    const user = 'flagged.test' as const;
    expect((await h.post(CLAIM, { platforms: ['other'] }, user)).statusCode).toBe(400);
    expect((await h.claim()).task).toBeNull();

    const both = async () => (await h.post(CLAIM, { platforms: ['hh', 'linkedin'], protocol: AUTO_APPLY_PROTOCOL }, user)).json().data;
    // Своего резюме нет: файл, который хранит LinkedIn, за кандидата не прикладываем.
    expect((await both()).task).toBeNull();
    seedResume(h.candidates, h.candidateId, 'Инженер данных');
    await h.confirmShown();
    h.passPause();
    const { task, claimId } = await both();
    expect(task).toMatchObject({ taskId: queued.id, platform: 'linkedin', jobId: '501', resume: { kind: 'targeted' } });

    const check = (body: object, who: HarnessUser = user) => h.post(checkUrl(task.taskId), body, who);
    expect((await check({ claimId })).json().data).toEqual({ send: true });
    expect((await check({})).statusCode).toBe(400);
    expect((await check({ claimId }, 'other.test')).statusCode).toBe(404);
    expect((await check({ claimId: '2026-01-01T00:00:00.000Z' })).json().data).toEqual({ send: false });
    const stopped = await h.post(resultUrl(task.taskId), { outcome: 'failed', failureCode: 'captcha', submitted: false, claimId }, user);
    expect(stopped.statusCode).toBe(200);
    const stop = async () => (await h.get(STATE, user)).json().data.autoApply.stop;
    expect(await stop()).toEqual({ code: 'linkedin_captcha', platform: 'linkedin', company: null, applicationId: null });

    // Без названия площадки и с другой площадкой остановка LinkedIn остаётся видна.
    for (const query of ['', '?platform=hh']) {
      expect((await h.resume(query)).statusCode).toBe(200);
      expect((await stop()).code).toBe('linkedin_captcha');
    }
    expect((await h.resume('?platform=other')).statusCode).toBe(400);
    await h.resume('?platform=linkedin');
    expect(await stop()).toBeNull();
    expect(h.repository.getQueueItem(h.candidateId, queued.id)?.status).toBe('approved');
  });

  it('неодобренное письмо не выдаётся, одобренное уходит один раз и закрывается квитанцией', async () => {
    const h = await setup();
    expect((await h.claim()).task).toBeNull();
    h.approve();
    expect((await h.get(STATE, 'flagged.test')).json().data.autoApply.waiting).toBeNull();

    const { task } = await h.claim();
    expect(task).toEqual({
      taskId: h.item.id, platform: 'hh', vacancyId: '101', resumeId: 'abc123', resumeTitle: 'Инженер данных', letter: 'Письмо',
    });
    expect((await h.claim()).task).toBeNull();

    const sent = await h.post(resultUrl(task.taskId), { outcome: 'sent' }, 'flagged.test');
    expect(sent.statusCode).toBe(200);
    expect(h.candidates.getApplication(h.candidateId, h.card.id)).toMatchObject({ stage: 'applied' });
    expect(h.repository.getQueueItem(h.candidateId, h.item.id)?.status).toBe('sent');
    const again = await h.post(resultUrl(task.taskId), { outcome: 'sent' }, 'flagged.test');
    expect(again.statusCode).toBe(409);
    expect(again.json().error.code).toBe('auto_apply_task_closed');
    expect((await h.claim()).task).toBeNull();
  });

  it('старое приложение заданий не получает: ничего не списано, причина видна и уходит с обновлением', async () => {
    const h = await setup();
    h.approve();
    for (const body of [{}, { platforms: ['hh', 'linkedin'] }, { platforms: ['hh'], protocol: AUTO_APPLY_PROTOCOL - 1 }]) {
      expect((await h.post(CLAIM, body, 'flagged.test')).json().data).toMatchObject({ task: null });
    }
    const stop = async () => (await h.get(STATE, 'flagged.test')).json().data.autoApply.stop;
    expect(await stop()).toEqual({ code: 'app_update_required', company: null, applicationId: null });
    expect(h.repository.getQueueItem(h.candidateId, h.item.id)?.status).toBe('approved');
    expect((await h.claim()).task).toMatchObject({ taskId: h.item.id });
  });

  it('после обновления приложения просьба обновить уходит и при пустой очереди', async () => {
    const h = await setup();
    h.approve();
    await h.post(CLAIM, {}, 'flagged.test');
    const stop = async () => (await h.get(STATE, 'flagged.test')).json().data.autoApply.stop;
    expect((await stop()).code).toBe('app_update_required');
    // Приложение обновили, а очередь пуста: строка всё равно уходит.
    h.repository.transitionQueueItem(h.candidateId, h.item.id, 'remove', new Date().toISOString());
    expect((await h.claim()).task).toBeNull();
    expect(await stop()).toBeNull();
  });

  it('прежнее поручение «по моей команде» автоотправку не разрешает', async () => {
    const h = await setup({ mandate: 'actions_on_behalf-v1.1' });
    h.approve();
    expect((await h.claim()).task).toBeNull();
    expect((await h.get(STATE, 'flagged.test')).json().data.autoApply.stop.code).toBe('apply_mandate_required');
  });

  it('два одновременных запроса получают одно задание', async () => {
    const h = await setup();
    h.approve();
    const claims = await Promise.all([h.claim(), h.claim(), h.claim()]);
    expect(claims.filter(({ task }) => task !== null)).toHaveLength(1);
  });

  it('капча останавливает очередь, и кандидат видит причину', async () => {
    const h = await setup();
    h.approve();
    const { task } = await h.claim();
    await h.post(resultUrl(task.taskId), { outcome: 'failed', failureCode: 'captcha' }, 'flagged.test');

    expect((await h.get(STATE, 'flagged.test')).json().data.autoApply.stop).toEqual({
      code: 'captcha', platform: 'hh', company: 'Ромашка', applicationId: h.card.id,
    });
    expect((await h.claim()).task).toBeNull();
    expect(h.candidates.getApplication(h.candidateId, h.card.id)).toMatchObject({ stage: 'saved' });

    // «Продолжить»: остановка снята, но тот же отклик второй раз не уходит.
    expect((await h.resume('?platform=hh')).statusCode).toBe(200);
    expect((await h.get(STATE, 'flagged.test')).json().data.autoApply.stop).toBeNull();
    expect((await h.claim()).task).toBeNull();
  });

  it.each([
    ['max_plan_required', { plan: 'pro' as const }],
    ['apply_mandate_required', { mandate: false }],
  ])('%s: задание не выдаётся', async (code, options) => {
    const h = await setup(options);
    h.approve();
    expect((await h.claim()).task).toBeNull();
    expect((await h.get(STATE, 'flagged.test')).json().data.autoApply.stop?.code).toBe(code);
  });

  it('анкета работодателя: очередь не стоит, строки об остановке нет', async () => {
    const h = await setup();
    h.approve();
    const { task } = await h.claim();
    await h.post(resultUrl(task.taskId), { outcome: 'failed', failureCode: 'questionnaire_required' }, 'flagged.test');

    expect((await h.get(STATE, 'flagged.test')).json().data.autoApply.stop).toBeNull();
    expect(h.candidates.getApplication(h.candidateId, h.card.id)).toMatchObject({ stage: 'saved' });
    expect(h.repository.getQueueItem(h.candidateId, h.item.id)?.status).toBe('failed');
  });

  it('приложение закрыли посреди отклика: кандидат видит это, не открывая приложения', async () => {
    const h = await setup();
    h.approve();
    const { task } = await h.claim();
    const database = new DatabaseSync(h.databasePath);
    const old = new Date(Date.now() - 16 * 60_000).toISOString();
    database.prepare('UPDATE candidate_action_receipts SET executed_at = ? WHERE id = ?').run(old, task.taskId);
    database.close();

    const state = async () => (await h.get(STATE, 'flagged.test')).json().data.autoApply;
    // Сначала приложение проверит отклик само.
    expect(await state()).toMatchObject({ stop: null, unconfirmed: null });
    const later = new DatabaseSync(h.databasePath);
    later.prepare('UPDATE candidate_send_checks SET created_at = ?').run(new Date(Date.now() - 25 * 3_600_000).toISOString());
    later.close();
    expect((await state()).unconfirmed).toEqual({
      taskId: task.taskId, code: 'no_confirmation', platform: 'hh', company: 'Ромашка', applicationId: h.card.id,
    });
    expect((await h.post(`${CHECKS}/${task.taskId}/seen`, {}, 'flagged.test')).statusCode).toBe(200);
    expect((await state()).unconfirmed).toBeNull();
  });

  it('проверка неясного отклика: задание только на чтение, найденный отклик становится отправленным', async () => {
    const h = await setup();
    h.approve();
    const { task, claimId } = await h.claim();
    await h.post(resultUrl(task.taskId), { outcome: 'failed', failureCode: 'no_confirmation', claimId }, 'flagged.test');
    const claimCheck = async () => (await h.post(`${CHECKS}/claim`, {}, 'flagged.test')).json().data.check;
    expect(await claimCheck()).toBeNull();
    const database = new DatabaseSync(h.databasePath);
    database.prepare('UPDATE candidate_send_checks SET next_at = ?').run(new Date(Date.now() - 1_000).toISOString());
    database.close();
    const check = await claimCheck();
    expect(check).toEqual({ taskId: task.taskId, platform: 'hh', postingId: '101', checkId: expect.any(String) });
    const settle = (body: object, user: HarnessUser = 'flagged.test') => h.post(`${CHECKS}/${task.taskId}/result`, body, user);
    expect((await settle({ checkId: check.checkId, seen: 'maybe' })).statusCode).toBe(400);
    expect((await settle({ checkId: check.checkId, seen: 'sent' })).json().data).toEqual({ recorded: true });
    expect(h.candidates.getApplication(h.candidateId, h.card.id)).toMatchObject({ stage: 'applied' });
    expect((await settle({ checkId: check.checkId, seen: 'not_sent' })).json().data).toEqual({ recorded: false });
  });

  it('поздний «отправлен» после проверки: карточка отправлена, лимит списан снова один раз', async () => {
    const h = await setup();
    h.approve();
    const { task, claimId } = await h.claim();
    const report = (body: object) => h.post(resultUrl(task.taskId), { ...body, claimId }, 'flagged.test');
    await report({ outcome: 'failed', failureCode: 'no_confirmation' });
    const database = new DatabaseSync(h.databasePath);
    closers.push(() => database.close());
    const used = () =>
      database.prepare("SELECT unit_key FROM billing_quota_events WHERE quota_key = 'auto_applications'").all().map((row) => row.unit_key);
    expect(used()).toEqual([task.taskId]);
    database.prepare('UPDATE candidate_send_checks SET next_at = ?').run(new Date(Date.now() - 1_000).toISOString());
    const { check } = (await h.post(`${CHECKS}/claim`, {}, 'flagged.test')).json().data;
    await h.post(`${CHECKS}/${task.taskId}/result`, { checkId: check.checkId, seen: 'not_sent' }, 'flagged.test');
    expect(used()).toEqual([]);
    expect((await report({ outcome: 'sent' })).json().data).toEqual({ recorded: true });
    expect(h.candidates.getApplication(h.candidateId, h.card.id)).toMatchObject({ stage: 'applied' });
    expect(used()).toEqual([task.taskId]);
    expect((await report({ outcome: 'sent' })).json().error.code).toBe('auto_apply_task_closed');
    expect(used()).toEqual([task.taskId]);
  });

  it('приложение давно не спрашивало: видно, сколько откликов его ждёт', async () => {
    const h = await setup();
    h.approve();
    const waiting = async () => (await h.get(STATE, 'flagged.test')).json().data.autoApply.waitingForApp;
    const asked = (minutesAgo: number) =>
      h.repository.schedulerRepository.setRuntime(h.candidateId, {}, new Date(Date.now() - minutesAgo * 60_000).toISOString());
    asked(10);
    expect(await waiting()).toBe(0);
    asked(45);
    expect(await waiting()).toBe(1);
    // Приложение спросило: ждать его больше не нужно.
    await h.claim();
    expect(await waiting()).toBe(0);
  });

  it('окна отправки идут по часовому поясу кандидата', async () => {
    const h = await setup();
    const database = new DatabaseSync(h.databasePath);
    database.prepare("UPDATE users SET timezone = 'Asia/Almaty' WHERE username = 'flagged.test'").run();
    database.close();
    await h.claim();
    expect(h.repository.schedulerRepository.getSchedule(h.candidateId).timezone).toBe('Asia/Almaty');
  });

  it('экстренная пауза держит и одобренное', async () => {
    const h = await setup();
    h.approve();
    expect((await h.post('/api/v1/candidate/automation/emergency-pause', {}, 'flagged.test')).statusCode).toBe(200);
    expect((await h.claim()).task).toBeNull();
  });

  it('кандидат отправляет сам: отклик выходит из очереди, а начатый приложением мешает нажать', async () => {
    const h = await setup({ usernames: ['flagged.test', 'other.test'] });
    const TAKEN = '/api/v1/candidate/b640/auto-apply/taken';
    h.approve();
    expect((await h.post(TAKEN, {}, 'flagged.test')).statusCode).toBe(400);
    expect((await h.post(TAKEN, { vacancyId: 'c1' }, 'other.test')).json().data).toEqual({ taken: true });
    const { task } = await h.claim();
    const busy = await h.post(TAKEN, { vacancyId: 'c1' }, 'flagged.test');
    expect([busy.statusCode, busy.json().error.code]).toEqual([409, 'auto_apply_running']);
    await h.post(resultUrl(task.taskId), { outcome: 'failed', failureCode: 'apply_running' }, 'flagged.test');
    expect((await h.post(TAKEN, { vacancyId: 'c1' }, 'flagged.test')).json().data).toEqual({ taken: true });
    expect(h.repository.getQueueItem(h.candidateId, h.item.id)?.status).toBe('removed');
    const again = await h.post(TAKEN, { vacancyId: 'c1' }, 'flagged.test');
    expect([again.statusCode, again.json().error.code]).toEqual([409, 'auto_apply_unconfirmed']);
    expect((await h.post(TAKEN, { vacancyId: 'c1', repeat: true }, 'flagged.test')).statusCode).toBe(200);
    expect((await h.post(`${TAKEN}/result`, { vacancyId: 'c1' }, 'flagged.test')).statusCode).toBe(400);
    expect((await h.post(`${TAKEN}/result`, { vacancyId: 'c1', sent: false }, 'flagged.test')).statusCode).toBe(200);
    expect((await h.post(TAKEN, { vacancyId: 'c1' }, 'flagged.test')).statusCode).toBe(200);
    await h.post(`${TAKEN}/result`, { vacancyId: 'c1', sent: true }, 'flagged.test');
    const sent = await h.post(TAKEN, { vacancyId: 'c1', repeat: true }, 'flagged.test');
    expect([sent.statusCode, sent.json().error.code]).toEqual([409, 'auto_apply_sent']);
  });

  // P1 30.12: очередь не отправляет вакансию, по которой отклик уже отмечен отправленным.
  it('отправленный вручную отклик из очереди приложению не выдаётся', async () => {
    const h = await setup();
    h.approve();
    markApplicationApplied(h.candidates, h.candidateId, h.card.id, new Date().toISOString(), HH_DELIVERY_RECEIPT);
    expect((await h.claim()).task ?? null).toBeNull();
  });

  it('чужое задание и лишние поля не принимаются', async () => {
    const h = await setup({ usernames: ['flagged.test', 'other.test'] });
    h.approve();
    const { task } = await h.claim();
    expect((await h.post(resultUrl(task.taskId), { outcome: 'sent' }, 'other.test')).statusCode).toBe(409);
    for (const body of [{}, { outcome: 'ok' }, { outcome: 'failed', failureCode: 'Текст ошибки' }, { outcome: 'sent', letter: 'x' }]) {
      expect((await h.post(resultUrl(task.taskId), body, 'flagged.test')).statusCode).toBe(400);
    }
    expect((await h.post(resultUrl('not-a-uuid'), { outcome: 'sent' }, 'flagged.test')).statusCode).toBe(400);
    expect((await h.post(CLAIM, { candidateId: 'x' }, 'flagged.test')).statusCode).toBe(400);
  });

  it('одобрение письма на экране письма одобряет отклик в очереди с этим текстом', async () => {
    const h = await setup();
    const response = await h.post(
      '/api/v1/candidate/vacancies/c1/letter-approvals',
      {
        circle: 1, language: 'ru', tone: 'executive', body: 'Моё исправленное письмо',
        usedEvidenceIds: [], includedWorkplaceIds: [],
      },
      'flagged.test',
    );
    expect(response.statusCode, response.body).toBe(200);
    expect(h.repository.getQueueItem(h.candidateId, h.item.id)).toMatchObject({
      status: 'approved',
      payload: { letterText: 'Моё исправленное письмо', approvalType: 'candidate' },
    });
    const early = await h.claim();
    expect(early.task).toBeNull();
    expect(Date.parse(early.nextCheckAt)).toBeGreaterThan(Date.now());
    h.passPause();
    expect((await h.claim()).task).toMatchObject({ letter: 'Моё исправленное письмо' });
  });
});

describe('B952: письмо сверяется с профилем перед самой выдачей', () => {
  const NUMBER = 'Сократил ошибки на складе на 47% за год.';
  const WORDS = 'Наладил приёмку хрупких грузов на складе.';

  /** Письмо собрано экраном и стоит в очереди; строка о месте лежит в памяти и после его удаления. */
  async function stand(line: string, by: 'automatic_consent' | 'candidate') {
    const h = await setup({ letter: `Добрый день. ${line} Готов обсудить задачи. Резюме приложено.` });
    seedResume(h.candidates, h.candidateId, 'Инженер данных', ['Собрал хранилище на 12 источников']);
    h.candidates.addManualExperienceFact(h.candidateId, 'old-line', line);
    await h.confirmShown();
    const { rules } = h.repository.getSettings(h.candidateId);
    h.repository.acceptConsent(h.candidateId, 'automatic_submission', 'B452-1', 'automatic_submission');
    h.repository.saveSettings(h.candidateId, { enabled: true, mode: 'automatic', rules });
    const pitch = await h.post('/api/v1/candidate/vacancies/c1/pitch', {}, 'flagged.test');
    const letter = pitch.json().data.emailPitch.body as string;
    expect(letter).toContain(line);
    h.repository.replaceLetter(h.candidateId, 'c1', letter, true);
    h.repository.markLetter(h.candidateId, 'c1', { text: letterTextHash(letter), missing: [] });
    const at = new Date(Date.now() - 20 * 60_000).toISOString();
    h.repository.transitionQueueItem(h.candidateId, h.item.id, 'approve', at, by);
    h.passPause();
    const removePlace = () =>
      h.candidates.profileChangeLog.record({
        id: 'gone', candidateId: h.candidateId, actor: 'candidate', section: 'experience', itemId: 'south',
        label: 'Кладовщик · Склад Юг', applied: '', commandId: null,
        previous: JSON.stringify({ id: 'south', bulletMemoryIds: ['old-line'] }),
        createdAt: '2026-12-01T10:00:00.000Z',
      });
    const status = () => h.repository.getQueueItem(h.candidateId, h.item.id)?.status;
    return { ...h, letter, removePlace, status };
  }

  it.each([['с числом', NUMBER], ['без чисел', WORDS]])(
    'место удалено, в письме его строка %s: по правилу отклик не выдаётся и ждёт одобрения',
    async (_name, line) => {
      const h = await stand(line, 'automatic_consent');
      h.removePlace();
      expect(h.candidates.getSnapshot(h.candidateId).memory.map(({ id }) => id)).toContain('old-line');
      expect((await h.claim()).task).toBeNull();
      expect(h.status()).toBe('pending_approval');
    },
  );

  it.each([
    ['не сверено', undefined],
    ['с фразой не из профиля', ['на 40 %']],
  ])('B1012: письмо %s — по правилу отклик не выдаётся', async (_name, missing) => {
    const h = await stand(WORDS, 'automatic_consent');
    if (missing) h.repository.markLetter(h.candidateId, 'c1', { text: letterTextHash(h.letter), missing });
    else h.repository.markLetter(h.candidateId, 'c1', { text: letterTextHash(h.letter), missing: null });
    expect((await h.claim()).task).toBeNull();
    expect(h.status()).toBe('pending_approval');
  });

  it('место удалили, когда отклик уже у приложения: перед нажатием он останавливается', async () => {
    const h = await stand(WORDS, 'automatic_consent');
    const { task, claimId } = await h.claim();
    const mayPress = async () => (await h.post(checkUrl(task.taskId), { claimId }, 'flagged.test')).json().data;
    expect(await mayPress()).toEqual({ send: true });
    h.removePlace();
    expect(await mayPress()).toEqual({ send: false });
  });

  it.each([NUMBER, WORDS])('профиль и вакансия прежние: отклик по правилу уходит с этим письмом', async (line) => {
    const h = await stand(line, 'automatic_consent');
    expect((await h.claim()).task).toMatchObject({ letter: h.letter });
  });

  it('в профиле изменилось то, чего в письме нет: отклик уходит', async () => {
    const h = await stand(WORDS, 'automatic_consent');
    h.candidates.addManualExperienceFact(h.candidateId, 'new-line', 'Окончил курс по финансам.');
    expect((await h.claim()).task).toMatchObject({ letter: h.letter });
  });

  it('письмо одобрил сам кандидат: удалённое место его не останавливает', async () => {
    const h = await stand(NUMBER, 'candidate');
    h.removePlace();
    expect((await h.claim()).task).toMatchObject({ letter: h.letter });
  });
});

describe('B955: резюме автоотклика сверяется с профилем', () => {
  const LINE = 'Сократил ошибки на складе на 47% за год.';
  const JOB = 'https://www.linkedin.com/jobs/view/501';
  const user = 'flagged.test' as const;

  /** Кандидат одобрил письмо вместе с резюме, и отклик в LinkedIn ждёт отправки. */
  async function stand() {
    const h = await setup({ primaryUrl: JOB });
    seedResume(h.candidates, h.candidateId, 'Инженер данных', [LINE, 'Собрал хранилище данных.']);
    const { rules, mode } = h.repository.getSettings(h.candidateId);
    h.repository.saveSettings(h.candidateId, { enabled: true, mode, rules: { ...rules, platforms: ['linkedin'] } });
    h.repository.transitionQueueItem(h.candidateId, h.item.id, 'remove');
    const queued = h.repository.addQueueItem(
      h.candidateId,
      { ...h.item.payload, clusterId: 'c2', platform: 'linkedin', targetUrl: JOB },
      'today',
      false,
    );
    const approveLetter = () =>
      h.post('/api/v1/candidate/vacancies/c2/letter-approvals', {
        circle: 1, language: 'ru', tone: 'executive', body: 'Готов обсудить задачи.', usedEvidenceIds: [], includedWorkplaceIds: [],
      }, user);
    const approved = await approveLetter();
    expect(approved.statusCode, approved.body).toBe(200);
    expect(approved.json().data.resume).toMatchObject({ kind: 'targeted' });
    const claim = async () => {
      h.passPause();
      return (await h.post(CLAIM, { platforms: ['linkedin'], protocol: AUTO_APPLY_PROTOCOL }, user)).json().data;
    };
    const fact = h.candidates.getSnapshot(h.candidateId).memory.find(({ statement }) => statement === LINE)!;
    const status = () => h.repository.getQueueItem(h.candidateId, queued.id)?.status;
    return { ...h, claim, status, queuedId: queued.id, factId: fact.id, resume: approved.json().data.resume };
  }

  type Stand = Awaited<ReturnType<typeof stand>>;
  const correct = (h: Stand) =>
    h.candidates.changeMemory(h.candidateId, h.factId, { action: 'correct', statement: 'Сократил ошибки на складе на 30% за год.' });
  const editDraft = (h: Stand, change: (draft: ResumeDraft) => ResumeDraft) =>
    h.candidates.saveResumeDraft(h.candidateId, change(h.candidates.getSnapshot(h.candidateId).resume!.draft), []);
  const editPlace = (h: Stand, change: (place: ResumeDraft['experience'][number]) => object) =>
    editDraft(h, (draft) => ({ ...draft, experience: draft.experience.map((place) => ({ ...place, ...change(place) })) }));

  it.each<[string, (h: Stand) => unknown]>([
    ['пункт исправили', correct],
    ['пункт убрали', (h) => editPlace(h, (place) => ({ bulletMemoryIds: place.bulletMemoryIds.filter((id) => id !== h.factId) }))],
    ['место убрали', (h) => editDraft(h, (draft) => ({ ...draft, experience: [] }))],
    ['должность исправили', (h) => editPlace(h, () => ({ title: 'Аналитик данных' }))],
  ])('%s после одобрения: прежнее резюме не выдаётся, отклик ждёт одобрения', async (_name, edit) => {
    const h = await stand();
    edit(h);
    expect((await h.claim()).task).toBeNull();
    expect(h.status()).toBe('pending_approval');
  });

  it('профиль прежний или пополнился: одобренное резюме уходит', async () => {
    const h = await stand();
    h.candidates.addManualExperienceFact(h.candidateId, 'new-line', 'Обучил пять новых сотрудников.');
    editPlace(h, (place) => ({ bulletMemoryIds: [...place.bulletMemoryIds, 'new-line'] }));
    editDraft(h, (draft) => ({ ...draft, skills: [...(draft.skills ?? []), { id: 'sql', name: 'SQL' }] }) as ResumeDraft);
    expect((await h.claim()).task).toMatchObject({ platform: 'linkedin', resume: { versionId: h.resume.versionId } });
  });

  it('факт исправили, когда отклик уже у приложения: перед нажатием он останавливается', async () => {
    const h = await stand();
    const { task, claimId } = await h.claim();
    const mayPress = async () => (await h.post(checkUrl(task.taskId), { claimId }, user)).json().data;
    expect(await mayPress()).toEqual({ send: true });
    correct(h);
    expect(await mayPress()).toEqual({ send: false });
  });

  it('кандидат одобрил новое резюме: отклик уходит с ним', async () => {
    const h = await stand();
    correct(h);
    expect((await h.claim()).task).toBeNull();
    const read = async () => (await h.get('/api/v1/candidate/vacancies/c2/letter-approvals/latest', user)).json().data.approval;
    expect(await read()).toMatchObject({ resumeOutdated: true });
    const url = '/api/v1/candidate/vacancies/c2/letter-resume';
    const { versionId } = (await h.post(url, {}, user)).json().data;
    expect(versionId).not.toBe(h.resume.versionId);
    const attached = await h.app.inject({ method: 'PUT', url, headers: { authorization: `Bearer ${h.tokens[user]}` }, payload: { versionId } });
    expect(attached.statusCode, attached.body).toBe(200);
    expect(await read()).not.toHaveProperty('resumeOutdated');
    expect(h.status()).toBe('approved');
    expect((await h.claim()).task).toMatchObject({ resume: { versionId } });
  });

  it('новое резюме одобрили, когда прежнее уже у приложения: прежний файл не уходит', async () => {
    const h = await stand();
    const { task, claimId } = await h.claim();
    correct(h);
    const url = '/api/v1/candidate/vacancies/c2/letter-resume';
    const { versionId } = (await h.post(url, {}, user)).json().data;
    const attached = await h.app.inject({ method: 'PUT', url, headers: { authorization: `Bearer ${h.tokens[user]}` }, payload: { versionId } });
    expect(attached.statusCode, attached.body).toBe(200);
    expect((await h.post(checkUrl(task.taskId), { claimId }, user)).json().data).toEqual({ send: false });
  });

  it('отклик ждёт нового резюме: очередь его не одобряет и говорит почему', async () => {
    const h = await stand();
    correct(h);
    await h.claim();
    const single = await h.post(`/api/v1/candidate/automation/queue/${h.queuedId}/actions`, { action: 'approve_and_send' }, user);
    expect(single.statusCode, single.body).toBe(409);
    expect(single.json().error).toMatchObject({ code: 'automation_resume_not_approved', message: 'Сначала одобрите резюме' });
    const bulk = await h.post('/api/v1/candidate/automation/queue/bulk', { action: 'approve_and_send', filter: { status: 'pending_approval' } }, user);
    expect(bulk.statusCode, bulk.body).toBe(409);
    expect(h.status()).toBe('pending_approval');
  });

  it('письмо в очереди другое: одобрение резюме его не отправляет', async () => {
    const h = await stand();
    correct(h);
    await h.claim();
    h.repository.updateQueueLetter(h.candidateId, h.queuedId, 'Другое письмо');
    h.repository.approveResume(h.candidateId, 'c2', 'Готов обсудить задачи.');
    expect(h.status()).toBe('pending_approval');
  });
});

describe('B982: резюме hh.ru для автооткликов подтверждает кандидат', () => {
  const user = 'flagged.test';
  const save = (h: Awaited<ReturnType<typeof setup>>, text: string) =>
    h.hh.saveSnapshot(h.candidateId, {
      resumes: [{ id: 'abc123', title: 'Инженер данных' }],
      selected: { id: 'abc123', title: 'Инженер данных', text, sections: hhSections(text), visibility: 'visible', checkedAt: new Date().toISOString() },
      readAt: new Date().toISOString(),
    } as never);

  it('не подтверждено: отклик ждёт, прежнее приложение получает знакомую причину; подтвердили — уходит', async () => {
    const h = await setup({ confirmHh: false });
    h.approve();
    const claimed = await h.post(CLAIM, { protocol: AUTO_APPLY_PROTOCOL }, user);
    expect(claimed.statusCode).toBe(200);
    expect(claimed.json().data.task).toBeNull();
    expect(h.repository.getQueueItem(h.candidateId, h.item.id)?.status).toBe('approved');
    expect((await h.get(STATE, user)).json().data.autoApply.stop).toEqual({ code: 'hh_resumes_not_read', company: null, applicationId: null });

    const [shown] = await h.hhResumes();
    expect(shown).toMatchObject({ id: 'abc123', state: 'unconfirmed', sections: hhSections() });
    await h.confirmHh({ confirmed: true, resumeId: 'abc123', mark: shown!.mark });
    h.passPause();
    expect((await h.claim()).task).toMatchObject({ platform: 'hh', resumeId: 'abc123' });
    expect((await h.get(STATE, user)).json().data.autoApply.stop).toBeNull();
  });

  it.each([['есть отклик', true], ['очередь пуста', false]])('приложение без окна подтверждения просит обновиться, а не выбрать резюме: %s', async (_name, hasItem) => {
    const h = await setup({ confirmHh: false });
    if (hasItem) h.approve();
    else h.repository.transitionQueueItem(h.candidateId, h.item.id, 'remove', new Date().toISOString());
    const code = async () => (await h.get(STATE, user)).json().data.autoApply.stop.code;
    await h.post(CLAIM, { platforms: ['hh', 'linkedin', 'site'], protocol: 2 }, user);
    expect(await code()).toBe('app_update_required');
    await h.claim();
    expect(await code()).toBe('hh_resumes_not_read');
  });

  describe('прочитано больше 30 минут назад', () => {
    const age = (h: Awaited<ReturnType<typeof setup>>, minutes: number | null) => {
      const snapshot = h.hh.getSnapshot(h.candidateId)!;
      const { checkedAt: _checkedAt, ...selected } = snapshot.selected!;
      const checkedAt = minutes === null ? {} : { checkedAt: new Date(Date.now() - minutes * 60_000).toISOString() };
      h.hh.saveSnapshot(h.candidateId, { ...snapshot, selected: { ...selected, ...checkedAt } });
    };
    const read = (h: Awaited<ReturnType<typeof setup>>, over: object = {}, text?: string) =>
      h.app.inject({
        method: 'PUT', url: `${HH_CONFIRM}/read`, headers: { authorization: `Bearer ${h.tokens[user]}` },
        payload: { resume: { id: 'abc123', title: 'Инженер данных', text: 'Опыт', sections: hhSections(text) }, visibility: 'visible', ...over },
      });

    it.each([['31 минута', 31], ['без даты', null]])('%s: отклик ждёт, приложение получает резюме и после чтения отклик уходит', async (_name, minutes) => {
      const h = await setup();
      age(h, minutes);
      h.approve();
      expect(await h.claim()).toMatchObject({ task: null, staleHhResume: { id: 'abc123' } });
      // Не прочиталось: очередь и подтверждение на месте, старым текстом отклик не уходит.
      expect((await h.claim()).task).toBeNull();
      expect(h.repository.getQueueItem(h.candidateId, h.item.id)?.status).toBe('approved');
      expect((await h.get(STATE, user)).json().data.autoApply.stop).toBeNull();

      expect((await read(h)).json().data.resumes).toMatchObject([{ id: 'abc123', state: 'confirmed' }]);
      const claimed = await h.claim();
      expect(claimed.task).toMatchObject({ resumeId: 'abc123' });
      expect(claimed).not.toHaveProperty('staleHhResume');
    });

    it('29 минут — ещё свежее', async () => {
      const h = await setup();
      age(h, 29);
      h.approve();
      expect((await h.claim()).task).toMatchObject({ resumeId: 'abc123' });
    });

    it('перечитали, а текст другой или резюме скрыли: отклик ждёт нового подтверждения', async () => {
      const h = await setup();
      h.approve();
      expect((await read(h, {}, 'Уже другой текст')).json().data.resumes).toMatchObject([{ state: 'changed' }]);
      expect((await h.claim()).task).toBeNull();
      expect((await read(h, { visibility: 'hidden' })).json().data.resumes).toMatchObject([{ state: 'changed', hidden: true }]);
      expect((await h.claim()).task).toBeNull();
      expect((await h.get(STATE, user)).json().data.autoApply.stop?.code).toBe('hh_resumes_not_read');
      await h.confirmShown();
      h.passPause();
      expect((await h.claim()).task).toMatchObject({ resumeId: 'abc123' });
    });

    it('прочитано не целиком или не из списка: прежнее чтение и его дата остаются', async () => {
      const h = await setup();
      const before = h.hh.getSnapshot(h.candidateId);
      const part = { id: 'abc123', title: 'Инженер данных', text: 'Опыт', sections: { ...hhSections(), placesComplete: false } };
      expect((await read(h, { resume: part })).statusCode).toBe(409);
      expect((await read(h, { resume: { ...part, id: 'zzz', sections: hhSections() } })).statusCode).toBe(409);
      expect((await read(h, { visibility: 'all' })).statusCode).toBe(400);
      expect(h.hh.getSnapshot(h.candidateId)).toEqual(before);
    });

    it('B982: список вместе с чтением: пометка «скрыто» сохраняется', async () => {
      const h = await setup();
      const resumes = [{ id: 'abc123', title: 'Инженер данных' }, { id: 'def456', title: 'Аналитик' }];
      for (const sent of [resumes, [resumes[0], { ...resumes[1], hidden: true }]]) {
        expect((await read(h, { resumes: sent })).statusCode).toBe(200);
        expect(h.hh.getSnapshot(h.candidateId)?.resumes).toEqual(sent);
      }
    });

    it('обычное сохранение выбора дату не обновляет, а выданное кабинету резюме сервер принимает обратно', async () => {
      const h = await setup();
      age(h, 40);
      const { selected, resumes } = (await h.get('/api/v1/candidate/hh/resumes', user)).json().data;
      expect(selected).not.toHaveProperty('checkedAt');
      expect(selected).not.toHaveProperty('visibility');
      const saved = await h.app.inject({
        method: 'PUT', url: '/api/v1/candidate/hh/resumes', headers: { authorization: `Bearer ${h.tokens[user]}` }, payload: { resumes, selected },
      });
      expect(saved.statusCode).toBe(200);
      h.approve();
      expect(await h.claim()).toMatchObject({ task: null, staleHhResume: { id: 'abc123' } });
    });
  });

  it('подтвердить можно только тот текст, который показали', async () => {
    const h = await setup({ confirmHh: false });
    const [shown] = await h.hhResumes();
    save(h, 'Уже другой текст');
    const refused = await h.confirmHh({ confirmed: true, resumeId: 'abc123', mark: shown!.mark });
    expect(refused.statusCode).toBe(409);
    expect(refused.json().error.code).toBe('hh_resume_changed');
    expect((await h.confirmHh({ confirmed: true, resumeId: 'zzz', mark: shown!.mark })).statusCode).toBe(409);
    expect((await h.confirmHh({ confirmed: true, resumeId: 'abc123' })).statusCode).toBe(400);
    expect((await h.hhResumes())[0]).toMatchObject({ state: 'unconfirmed' });
  });

  it.each([
    ['текст резюме изменился', async (h: Awaited<ReturnType<typeof setup>>) => save(h, 'Уже другой текст')],
    ['кандидат снял подтверждение', async (h: Awaited<ReturnType<typeof setup>>) => void (await h.confirmHh({ confirmed: false, resumeId: 'abc123' }))],
    ['в профиле изменился опыт', async (h: Awaited<ReturnType<typeof setup>>) => seedResume(h.candidates, h.candidateId, 'Ведущий инженер данных')],
  ])('%s, когда отклик уже у приложения: перед нажатием он останавливается', async (_name, change) => {
    const h = await setup();
    h.approve();
    const { task, claimId } = await h.claim();
    const mayPress = async () => (await h.post(checkUrl(task.taskId), { claimId }, user)).json().data;
    expect(await mayPress()).toEqual({ send: true });
    await change(h);
    expect(await mayPress()).toEqual({ send: false });
  });

  it('заголовок не единственный: подтверждено одно, но форме он резюме не называет', async () => {
    const h = await setup();
    const snapshot = h.hh.getSnapshot(h.candidateId)!;
    h.hh.saveSnapshot(h.candidateId, { ...snapshot, resumes: [...snapshot.resumes, { id: 'twin', title: 'Инженер данных' }] });
    h.approve();
    const { task } = await h.claim();
    expect(task).toMatchObject({ resumeId: 'abc123' });
    expect(task).not.toHaveProperty('resumeTitle');
  });

  it('под вакансию выбрано другое, неподтверждённое: отклик ждёт, причина видна', async () => {
    const h = await setup();
    const snapshot = h.hh.getSnapshot(h.candidateId)!;
    h.hh.saveSnapshot(h.candidateId, { ...snapshot, resumes: [...snapshot.resumes, { id: 'other1', title: 'Аналитик' }], choices: { c1: 'other1' } });
    h.approve();
    expect((await h.claim()).task).toBeNull();
    expect((await h.get(STATE, user)).json().data.autoApply.stop?.code).toBe('hh_resumes_not_read');
  });

  it('остановку другой площадки просьба подтвердить резюме не заслоняет', async () => {
    const h = await setup({ confirmHh: false });
    const { mode, rules } = h.repository.getSettings(h.candidateId);
    h.repository.saveSettings(h.candidateId, { enabled: true, mode, rules: { ...rules, platforms: ['hh', 'linkedin'] } });
    const database = new DatabaseSync(h.databasePath);
    closers.push(() => database.close());
    stopPlatform(new SqliteCandidateActionRepository(database), h.candidateId, 'linkedin', { code: 'linkedin_captcha', itemId: null });
    expect((await h.get(STATE, user)).json().data.autoApply.stop).toMatchObject({ code: 'linkedin_captcha', platform: 'linkedin' });
  });

  it('чужие резюме не видны, без входа адреса нет', async () => {
    const h = await setup();
    expect((await h.get(HH_CONFIRM, 'other.test')).json().data?.resumes ?? []).toEqual([]);
    expect((await h.app.inject({ method: 'GET', url: HH_CONFIRM })).statusCode).toBe(404);
  });
});
