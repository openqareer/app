import { describe, expect, it } from 'vitest';
import type { AutoApplyPlatform } from '../../shared/autoApply';
import { at, queue, setup, type Harness } from '../testHelpers/autoApplyHarness';
import type { AutoApplyCard } from './autoApplyDevice';
import { resumePlatform } from './autoApplyStops';
import type { CandidateAutomationQueuePayload } from './sqliteCandidateAutomationRepository';

const ALL: readonly AutoApplyPlatform[] = ['hh', 'linkedin', 'site'];
/** Пауза «одна компания — один отклик за 14 дней» кончилась: держать должна запись об отклике. */
const MONTH = 30 * 24 * 60;
const UNKNOWN = { outcome: 'failed', failureCode: 'no_confirmation' } as const;

/** Отклик, который стоит в очереди под своей карточкой. */
function add(
  harness: Harness,
  id: string,
  payload: Partial<CandidateAutomationQueuePayload>,
  minute = 0,
) {
  const now = at(minute).toISOString();
  const item = harness.repository.addQueueItem(
    'alice',
    {
      clusterId: id,
      applicationId: `card-${id}`,
      platform: 'linkedin',
      title: `CTO ${id}`,
      role: 'CTO',
      company: `Компания ${id}`,
      targetUrl: `https://www.linkedin.com/jobs/view/${id}`,
      requirements: { matched: 4, total: 5 },
      letterText: 'Письмо',
      materials: [],
      ...payload,
    },
    'today',
    false,
    now,
  );
  return harness.repository.transitionQueueItem('alice', item.id, 'approve', now)!;
}

/** Приложение спрашивает больше часа: `null` — отклик не выдан ни разу. */
async function claimAt(harness: Harness, minute: number) {
  for (let step = 0; step <= 8; step += 1) {
    const { task } = await harness.claim(minute + step * 10, ALL);
    if (task) return task;
  }
  return null;
}

type Posting = Partial<CandidateAutomationQueuePayload>;
const SAME: readonly (readonly [string, Posting, Posting])[] = [
  [
    'LinkedIn: тот же номер вакансии по другому адресу',
    { targetUrl: 'https://www.linkedin.com/jobs/view/777' },
    { targetUrl: 'https://de.linkedin.com/jobs/view/cto-at-acme-777/?trk=search' },
  ],
  [
    'сайт работодателя: та же форма с меткой в адресе',
    { platform: 'site', targetUrl: 'https://jobs.lever.co/acme/777' },
    { platform: 'site', targetUrl: 'https://jobs.lever.co/acme/777/?utm_source=x' },
  ],
  [
    'Greenhouse: та же вакансия на старом и новом адресе доски',
    { platform: 'site', targetUrl: 'https://boards.greenhouse.io/acme/jobs/777' },
    { platform: 'site', targetUrl: 'https://job-boards.greenhouse.io/acme/jobs/777?gh_jid=777' },
  ],
  [
    'hh.ru: та же вакансия на другом поддомене',
    { platform: 'hh', targetUrl: 'https://hh.ru/vacancy/777' },
    { platform: 'hh', targetUrl: 'https://spb.hh.ru/vacancy/777?from=share' },
  ],
  [
    'hh.ru и LinkedIn: одна компания и одно название',
    { platform: 'hh', targetUrl: 'https://hh.ru/vacancy/777', company: 'Acme', title: 'CTO' },
    {
      platform: 'linkedin',
      targetUrl: 'https://www.linkedin.com/jobs/view/888',
      company: ' ACME ',
      title: 'cto',
    },
  ],
  [
    'LinkedIn и сайт работодателя: одна компания и одно название',
    { targetUrl: 'https://www.linkedin.com/jobs/view/777', company: 'Acme', title: 'CTO' },
    {
      platform: 'site',
      targetUrl: 'https://jobs.lever.co/acme/888',
      company: 'Acme',
      title: 'CTO',
    },
  ],
];

describe('B922: одна вакансия под разными карточками второй раз не уходит', () => {
  it.each(SAME)(
    '%s: исход первого неизвестен, «Продолжить» нажато',
    async (_name, first, second) => {
      const harness = setup(ALL);
      const sent = add(harness, '1', first);
      expect((await claimAt(harness, 0))?.taskId).toBe(sent.id);
      harness.settle(sent.id, UNKNOWN, 11);
      for (const platform of ALL) resumePlatform(harness.actions, 'alice', platform);

      const twin = add(harness, '2', second, MONTH);
      expect(await claimAt(harness, MONTH)).toBeNull();
      expect(harness.repository.getQueueItem('alice', twin.id)?.status).toBe('removed');
    },
  );

  it.each(SAME)('%s: первый отправлен', async (_name, first, second) => {
    const harness = setup(ALL);
    const sent = add(harness, '1', first);
    await claimAt(harness, 0);
    harness.settle(sent.id, { outcome: 'sent' }, 11);
    add(harness, '2', second, MONTH);
    expect(await claimAt(harness, MONTH)).toBeNull();
  });

  it('другая вакансия той же компании уходит', async () => {
    const harness = setup(ALL);
    const sent = add(harness, '1', { company: 'Acme', title: 'CTO' });
    await claimAt(harness, 0);
    harness.settle(sent.id, { outcome: 'sent' }, 11);
    const other = add(harness, '2', { company: 'Acme', title: 'VP Engineering' }, MONTH);
    expect((await claimAt(harness, MONTH))?.taskId).toBe(other.id);
  });

  it('отклик, который точно не начинался, уходит позже сам', async () => {
    const harness = setup(ALL);
    const item = add(harness, '1', {});
    await claimAt(harness, 0);
    harness.settle(
      item.id,
      { outcome: 'failed', failureCode: 'not_started', submitted: false },
      11,
    );
    expect((await claimAt(harness, 200))?.taskId).toBe(item.id);
  });
});

describe('B922: запись сейчас не прочиталась', () => {
  it('отклик остаётся в очереди и уходит, когда она нашлась', async () => {
    let problem: string | null = 'wait';
    const harness = setup(ALL, { recordProblem: () => problem });
    const item = add(harness, '1', {});
    expect(await claimAt(harness, 0)).toBeNull();
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');
    problem = null;
    expect((await claimAt(harness, 100))?.taskId).toBe(item.id);
  });

  it('не нашлась за семь суток: отклик снят со своим кодом, а не ждёт вечно', async () => {
    const week = 7 * 24 * 60;
    const harness = setup(ALL, { recordProblem: () => 'wait' });
    const item = add(harness, '1', {});
    await claimAt(harness, week - 200);
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('approved');
    await claimAt(harness, week + 60);
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('removed');
    const [entry] = harness.repository.schedulerRepository.listJournal('alice', {
      result: 'removed',
      limit: 1,
      now: at(week + 61).toISOString(),
    });
    expect(entry?.failureCode).toBe('vacancy_not_found');
  });
});

describe('B922: одна карточка в двух городах', () => {
  const CARD = ['kazan', 'ekb'];
  const cardIds = () => CARD;
  const KAZAN = { targetUrl: 'https://www.linkedin.com/jobs/view/101' };
  const EKB = { targetUrl: 'https://www.linkedin.com/jobs/view/102' };

  it('в Казань уже ушёл — в Екатеринбург сам не уходит и через месяц', async () => {
    const harness = setup(ALL, { cardIds });
    const sent = add(harness, 'kazan', KAZAN);
    expect((await claimAt(harness, 0))?.taskId).toBe(sent.id);
    harness.settle(sent.id, { outcome: 'sent' }, 11);
    const second = add(harness, 'ekb', EKB, MONTH);
    expect(await claimAt(harness, MONTH)).toBeNull();
    expect(harness.repository.getQueueItem('alice', second.id)?.status).toBe('removed');
  });

  it('кандидат отправил в другой город, пока автоотклик ждал', async () => {
    const harness = setup(ALL, { cardIds });
    const waiting = add(harness, 'ekb', EKB);
    harness.service.takeByHand('alice', 'kazan', false, at(0), { platform: 'site' });
    expect(await claimAt(harness, 0)).toBeNull();
    expect(harness.repository.getQueueItem('alice', waiting.id)?.status).toBe('removed');
  });

  it('старый отклик кандидата на другую запись карточки тоже считается', async () => {
    const old: AutoApplyCard = { id: 'old', clusterId: 'cluster-kazan', stage: 'applied', appliedAt: at(-MONTH * 6).toISOString(), vacancy: null } as never;
    const harness = setup(ALL, { cardIds, applications: () => [old] });
    const waiting = add(harness, 'ekb', EKB);
    expect(await claimAt(harness, 0)).toBeNull();
    expect(harness.repository.getQueueItem('alice', waiting.id)?.status).toBe('removed');
  });
});

describe('B922: отклик рукой и сам', () => {
  it('кандидат отправил под другой карточкой: сам не уходит', async () => {
    const harness = setup(ALL);
    const twin = add(harness, '2', { targetUrl: 'https://www.linkedin.com/jobs/view/777' });
    harness.service.takeByHand('alice', '1', false, at(0), {
      platform: 'linkedin',
      urls: ['https://www.linkedin.com/jobs/view/777/'],
    });
    expect(await claimAt(harness, 0)).toBeNull();
    expect(harness.repository.getQueueItem('alice', twin.id)?.status).toBe('removed');
  });

  it('неясный автоотклик под другой карточкой: рукой — только по слову кандидата', async () => {
    const harness = setup(ALL);
    const item = add(harness, '1', { targetUrl: 'https://www.linkedin.com/jobs/view/777' });
    await claimAt(harness, 0);
    harness.settle(item.id, { outcome: 'failed', failureCode: 'no_confirmation' }, 11);
    const take = (isRepeat: boolean) =>
      harness.service.takeByHand('alice', '2', isRepeat, at(20), {
        platform: 'linkedin',
        urls: ['https://www.linkedin.com/jobs/view/777'],
      });
    expect(take(false)).toBe('unknown');
    expect(take(true)).toBe('taken');
  });

  it('LinkedIn рукой: заполнить форму и отправить её — одна отправка, вопроса нет', () => {
    const { service } = setup(ALL);
    const take = () => service.takeByHand('alice', '1', false, at(1), { platform: 'linkedin' });
    expect([take(), take()]).toEqual(['taken', 'taken']);
    // Форма работодателя после этого спросит: исход LinkedIn неизвестен.
    expect(service.takeByHand('alice', '1', false, at(2))).toBe('unknown');
  });

  it('приложение уже отправляет эту вакансию под другой карточкой: рукой начать нельзя', async () => {
    const harness = setup(ALL);
    const item = add(harness, '1', { targetUrl: 'https://www.linkedin.com/jobs/view/777' });
    await harness.claim(0, ALL);
    const { claimId } = await harness.claim(10, ALL);
    expect(await harness.service.maySend('alice', item.id, claimId!, at(11))).toBe(true);
    const posting = {
      platform: 'linkedin',
      urls: ['https://www.linkedin.com/jobs/view/777'],
    } as const;
    expect(harness.service.takeByHand('alice', '2', false, at(11), posting)).toBe('running');
    // Отклик hh.ru рукой с другого компьютера забирает вакансию: приложению отправлять уже нельзя.
    harness.actions.takeVacancyByHand('alice', ['linkedin:777'], at(11).toISOString());
    expect(await harness.service.maySend('alice', item.id, claimId!, at(12))).toBe(false);
  });

  it('карточка отправлена раньше по другому адресу: сам не уходит', async () => {
    const card = {
      id: 'old',
      clusterId: 'old',
      stage: 'applied',
      appliedAt: at(-MONTH).toISOString(),
      vacancy: {
        company: 'Старая',
        title: 'CTO',
        url: 'https://de.linkedin.com/jobs/view/cto-777?trk=x',
      },
    } as AutoApplyCard;
    const harness = setup(ALL, { applications: () => [card] });
    add(harness, '1', { targetUrl: 'https://www.linkedin.com/jobs/view/777' });
    expect(await claimAt(harness, 0)).toBeNull();
  });
});

describe('B922: обрыв, перезапуск и второе устройство', () => {
  it('приложение закрыли после нажатия: исход неизвестен, повтора нет и после «Продолжить»', async () => {
    const harness = setup(ALL);
    const item = queue(harness, 'linkedin', '1');
    expect((await claimAt(harness, 0))?.taskId).toBe(item.id);
    harness.service.closeAbandoned('alice', at(40));
    resumePlatform(harness.actions, 'alice', 'linkedin');
    expect(harness.repository.getQueueItem('alice', item.id)?.status).toBe('attempted');
    expect(await claimAt(harness, MONTH)).toBeNull();
  });

  it('две выдачи сразу: задание получает одно устройство', async () => {
    const harness = setup(ALL);
    queue(harness, 'linkedin', '1');
    await harness.claim(0, ALL);
    const both = await Promise.all([harness.claim(10, ALL), harness.claim(10, ALL)]);
    expect(both.filter(({ task }) => task !== null)).toHaveLength(1);
  });

  it('запись одна на кандидата и вакансию: вторую не пускает сама база', () => {
    const { actions } = setup(ALL);
    const now = at(0).toISOString();
    expect(actions.reserveVacancy('alice', 'item-1', ['a', 'b'], now)).toBe(true);
    expect(actions.reserveVacancy('alice', 'item-2', ['b', 'c'], now)).toBe(false);
    expect(actions.isVacancyTaken('alice', 'item-3', ['c'])).toBe(false);
    expect(actions.reserveVacancy('alice', 'item-1', ['a', 'b'], now)).toBe(true);
    expect(actions.reserveVacancy('bob', 'item-4', ['a'], now)).toBe(true);
    expect(() =>
      actions
        .getDatabase()
        .exec(
          "INSERT INTO candidate_vacancy_sends SELECT candidate_id, vacancy_key, 'item-9', created_at FROM candidate_vacancy_sends",
        ),
    ).toThrow(/UNIQUE/u);
  });
});
