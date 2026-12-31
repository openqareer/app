import { describe, expect, it } from 'vitest';
import type { AutoApplyPlatform } from '../../shared/autoApply';
import { at, NOT_SUBMITTED, queue, RESUME, setup } from '../testHelpers/autoApplyHarness';
import { createAutoApplyLanes, LaneRest, SITE_REST_MS, type AutoApplyLanePorts } from './autoApplyLanes';
import { platformStopOf, resumePlatform } from './autoApplyStops';

const ALL: readonly AutoApplyPlatform[] = ['hh', 'linkedin', 'site'];
const REST = SITE_REST_MS / 60_000;

describe('автоотклик через форму работодателя', () => {
  it('приложение получает адрес формы, письмо и резюме, квитанция открыта до отправки', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);

    expect((await harness.claim(2, ALL)).task).toEqual({
      taskId: item.id,
      platform: 'site',
      vacancyId: '1',
      applicationId: 'card-1',
      url: 'https://jobs.lever.co/acme/1/apply',
      company: 'Компания 1',
      letter: 'Письмо 1',
      isLetterFactual: true,
      resume: RESUME,
    });
    expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({
      status: 'pending', platform: 'site', actionKind: 'site_apply',
    });
    // Второе окно приложения того же задания не получит.
    expect((await harness.claim(3, ALL)).task).toBeNull();

    expect(harness.settle(item.id, { outcome: 'sent' }, 4)).toBe(true);
    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('delivered');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('sent');
    expect(harness.applied).toEqual(['card-1']);
    expect(harness.settle(item.id, { outcome: 'sent' }, 5)).toBe(false);
  });

  it('B1012: письмо одобрило правило, а не кандидат: верность сведений под ним не поручена', () => {
    const item = queue(setup(ALL), 'site', '1', 0, undefined, 'automatic_consent');
    const ports = { siteForm: () => item.payload.targetUrl, ownResume: () => RESUME } as unknown as AutoApplyLanePorts;
    const task = createAutoApplyLanes(ports, new LaneRest()).site.task(item, at(0));
    expect(task).toMatchObject({ letter: 'Письмо 1' });
    expect(task).not.toHaveProperty('isLetterFactual');
  });

  it('версия приложения без форм и правило без сайтов отклик не получают', async () => {
    const old = setup(ALL);
    queue(old, 'site', '1');
    await old.claim(0);
    expect((await old.claim(2)).task).toBeNull();

    const other = setup(['hh', 'linkedin']);
    queue(other, 'site', '1');
    await other.claim(0, ALL);
    expect((await other.claim(2, ALL)).task).toBeNull();
  });

  it('кандидат отправляет форму сам: этот отклик из очереди уже не уйдёт', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    expect(harness.service.takeByHand('alice', '1', false, at(1))).toBe('taken');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('removed');
    expect(harness.service.takeByHand('alice', 'другая', false, at(1))).toBe('taken');
    await harness.claim(1, ALL);
    expect((await harness.claim(5, ALL)).task).toBeNull();
  });

  it('форму уже отправляет приложение: вручную нажать нельзя, потерянный исход держит 15 минут', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    expect((await harness.claim(2, ALL)).task).not.toBeNull();
    expect(harness.service.takeByHand('alice', '1', false, at(3))).toBe('running');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');
    // Исход так и не пришёл: отклик закрыт как неизвестный и сам не повторится.
    expect(harness.service.takeByHand('alice', '1', false, at(20))).toBe('unknown');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('attempted');
    expect(harness.service.takeByHand('alice', '1', true, at(21))).toBe('taken');
  });

  it('второй компьютер: исход первого неизвестен, повтор — только по слову кандидата', () => {
    const { service } = setup(ALL);
    expect(service.takeByHand('alice', '1', false, at(1))).toBe('taken');
    expect(service.takeByHand('alice', '1', false, at(2))).toBe('unknown');
    expect(service.takeByHand('alice', '1', true, at(3))).toBe('taken');
    service.settleByHand('alice', '1', false, at(4));
    expect(service.takeByHand('alice', '1', false, at(5))).toBe('taken');
    service.settleByHand('alice', '1', true, at(6));
    service.settleByHand('alice', '1', false, at(7));
    expect(service.takeByHand('alice', '1', false, at(8))).toBe('sent');
    expect(service.takeByHand('alice', '1', true, at(9))).toBe('sent');
  });

  it('ручная отправка без подтверждения: автоотклик эту вакансию не берёт', async () => {
    const harness = setup(ALL);
    harness.service.takeByHand('alice', '1', false, at(0));
    const item = queue(harness, 'site', '1');
    queue(harness, 'site', '2');
    await harness.claim(0, ALL);
    expect((await harness.claim(2, ALL)).task).toMatchObject({ vacancyId: '2' });
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('removed');
  });

  it('форма больше не узнаётся: отклик выходит из очереди, следующий уходит', async () => {
    const harness = setup(ALL, {
      siteForm: ({ payload }) => (payload.clusterId === '1' ? null : `${payload.targetUrl}/apply`),
    });
    const item = queue(harness, 'site', '1');
    queue(harness, 'site', '2');
    await harness.claim(0, ALL);

    expect((await harness.claim(2, ALL)).task).toMatchObject({ vacancyId: '2' });
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('removed');
  });

  it('своего резюме нет: отклик ждёт в очереди', async () => {
    const harness = setup(ALL, { ownResume: () => null });
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    expect((await harness.claim(2, ALL)).task).toBeNull();
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');
  });

  it('перед нажатием сервер проверяет ещё раз: пауза останавливает и начатый отклик', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    const { claimId } = await harness.claim(2, ALL);
    expect(await harness.service.maySend('alice', item.id, claimId!, at(3))).toBe(true);
    harness.repository.setPause('alice', at(600).toISOString(), at(3).toISOString());
    expect(await harness.service.maySend('alice', item.id, claimId!, at(4))).toBe(false);
  });

  it('окно форм занято: сайты отдыхают, hh.ru не ждёт', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    queue(harness, 'hh', '101');
    await harness.claim(0, ALL);
    await harness.claim(2, ALL);
    harness.settle(item.id, NOT_SUBMITTED('apply_running'), 3);

    expect(harness.refunded).toEqual([item.id]);
    const next = (await harness.claim(5, ALL)).task!;
    expect(next.platform).toBe('hh');
    harness.settle(next.taskId, { outcome: 'sent' }, 6);
    expect((await harness.claim(REST + 8, ALL)).task?.taskId).toBe(item.id);
  });

  it.each(['consent_required', 'questionnaire_required'])(
    '%s до нажатия: отклик остаётся кандидату, следующий сайт уходит',
    async (code) => {
      const harness = setup(ALL);
      const item = queue(harness, 'site', '1');
      queue(harness, 'site', '2');
      await harness.claim(0, ALL);
      await harness.claim(2, ALL);
      harness.settle(item.id, NOT_SUBMITTED(code), 3);

      expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({ status: 'failed', failureCode: code });
      expect(harness.refunded).toEqual([item.id]);
      expect(platformStopOf(harness.actions, 'alice', 'site')).toBeNull();
      expect((await harness.claim(30, ALL)).task).toMatchObject({ platform: 'site', vacancyId: '2' });
    },
  );

  it.each(['form_unknown', 'form_not_opened', 'form_not_filled'])(
    'B979: %s — выходит только этот отклик, лимит возвращён, следующий сайт уходит',
    async (code) => {
      const harness = setup(ALL);
      const item = queue(harness, 'site', '1');
      queue(harness, 'site', '2');
      await harness.claim(0, ALL);
      await harness.claim(2, ALL);
      harness.settle(item.id, NOT_SUBMITTED(code), 3);

      expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({ status: 'failed', failureCode: code });
      expect(harness.refunded).toEqual([item.id]);
      expect(platformStopOf(harness.actions, 'alice', 'site')).toBeNull();
      expect((await harness.claim(30, ALL)).task).toMatchObject({ platform: 'site', vacancyId: '2' });
    },
  );

  it('B979: три отказа подряд — до завтра стоит только эта площадка, лимит возвращён за каждый', async () => {
    // Площадку называет адрес формы: сама вакансия бывает на сайте компании.
    const harness = setup(ALL, {
      siteForm: ({ payload: { targetUrl, clusterId } }) =>
        targetUrl.includes('ashbyhq') ? targetUrl : `https://jobs.lever.co/acme/${clusterId}/apply`,
    });
    /** Приложение спрашивает раз в десять минут; `null` — отклика нет. */
    const take = async (minute: number) => {
      for (let step = 0; step <= 8; step += 1) {
        const now = minute + step * 10;
        const { task } = await harness.claim(now, ALL);
        if (task) return { task, now };
      }
      return null;
    };
    const lever = ['1', '2', '3', '4'].map((id) => queue(harness, 'site', id, 0, `https://acme.test/jobs/${id}`));
    let minute = 0;
    for (const item of lever.slice(0, 3)) {
      const taken = (await take(minute))!;
      expect(taken.task.taskId).toBe(item.id);
      harness.settle(item.id, NOT_SUBMITTED('form_unknown'), taken.now + 1);
      minute = taken.now + 2;
    }
    expect(harness.refunded).toEqual(lever.slice(0, 3).map(({ id }) => id));
    expect(await take(minute)).toBeNull();

    const other = queue(harness, 'site', '5', 0, 'https://jobs.ashbyhq.com/acme/5');
    const next = (await take(minute + 90))!;
    expect(next.task.taskId).toBe(other.id);
    harness.settle(other.id, { outcome: 'sent' }, next.now + 1);

    expect(harness.repository.getQueueItem('alice', lever[3]!.id)?.status).toBe('approved');
    expect((await take(24 * 60))?.task.taskId).toBe(lever[3]!.id);
  });

  describe('B979: сайт работодателя не открылся', () => {
    const DAY = 24 * 60;
    const LEVER = 'https://jobs.lever.co/acme';
    const open = () =>
      setup(ALL, { siteForm: ({ payload }) => payload.targetUrl });
    /** Приложение спрашивает раз в десять минут; `null` — отклика нет. */
    const take = async (harness: ReturnType<typeof setup>, minute: number, steps = 8) => {
      for (let step = 0; step <= steps; step += 1) {
        const now = minute + step * 10;
        const { task } = await harness.claim(now, ALL);
        if (task) return { task, now };
      }
      return null;
    };

    it('отклик остаётся в очереди, лимит цел, площадка ждёт сутки, другие идут дальше', async () => {
      const harness = open();
      const first = queue(harness, 'site', '1', 0, `${LEVER}/1`);
      const second = queue(harness, 'site', '2', 0, `${LEVER}/2`);
      const taken = (await take(harness, 0))!;
      expect(taken.task.taskId).toBe(first.id);
      expect(harness.settle(first.id, NOT_SUBMITTED('site_not_opened'), taken.now + 1)).toBe(true);

      expect(harness.actions.getReceipt('alice', first.id)).toBeNull();
      expect(harness.refunded).toEqual([first.id]);
      expect(harness.applied).toEqual([]);
      expect(platformStopOf(harness.actions, 'alice', 'site')).toBeNull();
      expect(harness.repository.getQueueItem('alice', first.id)).toMatchObject({
        status: 'approved',
        payload: { letterText: 'Письмо 1' },
      });
      expect(harness.repository.getQueueItem('alice', second.id)?.status).toBe('approved');
      expect(await take(harness, taken.now + 2)).toBeNull();

      const other = queue(harness, 'site', '3', 0, 'https://jobs.ashbyhq.com/acme/3');
      const next = (await take(harness, taken.now + 100))!;
      expect(next.task.taskId).toBe(other.id);
      harness.settle(other.id, { outcome: 'sent' }, next.now + 1);

      // Полночь паузу не снимает: счёт идёт от самого отказа.
      expect(await take(harness, taken.now + DAY - 90, 8)).toBeNull();
      expect((await take(harness, taken.now + DAY + 1))?.task.taskId).toBe(first.id);
    });

    it('второй раз подряд на том же отклике: он достаётся кандидату, следующая проба — на другом', async () => {
      const harness = open();
      const first = queue(harness, 'site', '1', 0, `${LEVER}/1`);
      const second = queue(harness, 'site', '2', 0, `${LEVER}/2`);
      let minute = 0;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const taken = (await take(harness, minute))!;
        expect(taken.task.taskId).toBe(first.id);
        harness.settle(first.id, NOT_SUBMITTED('site_not_opened'), taken.now + 1);
        minute = taken.now + DAY + 2;
      }
      expect(harness.actions.getReceipt('alice', first.id)).toMatchObject({
        status: 'failed',
        failureCode: 'site_not_opened',
      });
      expect(harness.refunded).toEqual([first.id, first.id]);
      expect(platformStopOf(harness.actions, 'alice', 'site')).toBeNull();
      expect(await take(harness, minute - 100)).toBeNull();
      expect((await take(harness, minute))?.task.taskId).toBe(second.id);
    });

    it('без отметки «не нажимали» исход неизвестен: сам отклик не повторяется', async () => {
      const harness = open();
      const item = queue(harness, 'site', '1', 0, `${LEVER}/1`);
      const taken = (await take(harness, 0))!;
      harness.settle(item.id, { outcome: 'failed', failureCode: 'site_not_opened' }, taken.now + 1);
      expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('attempted');
      expect(harness.refunded).toEqual([]);
    });
  });

  it('B1012: форма ждёт ответов из «Настроить»: отклик остаётся в очереди и уходит после них', async () => {
    let missing = false;
    const harness = setup(ALL, { awaitsAnswers: () => missing });
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    await harness.claim(2, ALL);
    missing = true;
    expect(harness.settle(item.id, NOT_SUBMITTED('form_answers_needed'), 3)).toBe(true);
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');
    expect(harness.refunded).toEqual([item.id]);
    expect(platformStopOf(harness.actions, 'alice', 'site')).toBeNull();
    const later = async (from: number) => {
      for (let step = 0; step < 6; step += 1) {
        const { task } = await harness.claim(from + step * 10, ALL);
        if (task) return task.taskId;
      }
      return null;
    };
    expect(await later(20)).toBeNull();
    missing = false;
    expect(await later(100)).toBe(item.id);
  });

  it('B1012: приложение просит ответы, которых сервер не ждёт: отклик достаётся кандидату, а не ходит кругом', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    await harness.claim(2, ALL);
    harness.settle(item.id, NOT_SUBMITTED('form_answers_needed'), 3);
    expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({ status: 'failed', failureCode: 'questionnaire_required' });
  });

  it('B979: без отметки «не нажимали» тот же код — неизвестный исход, лимит не возвращается', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    await harness.claim(2, ALL);
    harness.settle(item.id, { outcome: 'failed', failureCode: 'form_unknown' }, 3);
    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('attempted');
    expect(harness.refunded).toEqual([]);
  });

  it('проверка до нажатия снимает только этот отклик: лимит цел, следующий сайт уходит, повтора нет', async () => {
    const harness = setup(ALL);
    const first = queue(harness, 'site', '1');
    queue(harness, 'site', '2');
    await harness.claim(0, ALL);
    await harness.claim(2, ALL);
    harness.settle(first.id, NOT_SUBMITTED('form_captcha'), 3);

    expect(harness.actions.getReceipt('alice', first.id)).toMatchObject({ status: 'failed', failureCode: 'form_captcha' });
    expect(harness.refunded).toEqual([first.id]);
    expect(platformStopOf(harness.actions, 'alice', 'site')).toBeNull();
    const { schedulerRepository } = harness.repository;
    expect(schedulerRepository.countDailyAttempts('alice', at(3).toISOString().slice(0, 10), 'site')).toBe(0);
    const next = (await harness.claim(30, ALL)).task!;
    expect(next).toMatchObject({ platform: 'site', vacancyId: '2' });
    harness.settle(next.taskId, { outcome: 'sent' }, 31);
    expect((await harness.claim(300, ALL)).task).toBeNull();
    // Кандидат открывает его сам: прежняя попытка не выдаёт себя за возможную отправку.
    expect(harness.service.takeByHand('alice', '1', false, at(301))).toBe('taken');
  });

  it('проверка после нажатия: отклик мог уйти, поэтому он не отдаётся как неотправленный', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    await harness.claim(2, ALL);
    harness.settle(item.id, { outcome: 'failed', failureCode: 'form_captcha' }, 3);
    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('attempted');
    expect(harness.refunded).toEqual([]);
  });

  it.each(['form_account_required'])(
    '%s до нажатия: лимит возвращён, стоят только сайты, hh.ru идёт дальше',
    async (code) => {
      const harness = setup(ALL);
      const item = queue(harness, 'site', '1');
      queue(harness, 'site', '2');
      queue(harness, 'hh', '101');
      await harness.claim(0, ALL);
      await harness.claim(2, ALL);
      harness.settle(item.id, NOT_SUBMITTED(code), 3);

      expect(harness.actions.getReceipt('alice', item.id)).toMatchObject({ status: 'failed', failureCode: code });
      expect(harness.refunded).toEqual([item.id]);
      expect(platformStopOf(harness.actions, 'alice', 'site')).toEqual({ code, itemId: item.id });
      const next = (await harness.claim(30, ALL)).task!;
      expect(next.platform).toBe('hh');
      harness.settle(next.taskId, { outcome: 'sent' }, 31);
      expect((await harness.claim(60, ALL)).task).toBeNull();
      resumePlatform(harness.actions, 'alice', 'site');
      expect((await harness.claim(90, ALL)).task).toMatchObject({ platform: 'site', vacancyId: '2' });
    },
  );

  it('нажатие без подтверждения: не повторяется, лимит не возвращается', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    await harness.claim(2, ALL);
    harness.settle(item.id, { outcome: 'failed', failureCode: 'no_confirmation' }, 3);

    expect(harness.actions.getReceipt('alice', item.id)?.status).toBe('attempted');
    expect(harness.refunded).toEqual([]);
    expect((await harness.claim(300, ALL)).task).toBeNull();
  });

  it('сайт форму не принял: отклик не отправлен, лимит возвращён, площадка не стоит', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '1');
    await harness.claim(0, ALL);
    await harness.claim(2, ALL);
    harness.settle(item.id, { outcome: 'failed', failureCode: 'form_rejected', submitted: false }, 3);

    expect(harness.actions.getReceipt('alice', item.id)?.status ?? 'none').not.toBe('attempted');
    expect(harness.refunded).toEqual([item.id]);
    expect(platformStopOf(harness.actions, 'alice', 'site')).toBeNull();
    expect((await harness.claim(300, ALL)).task).toBeNull();
  });

  it('дневной лимит сайтов свой: hh.ru после него уходит', async () => {
    const harness = setup(ALL);
    const { schedulerRepository } = harness.repository;
    const schedule = schedulerRepository.getSchedule('alice');
    schedulerRepository.saveSchedule('alice', { ...schedule, dailyLimits: { hh: 10, linkedin: 10, site: 1 } });
    queue(harness, 'site', '1');
    queue(harness, 'site', '2');
    queue(harness, 'hh', '101');
    await harness.claim(0, ALL);
    harness.settle((await harness.claim(2, ALL)).task!.taskId, { outcome: 'sent' }, 3);
    expect((await harness.claim(12, ALL)).task?.platform).toBe('hh');
  });
});
