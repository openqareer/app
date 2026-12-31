import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { AUTO_APPLY_PROTOCOL } from '../../shared/autoApply';
import { SqliteCapabilityConsentStore } from '../auth/capabilityConsentStore';
import { APPLY_MANDATE_VERSION } from '../candidate/applyMandate';
import { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { waitingForCheck } from './autoApplyHandOver';
import { byHandReason } from './autoApplySiteForm';
import { createB640Harness, poolItem } from '../testHelpers/b640VacancyHarness';
import { seedResume } from '../testHelpers/letterApprovalHarness';

const AUTO = '/api/v1/candidate/b640/auto-apply';
const STATE = '/api/v1/candidate/automation';
const QUEUE = '/api/v1/candidate/manual-applications';
const FORM = 'https://acme.bamboohr.com/careers/42';
const LETTER = 'Готов обсудить задачи.';
const ROLES = ['Инженер данных'];
const user = 'flagged.test' as const;

const closers: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const close of closers.splice(0).reverse()) await close();
});

const cluster = (id: string) => ({
  ...poolItem({ id, title: 'Инженер данных', company: 'Ромашка' }).cluster,
  primaryUrl: FORM,
  sources: [{ sourceId: 'bamboohr', sourceType: 'bamboohr', sourceUrl: FORM }],
});

async function openStores() {
  const harness = await createB640Harness({
    pool: () => [],
    billing: true,
    autoApplyUsernames: [user],
    engine: {
      getActiveCluster: cluster,
      getActiveClusterOfSaved: cluster,
      getVacancy: () => undefined,
      loadVacancyDescription: async () => ({ status: 'not_found' }),
    },
  });
  closers.push(harness.close);
  const { databasePath } = harness;
  const database = new DatabaseSync(databasePath);
  database.exec("UPDATE users SET is_test = 0, subscription_tier = 'enterprise', subscription_status = 'active'");
  database.close();
  const repository = new SqliteCandidateAutomationRepository({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const consents = new SqliteCapabilityConsentStore({ databasePath });
  closers.push(() => repository.close(), () => consents.close());
  const candidateId = harness.candidateIds[user];
  consents.recordConsent({ userId: candidateId, capability: 'actions_on_behalf', versionId: APPLY_MANDATE_VERSION });
  for (const key of ['drafts', 'send_after_approval', 'notifications'] as const) {
    repository.acceptConsent(candidateId, key, 'B452-1', key);
  }
  return { ...harness, repository, candidateId };
}

/** Одобренный отклик через форму работодателя выдан приложению. */
async function claimed() {
  const h = await openStores();
  const { repository, candidateId } = h;
  seedResume(h.candidates, candidateId, 'Инженер данных', ['Собрал хранилище данных.']);
  repository.saveSettings(candidateId, {
    enabled: true,
    mode: 'approval_required',
    rules: { roles: ROLES, minimumMatchPercent: 80, platforms: ['site'], excludeStopCompanies: true },
  });
  const scheduler = repository.schedulerRepository;
  const allDay = { start: '00:00', end: '23:59', days: [0, 1, 2, 3, 4, 5, 6] };
  scheduler.saveSchedule(candidateId, {
    ...scheduler.getSchedule(candidateId),
    sendWindows: { hh: allDay, linkedin: allDay, site: allDay },
    quietWindows: [],
  });
  const approved = await h.post('/api/v1/candidate/vacancies/c2/letter-approvals', {
    circle: 1, language: 'ru', tone: 'executive', body: LETTER, usedEvidenceIds: [], includedWorkplaceIds: [],
  }, user);
  const { applicationId } = approved.json().data;
  const item = repository.addQueueItem(candidateId, {
    clusterId: 'c2', applicationId, platform: 'site', title: 'Инженер данных', role: 'Инженер данных',
    company: 'Ромашка', targetUrl: FORM, requirements: { matched: 3, total: 4 }, letterText: LETTER,
    materials: [], fit: 90,
  }, 'today', false);
  // Обычная пауза после одобрения здесь уже прошла.
  const earlier = new Date(Date.now() - 20 * 60_000).toISOString();
  repository.transitionQueueItem(candidateId, item.id, 'approve', earlier);
  scheduler.setRuntime(candidateId, { nextSendAt: earlier });
  const claim = await h.post(`${AUTO}/claim`, { platforms: ['site'], protocol: AUTO_APPLY_PROTOCOL }, user);
  const { task, claimId } = claim.json().data;
  expect(task).toMatchObject({ taskId: item.id, platform: 'site' });
  const settle = (extra: object = {}) =>
    h.post(`${AUTO}/${item.id}/result`, { outcome: 'failed', failureCode: 'form_captcha', submitted: false, claimId, ...extra }, user);
  const waiting = async () => (await h.get(QUEUE, user)).json().data;
  return { ...h, applicationId, settle, waiting };
}

describe('B922: сайт просит проверку перед отправкой', () => {
  it('отклик встаёт в очередь кандидата готовым, автоотклики не стоят', async () => {
    const h = await claimed();
    expect((await h.settle()).statusCode).toBe(200);
    expect(await h.waiting()).toMatchObject([{
      vacancyId: 'c2', applicationId: h.applicationId, reason: 'captcha', host: 'acme.bamboohr.com', url: FORM,
      preparing: false, letter: expect.stringContaining(LETTER),
    }]);
    expect((await h.get(STATE, user)).json().data.autoApply.stop).toBeNull();
    // Повтор того же исхода второй строки не создаёт.
    expect((await h.settle()).statusCode).toBe(409);
    expect(await h.waiting()).toHaveLength(1);
  });

  it('проверка после нажатия или другой исход: в очередь кандидата отклик не встаёт', async () => {
    const pressed = await claimed();
    expect((await pressed.settle({ submitted: undefined })).statusCode).toBe(200);
    expect(await pressed.waiting()).toEqual([]);
    const asked = await claimed();
    expect((await asked.settle({ failureCode: 'questionnaire_required' })).statusCode).toBe(200);
    expect(await asked.waiting()).toEqual([]);
  });

  it('кандидат отказался от отклика раньше: он не возвращается', async () => {
    const h = await claimed();
    expect((await h.post(QUEUE, { vacancyId: 'c2', reason: 'other' }, user)).statusCode).toBe(201);
    expect((await h.post(`${QUEUE}/c2/skip`, {}, user)).statusCode).toBe(200);
    expect((await h.settle()).statusCode).toBe(200);
    expect(await h.waiting()).toEqual([]);
  });
});

describe('кто ждёт последнего нажатия кандидата', () => {
  const item = (company: string, reason: string, url: string) => ({ company, reason, url });
  const queue = (open: readonly object[]) => ({ listOpen: () => open }) as never;

  it('проверка на любом сайте и любая причина на площадке, где нажимает человек', () => {
    const open = [
      item('А', 'captcha', 'https://jobs.lever.co/a/1'),
      item('Б', 'account_required', FORM),
      item('В', 'other', 'https://jobs.lever.co/v/1'),
    ];
    expect(waitingForCheck(queue(open), 'alice')).toEqual({ companies: ['А', 'Б'], free: 197 });
  });
});

describe('почему отклик сразу идёт кандидату', () => {
  it.each([
    [FORM, 'captcha'],
    ['https://acme.zohorecruit.com.au/jobs/Careers/1', 'captcha'],
    ['https://jobs.smartrecruiters.com/acme/1', 'captcha'],
    ['https://www.careers-page.com/acme/job/63698R9W', 'other'],
    ['https://recruiting.paylocity.com/recruiting/jobs/Details/1', 'other'],
    ['https://jobs.dayforcehcm.com/en-US/acme/CANDIDATEPORTAL/jobs/1', 'other'],
    ['https://jobs.lever.co/acme/1', null],
    ['https://evil.example/recruiting.paylocity.com', null],
    [undefined, null],
  ])('%s — %s', (url, reason) => expect(byHandReason(url)).toBe(reason));

  it('B1012: новое поручение снимает только условия площадки, но не проверку и не непрочитанные вопросы', () => {
    expect(byHandReason('https://www.careers-page.com/acme/job/63698R9W', true)).toBeNull();
    expect(byHandReason(FORM, true)).toBe('captcha');
    expect(byHandReason('https://recruiting.paylocity.com/recruiting/jobs/Details/1', true)).toBe('other');
    expect(byHandReason('https://jobs.dayforcehcm.com/en-US/acme/CANDIDATEPORTAL/jobs/1', true)).toBe('other');
  });
});
