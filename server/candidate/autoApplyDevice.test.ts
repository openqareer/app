import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AutoApplyPlatform } from '../../shared/autoApply';
import type { HhResumeSnapshot } from '../../shared/hhCandidateSession';
import { autoApplyRuleKey, autoAttemptId, contactedCompanyKeys } from '../domain/autoApply';
import { createAutoApplyService, type AutoApplyCard, type AutoApplyPorts } from './autoApplyDevice';
import { platformStopOf, resumePlatform } from './autoApplyStops';
import { SqliteCandidateActionRepository } from './sqliteCandidateActionRepository';
import {
  SqliteCandidateAutomationRepository,
  type CandidateAutomationMode,
  type CandidateAutomationQueuePayload,
} from './sqliteCandidateAutomationRepository';
import { SqliteHhSessionRepository } from './sqliteHhSessionRepository';

const KEY = Buffer.alloc(32, 29);
const ROLES = ['Head of Engineering'];
/** Понедельник, 10:00 по Москве: окно hh.ru открыто. */
const START = Date.parse('2026-10-12T07:00:00.000Z');
const at = (minutes: number): Date => new Date(START + minutes * 60_000);

const SNAPSHOT: HhResumeSnapshot = {
  resumes: [{ id: 'resume-1', title: 'Технический директор' }] as unknown as HhResumeSnapshot['resumes'],
  selected: { id: 'resume-1' } as unknown as HhResumeSnapshot['selected'],
  readAt: at(0).toISOString(),
};

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

function setup(
  overrides: Partial<AutoApplyPorts> = {},
  mode: CandidateAutomationMode = 'approval_required',
  platforms: readonly AutoApplyPlatform[] = ['hh'],
) {
  const directory = mkdtempSync(path.join(tmpdir(), 'auto-apply-'));
  const databasePath = path.join(directory, 'app.sqlite');
  const database = new DatabaseSync(databasePath);
  database.exec("CREATE TABLE candidates (id TEXT PRIMARY KEY) STRICT; INSERT INTO candidates VALUES ('alice'), ('bob');");
  const repository = new SqliteCandidateAutomationRepository(database, KEY);
  const actions = new SqliteCandidateActionRepository(database);
  const hh = new SqliteHhSessionRepository({ databasePath, encryptionKey: KEY });
  cleanups.push(() => {
    hh.close();
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });
  repository.acceptConsent('alice', 'drafts', 'B452-1', 'drafts');
  repository.acceptConsent('alice', 'send_after_approval', 'B452-1', 'send');
  if (mode === 'automatic') repository.acceptConsent('alice', 'automatic_submission', 'B452-1', 'auto');
  const settings = {
    enabled: true,
    mode,
    rules: { roles: ROLES, minimumMatchPercent: 80, platforms: [...platforms], excludeStopCompanies: true },
  };
  repository.saveSettings('alice', settings, at(0).toISOString());
  hh.saveSnapshot('alice', SNAPSHOT);
  const cards: AutoApplyCard[] = [];
  const applied: string[] = [];
  const spent: string[] = [];
  const refunded: string[] = [];
  const ports: AutoApplyPorts = {
    repository,
    actions,
    hh,
    plan: async () => ({ allowed: true, spend: (key) => spent.push(key) > 0, charge: () => undefined }),
    refund: (_candidateId, key) => void refunded.push(key),
    hasMandate: () => true,
    applications: () => cards,
    alreadySent: () => false,
    isOpenVacancy: () => true,
    confirmedResumes: () => new Set(['resume-1']),
    resumeFor: (snapshot) => snapshot,
    isResumeFresh: () => true,
    markApplied: (_candidateId, { applicationId }) => void applied.push(applicationId!),
    random: () => 0,
    ...overrides,
  };
  const service = createAutoApplyService(ports);
  return { repository, actions, hh, service, ports, settings, cards, applied, spent, refunded };
}

type Harness = ReturnType<typeof setup>;

function queue(
  { repository }: Harness,
  payload: Partial<CandidateAutomationQueuePayload> = {},
  options: { readonly automatic?: boolean; readonly minute?: number } = {},
) {
  const number = payload.clusterId ?? '1';
  const now = at(options.minute ?? 0).toISOString();
  const item = repository.addQueueItem(
    'alice',
    {
      clusterId: number,
      applicationId: `application-${number}`,
      platform: 'hh',
      title: 'Head of Engineering',
      role: 'Head of Engineering',
      company: `Компания ${number}`,
      targetUrl: `https://hh.ru/vacancy/${number}`,
      requirements: { matched: 4, total: 5 },
      letterText: `Письмо ${number}`,
      materials: [],
      ...payload,
    },
    'today',
    options.automatic ?? false,
    now,
  );
  return options.automatic ? item : repository.transitionQueueItem('alice', item.id, 'approve', now)!;
}

/** Первый срок по расписанию — через две минуты после одобрения. */
async function claimDue({ service }: Harness, minute = 2) {
  await service.claim('alice', at(minute - 2));
  return service.claim('alice', at(minute));
}

const journal = ({ repository }: Harness) =>
  repository.schedulerRepository.listJournal('alice', { now: at(600).toISOString() });

const DAY = 24 * 60;

const removedCodes = (harness: ReturnType<typeof setup>) =>
  Object.fromEntries(
    harness.repository.schedulerRepository
      .listJournal('alice', { periodDays: 7, limit: 10, now: at(5).toISOString() })
      .filter(({ result }) => result === 'removed')
      .map(({ queueItemId, failureCode }) => [queueItemId, failureCode]),
  );

describe('срок одобрения письма', () => {
  it('одобренное больше недели назад снова ждёт одобрения и не уходит', async () => {
    const harness = setup();
    const item = queue(harness);

    harness.service.closeAbandoned('alice', at(7 * DAY));
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');

    expect((await harness.service.claim('alice', at(7 * DAY + 1))).task).toBeNull();
    const returned = harness.repository.getQueueItem('alice', item.id)!;
    expect(returned).toMatchObject({ status: 'pending_approval', payload: { letterText: 'Письмо 1' } });
    expect(returned.payload.approvedAt ?? null).toBeNull();

    harness.repository.transitionQueueItem('alice', item.id, 'approve', at(7 * DAY + 2).toISOString());
    await harness.service.claim('alice', at(7 * DAY + 2));
    expect((await harness.service.claim('alice', at(7 * DAY + 10))).task?.taskId).toBe(item.id);
  });

  it('отданное приложению по сроку не возвращается: оно могло уйти', async () => {
    const harness = setup();
    const item = queue(harness);
    await claimDue(harness);
    harness.repository.returnExpiredApprovals(
      'alice',
      at(8 * DAY).toISOString(),
      (id) => harness.actions.getReceipt('alice', id) !== null,
    );
    expect(harness.repository.getQueueItem('alice', item.id)?.status).not.toBe('pending_approval');
  });
});

describe('остановка всей серии из прежней версии', () => {
  const stopSeries = (harness: Harness, itemId: string) => {
    const { schedulerRepository } = harness.repository;
    schedulerRepository.appendJournalEntry({
      candidateId: 'alice', queueItemId: itemId, platform: 'hh', result: 'error', attempted: true,
      localDate: '2026-10-12', company: 'Компания 1', occurredAt: at(1).toISOString(),
      failureCode: 'captcha', eventKey: 'прежняя-ошибка',
    });
    schedulerRepository.setRuntime('alice', {
      status: 'error', consecutiveErrors: 3, lastFailureCode: 'captcha', nextSendAt: null,
    }, at(1).toISOString());
  };

  it('становится остановкой площадки, и «Продолжить» её снимает', async () => {
    const harness = setup();
    const item = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    stopSeries(harness, item.id);

    expect((await harness.service.claim('alice', at(5))).task).toBeNull();
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'captcha', itemId: item.id });
    expect(harness.repository.schedulerRepository.getRuntime('alice')).toMatchObject({ consecutiveErrors: 0 });

    resumePlatform(harness.actions, 'alice', 'hh');
    // Компания прежней ошибки отдыхает: туда отклик мог уйти.
    expect((await harness.service.claim('alice', at(120))).task?.vacancyId).toBe('2');
  });

  it('общую паузу кандидата не снимает', () => {
    const harness = setup();
    const item = queue(harness);
    stopSeries(harness, item.id);
    harness.repository.schedulerRepository.setRuntime('alice', { emergencyPaused: true }, at(2).toISOString());
    harness.service.closeAbandoned('alice', at(3));
    expect(harness.repository.schedulerRepository.getRuntime('alice')).toMatchObject({ emergencyPaused: true });
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toBeNull();
  });
});

describe('выдача автоотклика приложению', () => {
  it('ждёт паузу, выдаёт одно задание и открывает квитанцию до отправки', async () => {
    const harness = setup();
    const item = queue(harness);

    expect(await harness.service.claim('alice', at(0))).toEqual({ task: null, nextCheckAt: at(2).toISOString() });
    const claim = await harness.service.claim('alice', at(2));

    expect(claim.task).toEqual({
      taskId: item.id,
      platform: 'hh',
      vacancyId: '1',
      resumeId: 'resume-1',
      resumeTitle: 'Технический директор',
      letter: 'Письмо 1',
    });
    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('pending');
    expect(harness.hh.getAttempt('alice', autoAttemptId(item.id))?.outcome).toBeNull();
    expect(harness.spent).toEqual([item.id]);
  });

  it('две открытые копии приложения получают одно задание на двоих', async () => {
    const harness = setup();
    queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    await harness.service.claim('alice', at(0));

    const claims = await Promise.all([
      harness.service.claim('alice', at(2)),
      harness.service.claim('alice', at(2)),
      createAutoApplyService(harness.ports).claim('alice', at(2)),
    ]);

    expect(claims.filter(({ task }) => task)).toHaveLength(1);
    expect((await harness.service.claim('alice', at(3))).task).toBeNull();
  });

  it('после перезапуска приложения незакрытое задание не выдаётся снова, а закрывается как неизвестное', async () => {
    const harness = setup();
    const item = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    await claimDue(harness);

    expect((await harness.service.claim('alice', at(16))).task).toBeNull();
    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('pending');
    expect((await harness.service.claim('alice', at(17))).task).toBeNull();

    expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({ status: 'attempted', failureCode: 'no_confirmation' });
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('attempted');
    // Неясный отклик ждёт проверки, остальные идут дальше.
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toBeNull();
    expect((await harness.service.claim('alice', at(120))).task?.vacancyId).toBe('2');
    expect(harness.service.settle('alice', item.id, { outcome: 'failed', failureCode: 'captcha' }, at(121))).toBe(false);
  });

  it('Mac спал дольше срока: точный поздний исход записывается отправленным', async () => {
    const harness = setup();
    const item = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    await claimDue(harness);
    await harness.service.claim('alice', at(20));

    expect(harness.service.settle('alice', item.id, { outcome: 'sent' }, at(21))).toBe(true);

    expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({ status: 'delivered', failureCode: null });
    expect(harness.hh.getAttempt('alice', autoAttemptId(item.id))?.outcome).toBe('sent');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('sent');
    expect(harness.applied).toEqual(['application-1']);
    const { schedulerRepository } = harness.repository;
    expect(schedulerRepository.countDailyAttempts('alice', '2026-10-12', 'hh')).toBe(1);
    expect(harness.service.settle('alice', item.id, { outcome: 'sent' }, at(22))).toBe(false);
    expect((await harness.service.claim('alice', at(30))).task?.vacancyId).toBe('2');
  });

  it('поздний исход не снимает остановку из-за другого отклика', async () => {
    const harness = setup();
    const item = queue(harness);
    await claimDue(harness);
    const next = queue(harness, { clusterId: '2' });
    await harness.service.claim('alice', at(20));
    expect((await harness.service.claim('alice', at(40))).task?.taskId).toBe(next.id);
    harness.service.settle('alice', next.id, { outcome: 'failed', failureCode: 'captcha' }, at(41));

    expect(harness.service.settle('alice', item.id, { outcome: 'sent' }, at(42))).toBe(true);

    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'captcha', itemId: next.id });
  });

  it('сбой при открытии квитанции ничего не оставляет: отклик выдаётся в следующий раз', async () => {
    const harness = setup();
    const item = queue(harness);
    await harness.service.claim('alice', at(0));
    vi.spyOn(harness.hh, 'startAttempt').mockImplementationOnce(() => {
      throw new Error('database is locked');
    });

    await expect(harness.service.claim('alice', at(2))).rejects.toThrow('database is locked');
    expect(harness.actions.getReceipt('alice', item.id)).toBeNull();
    expect(harness.refunded).toEqual([item.id]);
    expect((await harness.service.claim('alice', at(3))).task?.taskId).toBe(item.id);
  });

  it('пачка без квитанции от прежнего сбоя очередь не держит', async () => {
    const harness = setup();
    const item = queue(harness);
    harness.actions.createBatch(item.id, 'alice', at(0).toISOString());

    expect((await claimDue(harness)).task?.taskId).toBe(item.id);
  });

  it('просроченное задание закрывается и при выключенных автооткликах', async () => {
    const harness = setup();
    const item = queue(harness);
    await claimDue(harness);
    harness.repository.saveSettings('alice', { ...harness.settings, enabled: false });

    await harness.service.claim('alice', at(20));

    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('attempted');
  });

  it.each([
    ['тариф не Max', { plan: async () => ({ allowed: false, spend: () => true, charge: () => undefined }) }, 'max_plan_required'],
    ['нет разрешения действовать от имени', { hasMandate: () => false }, 'apply_mandate_required'],
    ['вход в hh.ru истёк', { isSignedOut: () => true }, 'not_signed_in'],
    ['лимит тарифа исчерпан', { plan: async () => ({ allowed: true, spend: () => false, charge: () => undefined }) }, 'quota_exhausted'],
  ] as const)('не выдаёт: %s', async (_name, overrides, code) => {
    const harness = setup(overrides);
    const item = queue(harness);

    expect((await claimDue(harness)).task).toBeNull();
    expect(harness.actions.getReceipt('alice', item.id)).toBeNull();
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');
    expect(harness.repository.schedulerRepository.getRuntime('alice').lastFailureCode).toBe(code);
  });

  it('препятствие снято — отклик выдаётся, причина остановки пропадает', async () => {
    let signedOut = true;
    const harness = setup({ isSignedOut: () => signedOut });
    queue(harness);
    await claimDue(harness);
    signedOut = false;

    expect((await harness.service.claim('alice', at(3))).task).not.toBeNull();
    expect(harness.repository.schedulerRepository.getRuntime('alice')).toMatchObject({ status: 'waiting', lastFailureCode: null });
  });

  it('без согласия, на паузе и при экстренной остановке не выдаёт и то, что уже в очереди', async () => {
    const revoked = setup();
    queue(revoked);
    revoked.repository.revokeConsent('alice', 'send_after_approval', at(1).toISOString());
    expect((await claimDue(revoked)).task).toBeNull();

    const paused = setup();
    queue(paused);
    paused.repository.setPause('alice', at(600).toISOString());
    expect((await claimDue(paused)).task).toBeNull();

    const emergency = setup();
    queue(emergency);
    emergency.repository.schedulerRepository.setEmergencyPause('alice', true, at(1).toISOString());
    expect((await claimDue(emergency)).task).toBeNull();

    const switchedOff = setup();
    queue(switchedOff);
    switchedOff.actions.setKillSwitch('candidate:alice', true, 'manual_pause');
    expect((await claimDue(switchedOff)).task).toBeNull();
  });

  it('пауза на несколько дней заканчивается сама, экстренная остановка — нет', async () => {
    const pauseUntil = (harness: Harness) => {
      harness.repository.setPause('alice', at(60).toISOString());
      harness.actions.setKillSwitch('candidate:alice', true, 'manual_pause');
    };
    const ended = setup();
    queue(ended);
    pauseUntil(ended);
    expect((await claimDue(ended, 30)).task).toBeNull();
    expect((await ended.service.claim('alice', at(70))).task).not.toBeNull();

    const stopped = setup();
    queue(stopped);
    pauseUntil(stopped);
    stopped.repository.schedulerRepository.setEmergencyPause('alice', true, at(1).toISOString());
    expect((await claimDue(stopped, 70)).task).toBeNull();
  });

  it('остановку, которую кандидат нажал сам, срок паузы не снимает', async () => {
    const harness = setup();
    queue(harness);
    harness.repository.setPause('alice', at(60).toISOString());
    harness.actions.setKillSwitch('candidate:alice', true, 'candidate_requested_stop');

    expect((await claimDue(harness, 70)).task).toBeNull();
    expect(harness.actions.isKillSwitchActive('hh', 'alice')).toBe(true);
  });

  it('вне окна отправки ждёт открытия окна', async () => {
    const harness = setup();
    queue(harness, {}, { minute: 9 * 60 });

    const claim = await harness.service.claim('alice', at(9 * 60));

    expect(claim.task).toBeNull();
    expect(claim.nextCheckAt).toBe('2026-10-13T07:00:00.000Z');
  });

  it('дневной лимит считает и неудачные попытки', async () => {
    const harness = setup();
    const { schedulerRepository } = harness.repository;
    schedulerRepository.saveSchedule('alice', { ...schedulerRepository.getSchedule('alice'), dailyLimits: { hh: 1, linkedin: 1, site: 1 } });
    queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    const first = await claimDue(harness);
    harness.service.settle('alice', first.task!.taskId, { outcome: 'sent' }, at(3));

    const second = await harness.service.claim('alice', at(10));

    expect(second.task).toBeNull();
    expect(schedulerRepository.getRuntime('alice').status).toBe('daily_limit_reached');
  });
});

describe('какой отклик уходит следующим', () => {
  it('компания, куда откликались меньше 14 дней назад, ждёт и не держит очередь', async () => {
    const harness = setup();
    const waiting = queue(harness, { clusterId: '1', company: 'Ромашка' });
    queue(harness, { clusterId: '2' });
    harness.cards.push({ id: 'x', stage: 'applied', appliedAt: at(-60).toISOString(), vacancy: { company: 'ромашка' } });

    expect((await claimDue(harness)).task?.vacancyId).toBe('2');
    expect(harness.repository.getQueueItem('alice', waiting.id)?.status).toBe('approved');
  });

  it('стоп-компания не уходит, даже одобренная раньше', async () => {
    const harness = setup();
    queue(harness, { clusterId: '1', company: 'Стоп' });
    harness.repository.addStopCompany('alice', 'Стоп', 'manual');

    expect((await claimDue(harness)).task).toBeNull();
  });

  it('B952: факт письма исправили — по правилу отклик не уходит и ждёт одобрения, следующий идёт', async () => {
    const harness = setup({ isLetterTrue: (item) => item.payload.clusterId !== '1' }, 'automatic');
    const rule = { ruleKey: autoApplyRuleKey(ROLES), fit: 75 };
    const outdated = queue(harness, { clusterId: '1', ...rule }, { automatic: true });
    queue(harness, { clusterId: '2', ...rule }, { automatic: true });

    expect((await claimDue(harness)).task?.vacancyId).toBe('2');
    expect(harness.repository.getQueueItem('alice', outdated.id)?.status).toBe('pending_approval');
  });

  it('закрытая вакансия и уже отправленный отклик выходят из очереди без остановки', async () => {
    const harness = setup({
      isOpenVacancy: (item) => item.payload.clusterId !== '1',
      alreadySent: (_candidateId, item) => item.payload.clusterId === '2',
    });
    const closed = queue(harness, { clusterId: '1' });
    const sent = queue(harness, { clusterId: '2' });
    queue(harness, { clusterId: '3' });

    expect((await claimDue(harness)).task?.vacancyId).toBe('3');
    expect(harness.repository.getQueueItem('alice', closed.id)?.status).toBe('removed');
    expect(harness.repository.getQueueItem('alice', sent.id)?.status).toBe('removed');
    expect(removedCodes(harness)).toEqual({ [closed.id]: 'vacancy_closed', [sent.id]: 'already_applied' });
  });

  it('B997: снятие без отправки пишет причину и не входит в число отправленных за день', async () => {
    const harness = setup({
      isOpenVacancy: (item) => item.payload.clusterId !== '1',
      isOtherVacancy: (item) => item.payload.clusterId === '1',
    });
    const other = queue(harness, { clusterId: '1' });
    const external = queue(harness, { clusterId: '2' });
    await claimDue(harness);
    harness.service.settle('alice', external.id, { outcome: 'failed', failureCode: 'external_apply' }, at(3));
    expect(removedCodes(harness)).toEqual({ [other.id]: 'role_mismatch', [external.id]: 'external_apply' });
    const day = at(3).toISOString().slice(0, 10);
    expect(harness.repository.schedulerRepository.deliveryStats('alice', day, at(3).toISOString()).sentToday).toBe(0);
  });

  it('B922: отклик в неподходящий город выходит из очереди с причиной, ничего не отправляя', async () => {
    const harness = setup({ recordProblem: (item) => (item.payload.clusterId === '1' ? 'place_mismatch' : null) });
    const wrong = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });

    expect((await claimDue(harness)).task?.vacancyId).toBe('2');
    expect(harness.repository.getQueueItem('alice', wrong.id)?.status).toBe('removed');
    const journal = harness.repository.schedulerRepository.listJournal('alice', { periodDays: 7, limit: 10, now: at(1).toISOString() });
    expect(journal.find(({ queueItemId }) => queueItemId === wrong.id)).toMatchObject({ result: 'removed', attempted: false, failureCode: 'place_mismatch' });
  });

  it('вакансия, куда отклик мог уйти рукой с неясным исходом, сама не отправляется', async () => {
    const harness = setup();
    const attempt = harness.hh.startAttempt('alice', { vacancyId: '1', resumeId: 'resume-1', now: at(-300) });
    harness.hh.finishAttempt('alice', attempt, { outcome: 'failed', failureCode: 'no_confirmation', now: at(-299) });
    const item = queue(harness, { clusterId: '1' });

    expect((await claimDue(harness)).task).toBeNull();
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('removed');
  });

  it('после ручной проверки «вы не робот» площадка получает час тишины', async () => {
    const harness = setup();
    const attempt = harness.hh.startAttempt('alice', { vacancyId: '99', resumeId: 'resume-1', now: at(-5) });
    harness.hh.finishAttempt('alice', attempt, { outcome: 'failed', failureCode: 'captcha', now: at(-4) });
    queue(harness);

    expect((await claimDue(harness)).task).toBeNull();
    expect((await harness.service.claim('alice', at(63))).task?.vacancyId).toBe('1');
  });
});

describe('«Отправлять сразу»', () => {
  it('работает только с отдельным согласием', async () => {
    const harness = setup({}, 'automatic');
    queue(harness, { ruleKey: autoApplyRuleKey(ROLES), fit: 75 }, { automatic: true });
    harness.repository.revokeConsent('alice', 'automatic_submission', at(1).toISOString());

    expect((await claimDue(harness)).task).toBeNull();
  });

  it('одобренное правилом уходит только по нынешнему правилу', async () => {
    const harness = setup({}, 'automatic');
    queue(harness, { clusterId: '1', ruleKey: autoApplyRuleKey(['Другая роль']), fit: 75 }, { automatic: true });
    queue(harness, { clusterId: '2', ruleKey: autoApplyRuleKey(ROLES), fit: 75 }, { automatic: true });

    expect((await claimDue(harness)).task?.vacancyId).toBe('2');
  });

  it('порог подняли — одобренное правилом с меньшим процентом не уходит, одобренное кандидатом уходит', async () => {
    const harness = setup({}, 'automatic');
    const ruleKey = autoApplyRuleKey(ROLES);
    harness.repository.saveSettings('alice', {
      ...harness.settings,
      rules: { ...harness.settings.rules, minimumMatchPercent: 90 },
    });
    queue(harness, { clusterId: '1', ruleKey, fit: 75 }, { automatic: true });
    queue(harness, { clusterId: '2', ruleKey, fit: 75 });

    expect((await claimDue(harness)).task?.vacancyId).toBe('2');
  });
});

describe('исход автоотклика', () => {
  it('подтверждённый: квитанция, журнал, карточка, следующий после паузы', async () => {
    const harness = setup();
    const item = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    await claimDue(harness);

    expect(harness.service.settle('alice', item.id, { outcome: 'sent' }, at(3))).toBe(true);

    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('delivered');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('sent');
    expect(harness.applied).toEqual(['application-1']);
    expect(journal(harness)).toMatchObject([{ result: 'delivered', receiptId: item.id, attempted: true }]);
    expect((await harness.service.claim('alice', at(4))).task).toBeNull();
    expect((await harness.service.claim('alice', at(5))).task?.vacancyId).toBe('2');
  });

  it('повторный и чужой ответ ничего не меняют', async () => {
    const harness = setup();
    const item = queue(harness);
    await claimDue(harness);
    harness.service.settle('alice', item.id, { outcome: 'sent' }, at(3));

    expect(harness.service.settle('alice', item.id, { outcome: 'failed', failureCode: 'captcha' }, at(4))).toBe(false);
    expect(harness.service.settle('bob', item.id, { outcome: 'sent' }, at(4))).toBe(false);
    expect(harness.service.settle('alice', 'нет-такого', { outcome: 'sent' }, at(4))).toBe(false);
    expect(journal(harness)).toHaveLength(1);
  });

  it('капча: очередь стоит до решения кандидата, отклик не повторяется', async () => {
    const harness = setup();
    const item = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    await claimDue(harness);
    harness.service.settle('alice', item.id, { outcome: 'failed', failureCode: 'captcha' }, at(3));

    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('attempted');
    expect(harness.refunded).toEqual([]);
    expect(harness.applied).toEqual([]);
    expect((await harness.service.claim('alice', at(300))).task).toBeNull();

    resumePlatform(harness.actions, 'alice', 'hh');
    expect((await harness.service.claim('alice', at(300))).task?.vacancyId).toBe('2');
  });

  it.each(['questionnaire_required', 'consent_required', 'relocation_warning'])(
    '%s: ждёт кандидата только этот отклик, следующий уходит после паузы',
    async (failureCode) => {
      const harness = setup();
      const item = queue(harness, { clusterId: '1' });
      queue(harness, { clusterId: '2' });
      await claimDue(harness);
      expect(harness.service.settle('alice', item.id, { outcome: 'failed', failureCode }, at(3))).toBe(true);

      expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({ status: 'failed', failureCode });
      expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('failed');
      expect(harness.refunded).toEqual([item.id]);
      expect(journal(harness)).toMatchObject([{ result: 'error', failureCode, attempted: false }]);
      const { schedulerRepository } = harness.repository;
      expect(schedulerRepository.countDailyAttempts('alice', '2026-10-12', 'hh')).toBe(0);

      expect((await harness.service.claim('alice', at(3))).task).toBeNull();
      const next = (await harness.service.claim('alice', at(5))).task!;
      expect(next.vacancyId).toBe('2');
      harness.service.settle('alice', next.taskId, { outcome: 'sent' }, at(6));
      // Сам он больше не уходит: ответить на вопросы может только кандидат.
      expect((await harness.service.claim('alice', at(60))).task).toBeNull();
    },
  );

  it('hh.ru принял отклик без письма: отправлен, но hh.ru стоит, пока кандидат не увидит', async () => {
    const harness = setup();
    const item = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    await claimDue(harness);
    harness.service.settle('alice', item.id, { outcome: 'sent', failureCode: 'sent_without_letter' }, at(3));

    expect(harness.applied).toEqual(['application-1']);
    expect(harness.refunded).toEqual([]);
    expect(harness.repository.schedulerRepository.countDailyAttempts('alice', '2026-10-12', 'hh')).toBe(1);
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'sent_without_letter', itemId: item.id });
    expect((await harness.service.claim('alice', at(60))).task).toBeNull();
  });

  it('вышел из hh.ru до открытия вакансии: тот же отклик уходит после входа', async () => {
    const harness = setup();
    const item = queue(harness);
    await claimDue(harness);
    harness.service.settle('alice', item.id, { outcome: 'failed', failureCode: 'not_signed_in', submitted: false }, at(3));

    expect(harness.refunded).toEqual([item.id]);
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'not_signed_in', itemId: null });
    expect((await harness.service.claim('alice', at(60))).task).toBeNull();
    resumePlatform(harness.actions, 'alice', 'hh');
    expect((await harness.service.claim('alice', at(61))).task?.taskId).toBe(item.id);
  });

  it('hh.ru увидел VPN до отправки: отклик ждёт в очереди, лимит и квитанция его не засчитывают', async () => {
    const harness = setup();
    const item = queue(harness);
    await claimDue(harness);
    harness.service.settle('alice', item.id, { outcome: 'failed', failureCode: 'hh_vpn_check', submitted: false }, at(3));

    expect(harness.refunded).toEqual([item.id]);
    expect(harness.actions.getReceipt('alice', item.id)).toBeNull();
    expect(harness.hh.recentAttempts('alice', at(3))).toEqual([]);
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'hh_vpn_check', itemId: null });
    expect((await harness.service.claim('alice', at(60))).task).toBeNull();
    resumePlatform(harness.actions, 'alice', 'hh');
    expect((await harness.service.claim('alice', at(61))).task?.taskId).toBe(item.id);
  });

  it('незакрытая квитанция другого действия не прячет выданный отклик', async () => {
    const harness = setup();
    harness.actions.createBatch('чужая-пачка', 'alice', at(-60).toISOString());
    harness.actions.createPendingReceipts(
      'чужая-пачка', 'alice', [{ id: 'чужая', platform: 'hh', actionKind: 'hh_resume_boost' }], at(-60).toISOString(),
    );
    queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    expect((await claimDue(harness)).task).not.toBeNull();
    expect((await harness.service.claim('alice', at(10))).task).toBeNull();
  });

  it('незнакомая страница: не отправлено, но площадка стоит до «Продолжить»', async () => {
    const harness = setup();
    const item = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    await claimDue(harness);
    harness.service.settle('alice', item.id, { outcome: 'failed', failureCode: 'no_response_button' }, at(3));

    expect(harness.refunded).toEqual([item.id]);
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'no_response_button', itemId: item.id });
    // Компания на 14 дней не закрыта, и отклик дня не потрачен.
    expect(contactedCompanyKeys([], journal(harness), at(4)).size).toBe(0);
    expect(harness.repository.schedulerRepository.countDailyAttempts('alice', '2026-10-12', 'hh')).toBe(0);
    expect((await harness.service.claim('alice', at(60))).task).toBeNull();
    resumePlatform(harness.actions, 'alice', 'hh');
    expect((await harness.service.claim('alice', at(61))).task?.vacancyId).toBe('2');
  });

  it('окно было занято: отклик остаётся в очереди и уходит позже один раз', async () => {
    const harness = setup();
    const item = queue(harness);
    await claimDue(harness);
    expect(harness.service.settle('alice', item.id, { outcome: 'failed', failureCode: 'apply_running' }, at(3))).toBe(true);

    expect(harness.actions.getReceipt('alice', item.id)).toBeNull();
    expect(harness.hh.getAttempt('alice', autoAttemptId(item.id))).toBeNull();
    expect(harness.refunded).toEqual([item.id]);
    expect(journal(harness)).toEqual([]);
    expect((await harness.service.claim('alice', at(3))).task).toBeNull();
    expect((await harness.service.claim('alice', at(5))).task?.taskId).toBe(item.id);
  });

  it('отклик там уже есть: карточка отправлена, очередь идёт дальше', async () => {
    const harness = setup();
    const item = queue(harness, { clusterId: '1' });
    queue(harness, { clusterId: '2' });
    await claimDue(harness);
    harness.service.settle('alice', item.id, { outcome: 'failed', failureCode: 'already_applied' }, at(3));

    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('removed');
    expect(harness.applied).toEqual(['application-1']);
    expect((await harness.service.claim('alice', at(5))).task?.vacancyId).toBe('2');
  });

  it('снятый с очереди во время отправки отклик всё равно записывается отправленным', async () => {
    const harness = setup();
    const item = queue(harness);
    await claimDue(harness);
    harness.repository.transitionQueueItem('alice', item.id, 'remove', at(2).toISOString());

    expect(harness.service.settle('alice', item.id, { outcome: 'sent' }, at(3))).toBe(true);

    expect(harness.applied).toEqual(['application-1']);
    expect(journal(harness)).toContainEqual(expect.objectContaining({ result: 'delivered', receiptId: item.id }));
  });
});
