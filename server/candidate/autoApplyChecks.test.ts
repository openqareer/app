import { describe, expect, it } from 'vitest';
import type { AutoApplyPlatform, AutoApplyReport } from '../../shared/autoApply';
import { at, queue, setup, type Harness } from '../testHelpers/autoApplyHarness';
import { autoAttemptId } from '../domain/autoApply';
import { AUTO_CHECK_GAP_MS, AUTO_CHECK_TRIES } from './autoApplyChecks';
import { platformStopOf } from './autoApplyStops';

const ALL: readonly AutoApplyPlatform[] = ['hh', 'linkedin', 'site'];
const UNKNOWN: AutoApplyReport = { outcome: 'failed', failureCode: 'no_confirmation' };

async function claimNext(harness: Harness, from: number) {
  for (let minute = from; minute <= from + 80; minute += 10) {
    const { task } = await harness.claim(minute, ALL);
    if (task) return { task, minute };
  }
  return null;
}

/** Отклик ушёл в неизвестность: приложение нажало и не увидело ответа. */
async function unknown(platform: AutoApplyPlatform, id = '101', harness = setup(ALL)) {
  const item = queue(harness, platform, id);
  const { minute } = (await claimNext(harness, 0))!;
  harness.settle(item.id, UNKNOWN, minute + 1);
  return { harness, item, minute: minute + 1 };
}

/** Проверка отклика не нашла. */
async function notSent(platform: 'hh' | 'linkedin') {
  const { harness, item, minute } = await unknown(platform);
  const { checkId } = check(harness, minute + 6)!;
  harness.service.settleCheck('alice', item.id, { checkId, seen: 'not_sent' }, at(minute + 7));
  return { harness, item, minute: minute + 7 };
}

/** Та же вакансия площадки под другой карточкой. */
function addTwin({ repository }: Harness, platform: AutoApplyPlatform, id: string) {
  const targetUrl = platform === 'hh' ? `https://hh.ru/vacancy/${id}` : `https://www.linkedin.com/jobs/view/${id}`;
  const twin = repository.addQueueItem(
    'alice',
    {
      clusterId: `twin-${id}`, applicationId: `card-twin-${id}`, platform, title: 'CTO', role: 'CTO',
      company: 'Другое название', targetUrl, requirements: { matched: 4, total: 5 }, letterText: 'Письмо', materials: [],
    },
    'today',
    false,
    at(0).toISOString(),
  );
  repository.transitionQueueItem('alice', twin.id, 'approve', at(0).toISOString());
}

const check = (harness: Harness, minute: number) => harness.service.claimCheck('alice', at(minute));
const receipt = (harness: Harness, id: string) => harness.actions.getReceipt('alice', id);

describe('B922: неясный отклик проверяется только чтением', () => {
  it.each([
    ['hh', '101'],
    ['linkedin', '102'],
  ] as const)('%s: отклик нашёлся — карточка отправлена, второго отклика нет', async (platform, id) => {
    const { harness, item, minute } = await unknown(platform, id);
    expect(check(harness, minute + 1)).toBeNull();
    const task = check(harness, minute + 6)!;
    expect(task).toEqual({ taskId: item.id, platform, postingId: id, checkId: at(minute + 6).toISOString() });
    expect(harness.service.settleCheck('alice', item.id, { checkId: task.checkId, seen: 'sent' }, at(minute + 7))).toBe(true);
    expect(receipt(harness, item.id)).toMatchObject({ status: 'delivered', failureCode: null });
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('sent');
    expect(harness.applied).toEqual([`card-${id}`]);
    expect(check(harness, 5_000)).toBeNull();
    expect(await claimNext(harness, 5_000)).toBeNull();
  });

  it.each(['hh', 'linkedin'] as const)('%s: отклика нет — «не отправлено», сам второй раз не уходит', async (platform) => {
    const { harness, item, minute } = await unknown(platform);
    const { checkId } = check(harness, minute + 6)!;
    expect(harness.service.settleCheck('alice', item.id, { checkId, seen: 'not_sent' }, at(minute + 7))).toBe(true);
    expect(receipt(harness, item.id)).toMatchObject({ status: 'failed', failureCode: 'check_not_sent' });
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('failed');
    expect(harness.refunded).toEqual([item.id]);
    expect(harness.applied).toEqual([]);
    expect(harness.service.unconfirmed('alice', at(minute + 8))).toMatchObject({ taskId: item.id, code: 'check_not_sent' });
    // И под другой карточкой через месяц — тоже нет.
    addTwin(harness, platform, '101');
    expect(await claimNext(harness, 43_200)).toBeNull();
    // Проверка могла смотреть под другим аккаунтом: рукой — только после предупреждения.
    expect(harness.service.takeByHand('alice', '101', undefined, at(43_300))).toBe('unknown');
    expect(harness.service.takeByHand('alice', '101', true, at(43_301))).toBe('taken');
  });

  it.each(['hh', 'linkedin'] as const)('%s: настоящий «отправлен» побеждает «не отправлен» проверки', async (platform) => {
    const { harness, item, minute } = await notSent(platform);
    const late = () => harness.settle(item.id, { outcome: 'sent' }, minute + 1);
    expect(await late()).toBe(true);
    expect(receipt(harness, item.id)).toMatchObject({ status: 'delivered', failureCode: null });
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('sent');
    expect(harness.applied).toEqual(['card-101']);
    expect(harness.service.unconfirmed('alice', at(minute + 2))).toBeNull();
    if (platform === 'hh') {
      const attempts = harness.hh.attemptsFor('alice', '101');
      expect(attempts).toMatchObject([{ id: autoAttemptId(item.id), outcome: 'sent', failureCode: null }]);
    }
    expect(harness.service.takeByHand('alice', '101', true, at(minute + 3))).toBe('sent');
    // Второй раз то же сообщение ничего не меняет и не списывает.
    expect(await late()).toBe(false);
    expect(harness.charged).toEqual([item.id]);
  });

  it('после «не отправлен» проверки меняет исход только «отправлен»', async () => {
    const { harness, item, minute } = await notSent('linkedin');
    expect(await harness.settle(item.id, UNKNOWN, minute + 1)).toBe(false);
    expect(await harness.settle(item.id, { outcome: 'failed', failureCode: 'form_rejected', submitted: false }, minute + 1)).toBe(false);
    expect(receipt(harness, item.id)).toMatchObject({ status: 'failed', failureCode: 'check_not_sent' });
    expect(harness.charged).toEqual([]);
  });

  it('прочие неудачи поздний «отправлен» не меняет', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'site', '101');
    const { minute } = (await claimNext(harness, 0))!;
    harness.settle(item.id, { outcome: 'failed', failureCode: 'form_rejected', submitted: false }, minute + 1);
    expect(receipt(harness, item.id)?.status).toBe('failed');
    expect(await harness.settle(item.id, { outcome: 'sent' }, minute + 2)).toBe(false);
    expect(receipt(harness, item.id)).toMatchObject({ status: 'failed', failureCode: 'form_rejected' });
    expect(harness.charged).toEqual([]);
  });

  it('ничего не видно: три проверки с промежутками, дальше «не подтверждён»', async () => {
    const { harness, item, minute } = await unknown('linkedin');
    let now = minute;
    for (let tries = 1; tries <= AUTO_CHECK_TRIES; tries += 1) {
      now += 9 * 60;
      const { checkId } = check(harness, now)!;
      expect(check(harness, now + 1)).toBeNull();
      harness.service.settleCheck('alice', item.id, { checkId, seen: 'unclear' }, at(now + 1));
      const shown = harness.service.unconfirmed('alice', at(now + 2));
      expect(shown?.code ?? null).toBe(tries === AUTO_CHECK_TRIES ? 'no_confirmation' : null);
    }
    expect(check(harness, now + 5_000)).toBeNull();
    expect(receipt(harness, item.id)?.status).toBe('attempted');
  });

  it('приложение взяло проверку и пропало: проверок всё равно не больше трёх', async () => {
    const { harness, minute } = await unknown('hh');
    const given = [1, 2, 3, 4, 5].filter((step) => check(harness, minute + step * 600) !== null);
    expect(given).toHaveLength(AUTO_CHECK_TRIES);
    expect(harness.service.unconfirmed('alice', at(minute + 4_000))).toMatchObject({ code: 'no_confirmation' });
  });

  it('окно занято: попытка не считается', async () => {
    const { harness, item, minute } = await unknown('hh');
    for (let step = 1; step <= 6; step += 1) {
      const { checkId } = check(harness, minute + step * 60)!;
      harness.service.settleCheck('alice', item.id, { checkId, seen: 'busy' }, at(minute + step * 60 + 1));
    }
    const { checkId } = check(harness, minute + 600)!;
    const busy = () => harness.service.settleCheck('alice', item.id, { checkId, seen: 'busy' }, at(minute + 601));
    expect([busy(), busy()]).toEqual([true, false]);
  });

  it('между проверками разных вакансий — несколько минут', async () => {
    const { harness, minute } = await unknown('hh', '101');
    const second = queue(harness, 'linkedin', '202', minute);
    const claimed = (await claimNext(harness, minute + 10))!;
    harness.settle(second.id, UNKNOWN, claimed.minute + 1);
    const start = claimed.minute + 30;
    expect(check(harness, start)).not.toBeNull();
    expect(check(harness, start + AUTO_CHECK_GAP_MS / 60_000 - 1)).toBeNull();
    expect(check(harness, start + AUTO_CHECK_GAP_MS / 60_000)).not.toBeNull();
  });

  it('скрытое «не подтверждён» не прячет узнанное позже «не отправлен»', async () => {
    const { harness, item, minute } = await unknown('hh');
    const later = minute + 25 * 60;
    expect(harness.service.unconfirmed('alice', at(later))?.code).toBe('no_confirmation');
    harness.service.markSeen('alice', item.id, at(later));
    const { checkId } = check(harness, later + 1)!;
    harness.service.settleCheck('alice', item.id, { checkId, seen: 'not_sent' }, at(later + 2));
    expect(harness.service.unconfirmed('alice', at(later + 3))?.code).toBe('check_not_sent');
  });

  it('запоздавший и чужой ответ ничего не меняет', async () => {
    const { harness, item, minute } = await unknown('hh');
    const { checkId } = check(harness, minute + 6)!;
    const settle = (who: string, id: string) => harness.service.settleCheck(who, item.id, { checkId: id, seen: 'sent' }, at(minute + 7));
    expect(settle('alice', at(1).toISOString())).toBe(false);
    expect(settle('bob', checkId)).toBe(false);
    expect(receipt(harness, item.id)?.status).toBe('attempted');
    expect(settle('alice', checkId)).toBe(true);
    expect(settle('alice', checkId)).toBe(false);
  });

  it('форма работодателя позже не читается: сразу «не подтверждён»', async () => {
    const { harness, item, minute } = await unknown('site');
    expect(check(harness, minute + 600)).toBeNull();
    expect(harness.service.unconfirmed('alice', at(minute))).toEqual({
      taskId: item.id, code: 'no_confirmation', platform: 'site', company: 'Компания 101', applicationId: 'card-101',
    });
    harness.service.markSeen('alice', item.id, at(minute + 1));
    expect(harness.service.unconfirmed('alice', at(minute + 2))).toBeNull();
  });

  it('приложение закрыли посреди отклика: проверка тоже будет', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'linkedin', '101');
    const { minute } = (await claimNext(harness, 0))!;
    harness.service.closeAbandoned('alice', at(minute + 16));
    expect(check(harness, minute + 22)).toMatchObject({ taskId: item.id, postingId: '101' });
  });

  it.each<[string, (harness: Harness) => void]>([
    ['общая остановка', ({ actions }) => void actions.setKillSwitch('global', true, 'stop')],
    ['остановка площадки', ({ actions }) => void actions.setKillSwitch('platform:linkedin', true, 'stop')],
    ['остановка кандидата', ({ actions }) => void actions.setKillSwitch('candidate:alice', true, 'manual_pause')],
    ['остановка его LinkedIn', ({ actions }) => void actions.setKillSwitch('candidate:alice:linkedin', true, 'stop')],
    ['пауза', ({ repository }) => void repository.setPause('alice', at(100_000).toISOString())],
    ['аварийная пауза', ({ repository }) => void repository.schedulerRepository.setEmergencyPause('alice', true)],
  ])('%s: площадку не открываем даже для чтения', async (_name, stop) => {
    const { harness, minute } = await unknown('linkedin');
    stop(harness);
    expect(check(harness, minute + 600)).toBeNull();
  });

  it('проверка VPN у hh.ru: исход остаётся неясным, hh.ru стоит до шага кандидата', async () => {
    const { harness, item, minute } = await unknown('hh');
    const { checkId } = check(harness, minute + 6)!;
    harness.service.settleCheck('alice', item.id, { checkId, seen: 'unclear', failureCode: 'hh_vpn_check' }, at(minute + 7));
    expect(receipt(harness, item.id)?.status).toBe('attempted');
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'hh_vpn_check', itemId: null });
    queue(harness, 'hh', '202', minute);
    expect(await claimNext(harness, minute + 8)).toBeNull();
    expect(check(harness, minute + 900)).toBeNull();
  });

  it('без согласия и на остановленной площадке не проверяем', async () => {
    let mandate = true;
    const { harness, item, minute } = await unknown('hh', '101', setup(ALL, { hasMandate: () => mandate }));
    mandate = false;
    expect(check(harness, minute + 6)).toBeNull();
    mandate = true;
    const { checkId } = check(harness, minute + 6)!;
    harness.service.settleCheck('alice', item.id, { checkId, seen: 'unclear', failureCode: 'captcha' }, at(minute + 7));
    expect(platformStopOf(harness.actions, 'alice', 'hh')).toEqual({ code: 'captcha', itemId: null });
    expect(check(harness, minute + 900)).toBeNull();
  });
});

describe('B922: неясный исход одной вакансии не держит остальные', () => {
  it.each(ALL)('%s: следующий отклик той же площадки уходит', async (platform) => {
    const { harness, minute } = await unknown(platform);
    expect(platformStopOf(harness.actions, 'alice', platform)).toBeNull();
    const next = queue(harness, platform, '202', minute);
    const claimed = await claimNext(harness, minute + 1);
    expect(claimed?.task.taskId).toBe(next.id);
  });

  it.each([
    ['hh', 'captcha'],
    ['hh', 'hh_vpn_check'],
    ['hh', 'not_signed_in'],
    ['linkedin', 'captcha'],
  ] as const)('%s, %s: площадка стоит до шага кандидата', async (platform, failureCode) => {
    const harness = setup(ALL);
    const item = queue(harness, platform, '101');
    const { minute } = (await claimNext(harness, 0))!;
    harness.settle(item.id, { outcome: 'failed', failureCode }, minute + 1);
    expect(platformStopOf(harness.actions, 'alice', platform)?.code).toBe(failureCode);
    queue(harness, platform, '202', minute);
    expect(await claimNext(harness, minute + 1)).toBeNull();
  });
});
