import { describe, expect, it } from 'vitest';
import { at, BOTH, NOT_SUBMITTED, queue, RESUME, runtime, setup, type Harness } from '../testHelpers/autoApplyHarness';
import { LINKEDIN_REST_MS } from './autoApplyLanes';
import { platformStopOf, resumePlatform } from './autoApplyStops';

const HOUR = LINKEDIN_REST_MS / 60_000;

describe('автоотклик LinkedIn', () => {
  it('приложение получает номер вакансии и резюме кандидата, квитанция открыта до отправки', async () => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '501');
    await harness.claim(0);

    expect((await harness.claim(2)).task).toEqual({
      taskId: item.id, platform: 'linkedin', vacancyId: '501', jobId: '501', resume: RESUME,
    });
    expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({
      status: 'pending', platform: 'linkedin', actionKind: 'linkedin_easy_apply',
    });
    expect((await harness.claim(3)).task).toBeNull();

    expect(harness.settle(item.id, { outcome: 'sent' }, 4)).toBe(true);
    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('delivered');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('sent');
    expect(harness.applied).toEqual(['card-501']);
    expect(harness.settle(item.id, { outcome: 'sent' }, 5)).toBe(false);
  });

  it('версия приложения без LinkedIn получает только hh.ru', async () => {
    const harness = setup();
    queue(harness, 'linkedin', '501');
    await harness.claim(0, ['hh']);
    expect((await harness.claim(2, ['hh'])).task).toBeNull();
    queue(harness, 'hh', '101', 2);
    expect((await harness.claim(5, ['hh'])).task).toMatchObject({ platform: 'hh', vacancyId: '101' });
  });

  it('площадку сняли с правила — одобренный отклик туда не уходит', async () => {
    const harness = setup(['hh']);
    queue(harness, 'linkedin', '501');
    await harness.claim(0);
    expect((await harness.claim(2)).task).toBeNull();
  });

  it('LinkedIn без hh.ru не ждёт резюме и входа в hh.ru', async () => {
    const harness = setup(['linkedin'], { isSignedOut: () => true });
    queue(harness, 'linkedin', '501');
    await harness.claim(0);
    expect((await harness.claim(2)).task?.platform).toBe('linkedin');
  });

  it('вход в hh.ru истёк — отклики LinkedIn уходят', async () => {
    const harness = setup(BOTH, { isSignedOut: () => true });
    queue(harness, 'hh', '101');
    queue(harness, 'linkedin', '501');
    await harness.claim(0);
    expect((await harness.claim(2)).task?.platform).toBe('linkedin');
  });
});

describe('последняя проверка перед отправкой', () => {
  const claimed = async (harness: Harness) => {
    const item = queue(harness, 'linkedin', '501');
    await harness.claim(0);
    const { claimId } = await harness.claim(2);
    const maySend = (minute: number, claim = claimId!) => harness.service.maySend('alice', item.id, claim, at(minute));
    return { item, maySend };
  };

  it('ничего не изменилось — отправлять можно, но только по своей выдаче и пока она не закрыта', async () => {
    const harness = setup();
    const { item, maySend } = await claimed(harness);
    expect(await maySend(3)).toBe(true);
    expect(await maySend(3, at(1).toISOString())).toBe(false);
    expect(await harness.service.maySend('bob', item.id, at(2).toISOString(), at(3))).toBe(false);
    // Mac спал дольше срока выдачи.
    expect(await maySend(17)).toBe(false);
    harness.settle(item.id, { outcome: 'sent' }, 4);
    expect(await maySend(5)).toBe(false);
  });

  it.each<[string, (harness: Harness) => void]>([
    ['пауза', ({ repository }) => void repository.setPause('alice', at(600).toISOString(), at(2).toISOString())],
    ['экстренная остановка', ({ actions }) => void actions.setKillSwitch('candidate:alice', true, 'manual_kill')],
    ['согласие отозвано', ({ repository }) => void repository.revokeConsent('alice', 'send_after_approval')],
    ['LinkedIn снят с правила', ({ repository }) => {
      const { rules } = repository.getSettings('alice');
      repository.saveSettings('alice', { enabled: true, mode: 'approval_required', rules: { ...rules, platforms: ['hh'] } });
    }],
    ['автоотклики выключены', ({ repository }) => {
      const { rules } = repository.getSettings('alice');
      repository.saveSettings('alice', { enabled: false, mode: 'approval_required', rules });
    }],
  ])('%s, пока форма заполнялась: не отправляет', async (_name, change) => {
    const harness = setup();
    const { maySend } = await claimed(harness);
    change(harness);
    expect(await maySend(3)).toBe(false);
  });

  it('поручение или тариф закончились: не отправляет', async () => {
    let allowed = true;
    const harness = setup(BOTH, { hasMandate: () => allowed });
    const { maySend } = await claimed(harness);
    expect(await maySend(3)).toBe(true);
    allowed = false;
    expect(await maySend(3)).toBe(false);
  });
});

describe('исход прежней выдачи', () => {
  it('не закрывает новую: её отправляет другое окно приложения', async () => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '501');
    await harness.claim(0);
    const first = await harness.claim(2);
    harness.settle(item.id, { ...NOT_SUBMITTED('not_started'), claimId: first.claimId }, 3);
    const second = await harness.claim(HOUR + 4);
    expect(second.task?.taskId).toBe(item.id);
    expect(second.claimId).not.toBe(first.claimId);

    // Ответ на первый исход потерялся, и приложение прислало его ещё раз.
    expect(harness.settle(item.id, { ...NOT_SUBMITTED('not_started'), claimId: first.claimId }, HOUR + 5)).toBe(false);
    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('pending');
    expect(harness.settle(item.id, { outcome: 'sent', claimId: second.claimId }, HOUR + 6)).toBe(true);
    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('delivered');
  });
});

describe('LinkedIn остановился до отправки', () => {
  it('своего резюме нет: отклик ждёт в очереди и hh.ru не держит', async () => {
    const harness = setup(BOTH, { ownResume: () => null });
    const item = queue(harness, 'linkedin', '501');
    queue(harness, 'hh', '101');
    await harness.claim(0);
    expect((await harness.claim(2)).task?.platform).toBe('hh');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');
  });

  it.each(['not_signed_in', 'captcha', 'not_english'])('%s: отклик ждёт кандидата, hh.ru идёт дальше', async (code) => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '501');
    queue(harness, 'hh', '101');
    await harness.claim(0);
    await harness.claim(2);

    expect(harness.settle(item.id, NOT_SUBMITTED(code), 3)).toBe(true);

    expect(harness.actions.getReceipt('alice', item.id)).toBeNull();
    expect(harness.refunded).toEqual([item.id]);
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');
    expect(platformStopOf(harness.actions, 'alice', 'linkedin')).toEqual({ code: `linkedin_${code}`, itemId: null });
    // Другие действия в LinkedIn этот шаг не останавливает.
    expect(harness.actions.isKillSwitchActive('linkedin', 'alice')).toBe(false);
    const next = (await harness.claim(5)).task!;
    expect(next.platform).toBe('hh');
    harness.settle(next.taskId, { outcome: 'sent' }, 6);
    expect((await harness.claim(10)).task).toBeNull();

    resumePlatform(harness.actions, 'alice', 'linkedin');
    expect((await harness.claim(12)).task?.taskId).toBe(item.id);
  });

  it('«Продолжить» не снимает остановку LinkedIn по другой причине', async () => {
    const harness = setup();
    queue(harness, 'linkedin', '501');
    harness.actions.setKillSwitch('candidate:alice:linkedin', true, 'account_restricted');
    resumePlatform(harness.actions, 'alice', 'linkedin');
    expect(harness.actions.isKillSwitchActive('linkedin', 'alice')).toBe(true);
    await harness.claim(0);
    expect((await harness.claim(2)).task).toBeNull();
  });

  it('окно занято или LinkedIn не открылся: час отдыха, hh.ru не ждёт', async () => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '501');
    queue(harness, 'hh', '101');
    await harness.claim(0);
    await harness.claim(2);
    harness.settle(item.id, NOT_SUBMITTED('not_started'), 3);

    const next = (await harness.claim(5)).task!;
    expect(next.platform).toBe('hh');
    harness.settle(next.taskId, { outcome: 'sent' }, 6);
    expect((await harness.claim(HOUR)).task).toBeNull();
    expect((await harness.claim(HOUR + 4)).task?.taskId).toBe(item.id);
  });

  it('незнакомый вопрос: не отправлено, лимит возвращён, остальные отклики идут дальше', async () => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '501');
    queue(harness, 'hh', '101');
    await harness.claim(0);
    await harness.claim(2);
    harness.settle(item.id, NOT_SUBMITTED('questionnaire_required'), 3);

    expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({ status: 'failed', failureCode: 'questionnaire_required' });
    expect(harness.refunded).toEqual([item.id]);
    expect(platformStopOf(harness.actions, 'alice', 'linkedin')).toBeNull();
    expect((await harness.claim(5)).task?.platform).toBe('hh');
  });

  it('отклик на сайте компании выходит из очереди без остановки', async () => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '501');
    queue(harness, 'linkedin', '502');
    await harness.claim(0);
    await harness.claim(2);
    harness.settle(item.id, NOT_SUBMITTED('external_apply'), 3);

    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('removed');
    expect((await harness.claim(5)).task).toMatchObject({ jobId: '502' });
  });
});

describe('LinkedIn мог принять отклик', () => {
  it('LinkedIn отвечает «уже откликались»: карточка отправлена, лимит возвращён, остановки нет', async () => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '1');
    queue(harness, 'linkedin', '2');
    await harness.claim(0);
    const { task } = await harness.claim(2);
    expect(harness.settle(task!.taskId, NOT_SUBMITTED('already_applied'), 3)).toBe(true);
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('removed');
    expect(harness.applied).toHaveLength(1);
    expect(harness.refunded).toEqual([item.id]);
    expect(platformStopOf(harness.actions, 'alice', 'linkedin')).toBeNull();
    expect((await harness.claim(6)).task).toMatchObject({ vacancyId: '2' });
  });

  it('исход неизвестен: не повторяется, остальные отклики идут дальше', async () => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '501');
    queue(harness, 'linkedin', '502');
    queue(harness, 'hh', '101');
    await harness.claim(0);
    await harness.claim(2);
    harness.settle(item.id, { outcome: 'failed', failureCode: 'no_confirmation' }, 3);

    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('attempted');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('attempted');
    expect(harness.refunded).toEqual([]);
    expect(platformStopOf(harness.actions, 'alice', 'linkedin')).toBeNull();
    const seen: string[] = [];
    for (const minute of [5, 30, 60, 90]) {
      const { task } = await harness.claim(minute);
      if (!task) continue;
      seen.push(task.platform);
      harness.settle(task.taskId, { outcome: 'sent' }, minute + 1);
    }
    expect(seen.sort()).toEqual(['hh', 'linkedin']);
  });

  it('hh.ru остановился на своём отклике — LinkedIn идёт дальше', async () => {
    const harness = setup();
    const item = queue(harness, 'hh', '101');
    queue(harness, 'hh', '102');
    queue(harness, 'linkedin', '501');
    await harness.claim(0);
    await harness.claim(2);
    harness.settle(item.id, { outcome: 'failed', failureCode: 'captcha' }, 3);

    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'captcha', itemId: item.id });
    expect((await harness.claim(5)).task?.platform).toBe('linkedin');
  });

  it('капча после отправки считается неизвестным исходом, а не «не отправлено»', async () => {
    const harness = setup();
    const item = queue(harness, 'linkedin', '501');
    await harness.claim(0);
    await harness.claim(2);
    harness.settle(item.id, { outcome: 'failed', failureCode: 'captcha' }, 3);

    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('attempted');
    expect(platformStopOf(harness.actions, 'alice', 'linkedin')).toEqual({ code: 'captcha', itemId: item.id });
  });

  it('«не отправлено» от hh.ru на веру не берётся: там это решают коды', async () => {
    const harness = setup();
    const item = queue(harness, 'hh', '101');
    await harness.claim(0);
    await harness.claim(2);
    harness.settle(item.id, NOT_SUBMITTED('captcha'), 3);

    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('attempted');
    expect(harness.refunded).toEqual([]);
  });
});

describe('окна и лимиты двух площадок', () => {
  const limits = ({ repository }: Harness, dailyLimits: { hh: number; linkedin: number }) => {
    const { schedulerRepository } = repository;
    const schedule = schedulerRepository.getSchedule('alice');
    schedulerRepository.saveSchedule('alice', { ...schedule, dailyLimits: { ...schedule.dailyLimits, ...dailyLimits } });
  };

  it('лимит LinkedIn на сегодня вышел — hh.ru уходит, и поставленный позже тоже', async () => {
    const harness = setup();
    limits(harness, { hh: 10, linkedin: 1 });
    queue(harness, 'linkedin', '501');
    queue(harness, 'linkedin', '502');
    await harness.claim(0);
    const first = (await harness.claim(2)).task!;
    harness.settle(first.taskId, { outcome: 'sent' }, 3);
    expect((await harness.claim(6)).task).toBeNull();
    expect(runtime(harness).status).toBe('waiting');

    queue(harness, 'hh', '101', 7);
    expect((await harness.claim(12)).task?.platform).toBe('hh');
  });

  it('лимит вышел у обеих — ждут завтра', async () => {
    const harness = setup();
    limits(harness, { hh: 1, linkedin: 1 });
    queue(harness, 'linkedin', '501');
    queue(harness, 'hh', '101');
    queue(harness, 'hh', '102');
    await harness.claim(0);
    harness.settle((await harness.claim(2)).task!.taskId, { outcome: 'sent' }, 3);
    harness.settle((await harness.claim(6)).task!.taskId, { outcome: 'sent' }, 7);

    expect((await harness.claim(12)).task).toBeNull();
    expect(runtime(harness).status).toBe('daily_limit_reached');
  });

  it('окно LinkedIn закрыто до понедельника — отклик hh.ru в пятницу не ждёт', async () => {
    const harness = setup();
    const friday = 4 * 24 * 60;
    queue(harness, 'linkedin', '501', friday);
    await harness.claim(friday);
    queue(harness, 'hh', '101', friday + 5);

    expect((await harness.claim(friday + 10)).task?.platform).toBe('hh');
  });
});
