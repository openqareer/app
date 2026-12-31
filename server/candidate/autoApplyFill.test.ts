import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { autoApplyRuleKey } from '../domain/autoApply';
import { letterTextHash } from '../domain/letterFactCheck';
import {
  AUTO_APPLY_FORMS_PER_PASS,
  AUTO_APPLY_LETTERS_PER_PASS,
  fillAutoApplyQueue,
  type AutoApplyFillPorts,
  type AutoApplyVacancy,
} from './autoApplyFill';
import {
  SqliteCandidateAutomationRepository,
  type CandidateAutomationMode,
} from './sqliteCandidateAutomationRepository';

const NOW = new Date('2026-10-12T07:00:00.000Z');
const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);
const ROLES = ['CTO'];

const vacancy = (id: string, extra: Partial<AutoApplyVacancy> = {}): AutoApplyVacancy => ({
  platform: 'hh',
  clusterId: id,
  title: 'CTO',
  company: `Компания ${id}`,
  targetUrl: `https://hh.ru/vacancy/${id}`,
  fit: 75,
  requirements: { matched: 3, total: 4 },
  ...extra,
});

function setup(
  vacancies: readonly AutoApplyVacancy[],
  mode: CandidateAutomationMode = 'automatic',
  overrides: Partial<AutoApplyFillPorts> = {},
) {
  const database = new DatabaseSync(':memory:');
  database.exec("CREATE TABLE candidates (id TEXT PRIMARY KEY) STRICT; INSERT INTO candidates VALUES ('alice');");
  const repository = new SqliteCandidateAutomationRepository(database, Buffer.alloc(32, 29));
  repository.acceptConsent('alice', 'drafts', 'B452-1', 'drafts');
  repository.acceptConsent('alice', 'send_after_approval', 'B452-1', 'send');
  if (mode === 'automatic') repository.acceptConsent('alice', 'automatic_submission', 'B452-1', 'auto');
  const settings = {
    enabled: true,
    mode,
    rules: { roles: ROLES, minimumMatchPercent: 80, platforms: ['hh' as const], excludeStopCompanies: true },
  };
  repository.saveSettings('alice', settings, NOW.toISOString());
  const written: string[] = [];
  const ports: AutoApplyFillPorts = {
    repository,
    isAllowed: async () => true,
    isReady: () => true,
    vacancies: async () => vacancies,
    fitsRoles: () => true,
    applications: () => [],
    isTaken: () => false,
    saveCard: (_candidateId, { clusterId }) => `card-${clusterId}`,
    writeLetter: async (_candidateId, clusterId) => {
      written.push(clusterId);
      return `Письмо ${clusterId}`;
    },
    checkLetter: async (_candidateId, _clusterId, letter) => ({ letter, mark: { text: letterTextHash(letter), missing: [] } }),
    ...overrides,
  };
  const fill = (minutes = 0) => fillAutoApplyQueue(ports, 'alice', later(minutes));
  const queued = () => repository.listQueue('alice', { limit: 100 });
  const statuses = () => queued().map(({ payload, status }) => `${payload.clusterId}:${status}`).sort();
  return { repository, settings, fill, queued, statuses, written, ports };
}

describe('наполнение очереди автооткликов', () => {
  it('до первого одобрения готовит одно письмо и ждёт кандидата', async () => {
    const harness = setup([vacancy('1'), vacancy('2'), vacancy('3')]);

    await harness.fill();
    await harness.fill(10);

    expect(harness.statuses()).toEqual(['1:pending_approval']);
    expect(harness.queued()[0]?.payload).toMatchObject({
      applicationId: 'card-1', letterText: 'Письмо 1', ruleKey: autoApplyRuleKey(ROLES), targetUrl: 'https://hh.ru/vacancy/1',
    });
  });

  it('после одобрения первого письма следующие встают одобренными правилом', async () => {
    const harness = setup([vacancy('1'), vacancy('2'), vacancy('3')]);
    await harness.fill();
    harness.repository.approveLetter('alice', '1', 'Моё письмо', later(5).toISOString());

    await harness.fill(10);

    expect(harness.statuses()).toEqual(['1:approved', '2:approved', '3:approved']);
    expect(harness.repository.getQueueItemByCluster('alice', '1')?.payload).toMatchObject({ letterText: 'Моё письмо', approvalType: 'candidate' });
    expect(harness.repository.getQueueItemByCluster('alice', '2')?.payload.approvalType).toBe('automatic_consent');
  });

  it.each([
    ['фразы нет в профиле', ['директор завода']],
    ['сверить не получилось', null],
  ])('B1012: %s — правило письмо не одобряет, итог сверки в очереди', async (_name, missing) => {
    const text = 'Письмо переписано';
    const harness = setup([vacancy('1'), vacancy('2')], 'automatic', {
      checkLetter: async (_candidateId, clusterId, letter) =>
        clusterId === '1' ? { letter, mark: { text: letterTextHash(letter), missing: [] } } : { letter: text, mark: { text: letterTextHash(text), missing } },
    });
    await harness.fill();
    harness.repository.approveLetter('alice', '1', 'Моё письмо', later(5).toISOString());
    await harness.fill(10);
    expect(harness.repository.getQueueItemByCluster('alice', '2')).toMatchObject({
      status: 'pending_approval', payload: { letterText: text, letterFacts: { missing } },
    });
  });

  it('B1012: модели не отвечают — отклик не готовится до следующего прохода', async () => {
    const harness = setup([vacancy('1')], 'automatic', { checkLetter: async () => null });
    await harness.fill();
    expect(harness.statuses()).toEqual([]);
  });

  it('B1012: итог сверки записывается только к тому же тексту', async () => {
    const harness = setup([vacancy('1')]);
    await harness.fill();
    const facts = () => harness.repository.getQueueItemByCluster('alice', '1')?.payload.letterFacts;
    harness.repository.markLetter('alice', '1', { text: letterTextHash('Другое письмо'), missing: ['нет'] });
    expect(facts()?.missing).toEqual([]);
    harness.repository.markLetter('alice', '1', { text: letterTextHash('Письмо 1'), missing: ['нет'] });
    expect(facts()?.missing).toEqual(['нет']);
  });

  it('B952: письмо собрали заново — в очереди новый текст и прежний статус; одобренное кандидатом не меняется', async () => {
    const harness = setup([vacancy('1'), vacancy('2')]);
    await harness.fill();
    harness.repository.approveLetter('alice', '1', 'Моё письмо', later(5).toISOString());
    await harness.fill(10);

    expect(harness.repository.replaceLetter('alice', '1', 'Новое письмо', true)).toBe(false);
    expect(harness.repository.replaceLetter('alice', '2', 'Новое письмо', true)).toBe(true);

    const [first, second] = ['1', '2'].map((id) => harness.repository.getQueueItemByCluster('alice', id));
    expect(first?.payload.letterText).toBe('Моё письмо');
    expect(second).toMatchObject({ status: 'approved', payload: { letterText: 'Новое письмо', approvalType: 'automatic_consent' } });

    // С чужим контактом письмо само не уходит: правило его не одобряет, только кандидат.
    harness.repository.replaceLetter('alice', '2', 'Пишите @recruiter', false);
    await harness.fill(20);
    expect(harness.statuses()).toEqual(['1:approved', '2:pending_approval']);
    expect(harness.repository.getQueueItemByCluster('alice', '2')?.payload.letterText).toBe('Пишите @recruiter');
  });

  it('B981: письмо с ошибкой русского само не уходит и правило его не одобряет', async () => {
    const harness = setup([vacancy('1'), vacancy('2'), vacancy('3')], 'automatic', {
      letterWaits: (_candidateId, { clusterId }) => clusterId === '2',
    });
    await harness.fill();
    harness.repository.approveLetter('alice', '1', 'Моё письмо', later(5).toISOString());
    await harness.fill(10);
    await harness.fill(20);

    expect(harness.statuses()).toEqual(['1:approved', '2:pending_approval', '3:approved']);
    expect(harness.repository.getQueueItemByCluster('alice', '2')?.payload.letterText).toBe('Письмо 2');
  });

  it('B952: свой текст кандидата собранное заново письмо не заменяет и после срока одобрения', async () => {
    const harness = setup([vacancy('1'), vacancy('2')]);
    await harness.fill();
    harness.repository.approveLetter('alice', '1', 'Моё письмо', later(5).toISOString());
    await harness.fill(10);
    harness.repository.returnExpiredApprovals('alice', later(30).toISOString(), () => false, later(61).toISOString());
    const second = harness.repository.getQueueItemByCluster('alice', '2')!;
    harness.repository.updateQueueLetter('alice', second.id, 'Моя правка');

    expect(harness.repository.replaceLetter('alice', '1', 'Новое письмо', true)).toBe(false);
    expect(harness.repository.replaceLetter('alice', '2', 'Новое письмо', true)).toBe(false);
    expect(harness.repository.getQueueItemByCluster('alice', '2')?.payload.letterText).toBe('Моя правка');
  });

  it('срок одобрения вышел: правило за кандидата не одобряет, только он сам', async () => {
    const harness = setup([vacancy('1'), vacancy('2')]);
    await harness.fill();
    harness.repository.approveLetter('alice', '1', 'Моё письмо', later(5).toISOString());
    await harness.fill(10);
    const second = harness.repository.getQueueItemByCluster('alice', '2')!;
    harness.repository.approveLetter('alice', '1', 'Моё письмо', later(60).toISOString());

    harness.repository.returnExpiredApprovals('alice', later(30).toISOString(), () => false, later(61).toISOString());
    await harness.fill(62);
    expect(harness.statuses()).toEqual(['1:approved', '2:pending_approval']);

    harness.repository.transitionQueueItem('alice', second.id, 'approve', later(63).toISOString());
    expect(harness.repository.getQueueItem('alice', second.id)?.payload.approvalExpired).toBeUndefined();
  });

  it('первое письмо отправлено — одобрение правила помнится', async () => {
    const harness = setup([vacancy('1'), vacancy('2')]);
    await harness.fill();
    const first = harness.repository.approveLetter('alice', '1', 'Моё письмо', later(5).toISOString())!;
    harness.repository.transitionQueueItem('alice', first.id, 'sent', later(7).toISOString());

    await harness.fill(10);

    expect(harness.statuses()).toEqual(['1:sent', '2:approved']);
  });

  it('новые роли — новое правило: одобренное прежним ждёт кандидата, лишнее снимается', async () => {
    const harness = setup([vacancy('1'), vacancy('2'), vacancy('3')], 'automatic', {
      fitsRoles: ({ payload }) => payload.clusterId !== '3',
    });
    await harness.fill();
    harness.repository.approveLetter('alice', '1', 'Моё письмо', later(5).toISOString());
    await harness.fill(10);
    harness.repository.saveSettings('alice', { ...harness.settings, rules: { ...harness.settings.rules, roles: ['CPO'] } });

    await harness.fill(20);

    expect(harness.statuses()).toEqual(['1:approved', '2:pending_approval', '3:removed']);
  });

  it('порог подняли: неодобренное кандидатом с меньшим процентом снимается, место не занимает', async () => {
    const harness = setup([vacancy('1'), vacancy('2'), vacancy('3', { fit: 95 })]);
    await harness.fill();
    harness.repository.approveLetter('alice', '1', 'Письмо', later(5).toISOString());
    await harness.fill(10);
    harness.repository.saveSettings('alice', {
      ...harness.settings,
      rules: { ...harness.settings.rules, minimumMatchPercent: 90 },
    });

    await harness.fill(20);

    expect(harness.statuses()).toEqual(['1:approved', '2:removed', '3:approved']);
  });

  it('«Сначала мне на одобрение»: каждое письмо ждёт кандидата, не больше дневного лимита', async () => {
    const harness = setup(['1', '2', '3', '4', '5'].map((id) => vacancy(id)), 'approval_required');
    const { schedulerRepository } = harness.repository;
    schedulerRepository.saveSchedule('alice', { ...schedulerRepository.getSchedule('alice'), dailyLimits: { hh: 4, linkedin: 1, site: 10 } });

    await harness.fill();
    expect(harness.written).toHaveLength(AUTO_APPLY_LETTERS_PER_PASS);
    await harness.fill(10);
    await harness.fill(20);

    expect(harness.statuses()).toEqual(['1', '2', '3', '4'].map((id) => `${id}:pending_approval`));
  });

  it('берёт только подходящее: процент, стоп-компания, недавний отклик в компанию, уже занятая вакансия', async () => {
    const harness = setup(
      [
        vacancy('low', { fit: 59 }),
        vacancy('unknown', { fit: null }),
        vacancy('stop', { company: 'Стоп' }),
        vacancy('recent', { company: 'Ромашка' }),
        vacancy('taken'),
        vacancy('good', { company: 'Хорошая' }),
        vacancy('same-company', { company: 'хорошая ' }),
      ],
      'approval_required',
      {
        applications: () => [{ stage: 'applied', appliedAt: later(-60).toISOString(), vacancy: { company: 'Ромашка' } }],
        isTaken: (_candidateId, { clusterId }) => clusterId === 'taken',
      },
    );
    harness.repository.addStopCompany('alice', 'Стоп', 'manual');

    await harness.fill();

    expect(harness.statuses()).toEqual(['good:pending_approval']);
  });

  it('B922: одна карточка в двух городах — один автоотклик, и через месяц тоже', async () => {
    const cardIds = ['kazan', 'ekb'];
    let offered = vacancy('kazan', { cardIds });
    const harness = setup([], 'automatic', { vacancies: async () => [offered] });
    await harness.fill();
    harness.repository.transitionQueueItem('alice', harness.queued()[0]!.id, 'remove', later(1).toISOString());
    offered = vacancy('ekb', { cardIds, company: 'Другое имя' });

    await harness.fill(30 * 24 * 60);

    expect(harness.statuses()).toEqual(['kazan:removed']);
    expect(harness.written).toEqual(['kazan']);
  });

  it('снятую кандидатом вакансию второй раз не ставит', async () => {
    const harness = setup([vacancy('1')]);
    await harness.fill();
    harness.repository.transitionQueueItem('alice', harness.queued()[0]!.id, 'remove', later(1).toISOString());

    await harness.fill(10);

    expect(harness.statuses()).toEqual(['1:removed']);
  });

  it.each([
    ['выключено', (h: ReturnType<typeof setup>) => h.repository.saveSettings('alice', { ...h.settings, enabled: false })],
    ['на паузе', (h: ReturnType<typeof setup>) => h.repository.setPause('alice', later(600).toISOString())],
    ['остановлено', (h: ReturnType<typeof setup>) => h.repository.schedulerRepository.setEmergencyPause('alice', true)],
    ['стоит после ошибки', (h: ReturnType<typeof setup>) => h.repository.schedulerRepository.setRuntime('alice', { status: 'error', consecutiveErrors: 1 })],
    ['согласие отозвано', (h: ReturnType<typeof setup>) => h.repository.revokeConsent('alice', 'drafts')],
    ['отозвано согласие на отправку сразу', (h: ReturnType<typeof setup>) => h.repository.revokeConsent('alice', 'automatic_submission')],
  ])('ничего не готовит, когда %s', async (_name, change) => {
    const harness = setup([vacancy('1')]);
    change(harness);

    await harness.fill();

    expect(harness.written).toEqual([]);
    expect(harness.queued()).toEqual([]);
  });

  it('без Max и поручения письма не пишет', async () => {
    const harness = setup([vacancy('1')], 'automatic', { isAllowed: async () => false });
    await harness.fill();
    expect(harness.written).toEqual([]);
  });

  it('выключили, пока писалось письмо: отклик в очередь не встаёт', async () => {
    const harness = setup([vacancy('1')], 'automatic', {
      writeLetter: async () => {
        harness.repository.saveSettings('alice', { ...harness.settings, enabled: false });
        return 'Письмо';
      },
    });

    await harness.fill();

    expect(harness.queued()).toEqual([]);
  });

  it('письмо не написалось: вакансия пропускается без пустого отклика', async () => {
    const harness = setup([vacancy('1'), vacancy('2')], 'automatic', {
      writeLetter: async (_candidateId, clusterId) => (clusterId === '1' ? null : 'Письмо'),
    });

    await harness.fill();

    expect(harness.statuses()).toEqual(['2:pending_approval']);
  });
});

describe('B909: снятая вакансия', () => {
  it('письмо к ней не пишется, отклик готовится на следующую', async () => {
    const harness = setup([vacancy('1'), vacancy('2')], 'automatic', {
      isGone: async (clusterId) => clusterId === '1',
    });

    await harness.fill();

    expect(harness.written).toEqual(['2']);
    expect(harness.statuses()).toEqual(['2:pending_approval']);
  });
});

describe('две площадки в одной очереди', () => {
  const linkedin = (id: string) =>
    vacancy(id, { platform: 'linkedin', targetUrl: `https://www.linkedin.com/jobs/view/${id}` });
  const both = (harness: ReturnType<typeof setup>) =>
    harness.repository.saveSettings('alice', {
      ...harness.settings,
      rules: { ...harness.settings.rules, platforms: ['hh', 'linkedin'] },
    });

  it('у каждой площадки свой остаток дня: LinkedIn не занимает места hh.ru', async () => {
    const asked: string[][] = [];
    const list = [linkedin('501'), linkedin('502'), vacancy('1'), vacancy('2')];
    const harness = setup([], 'automatic', {
      vacancies: async (_candidateId, _rules, platforms) => {
        asked.push([...platforms]);
        return list;
      },
    });
    both(harness);
    const { schedulerRepository } = harness.repository;
    schedulerRepository.saveSchedule('alice', {
      ...schedulerRepository.getSchedule('alice'),
      dailyLimits: { hh: 10, linkedin: 1, site: 10 },
    });
    await harness.fill();
    harness.repository.approveLetter('alice', '501', 'Моё письмо', later(5).toISOString());

    await harness.fill(10);

    expect(harness.statuses()).toEqual(['1:approved', '2:approved', '501:approved']);
    expect(harness.repository.getQueueItemByCluster('alice', '501')?.payload).toMatchObject({
      platform: 'linkedin',
      targetUrl: 'https://www.linkedin.com/jobs/view/501',
    });
    expect(asked).toEqual([['hh', 'linkedin'], ['hh']]);
  });

  it('первое письмо одно на обе площадки', async () => {
    const harness = setup([linkedin('501'), vacancy('1')]);
    both(harness);
    await harness.fill();
    await harness.fill(10);
    expect(harness.statuses()).toEqual(['501:pending_approval']);
  });

  it('hh.ru не подключён — готовятся отклики LinkedIn, и наоборот', async () => {
    const harness = setup([vacancy('1'), linkedin('501')], 'automatic', {
      isReady: (_candidateId, platform) => platform === 'linkedin',
    });
    both(harness);
    await harness.fill();
    expect(harness.statuses()).toEqual(['501:pending_approval']);
  });

  it('ответы формы собираются до очереди, без письма — не собираются', async () => {
    const prepared: string[] = [];
    const harness = setup([linkedin('501'), linkedin('502')], 'approval_required', {
      prepareForm: async (_candidateId, { clusterId }) => void prepared.push(clusterId),
      writeLetter: async (_candidateId, clusterId) => (clusterId === '501' ? null : 'Письмо'),
    });
    both(harness);
    await harness.fill();
    expect(prepared).toEqual(['502']);
  });

  it('работодатель спрашивает кандидата: письмо не пишется, очередь берёт следующую', async () => {
    const harness = setup([vacancy('1'), vacancy('2')], 'approval_required', {
      asksCandidate: async (_candidateId, { clusterId }) => clusterId === '1',
    });
    await harness.fill();
    expect(harness.written).toEqual(['2']);
    expect(harness.statuses()).toEqual(['2:pending_approval']);
  });

  const site = (id: string, extra: Partial<AutoApplyVacancy> = {}) =>
    vacancy(id, { platform: 'site', targetUrl: `https://jobs.lever.co/acme/${id}`, ...extra });
  const withSites = (harness: ReturnType<typeof setup>) => {
    const { settings, repository } = harness;
    const rules = { ...settings.rules, platforms: ['hh' as const, 'site' as const] };
    repository.saveSettings('alice', { ...settings, rules }, NOW.toISOString());
    return harness;
  };

  it('формы с вопросами писем не тратят: очередь доходит до формы без вопросов', async () => {
    const rows = ['1', '2', '3', '4', '5'].map((id) => site(id));
    const harness = withSites(setup(rows, 'automatic', { asksCandidate: async (_id, { clusterId }) => clusterId !== '5' }));
    await harness.fill();
    expect(harness.statuses()).toEqual(['5:pending_approval']);
  });

  it('первой берётся прочитанная форма без вопросов, а не вакансия выше в списке', async () => {
    const harness = withSites(setup([vacancy('1'), site('2')], 'automatic', { asksCandidate: async () => false }));
    await harness.fill();
    expect(harness.written).toEqual(['2']);
  });

  it('за проход читается ограниченное число форм', async () => {
    const read: string[] = [];
    const rows = Array.from({ length: AUTO_APPLY_FORMS_PER_PASS + 5 }, (_, index) => site(String(index)));
    const asksCandidate = async (_id: string, { clusterId }: AutoApplyVacancy) => read.push(clusterId) > 0;
    await withSites(setup(rows, 'automatic', { asksCandidate })).fill();
    expect(read).toHaveLength(AUTO_APPLY_FORMS_PER_PASS);
  });

  it('площадка на паузе места в проходе не занимает', async () => {
    const rows = Array.from({ length: AUTO_APPLY_FORMS_PER_PASS + 5 }, (_, index) => site(String(index)));
    const isFormPaused = ({ clusterId }: AutoApplyVacancy) => clusterId !== String(AUTO_APPLY_FORMS_PER_PASS + 4);
    const harness = withSites(setup(rows, 'automatic', { isFormPaused }));
    await harness.fill();
    expect(harness.written).toEqual([String(AUTO_APPLY_FORMS_PER_PASS + 4)]);
  });

  it('порядок: сначала снята ли вакансия, потом вопросы формы, потом письмо', async () => {
    const steps: string[] = [];
    const harness = withSites(
      setup([site('1'), site('2')], 'automatic', {
        isGone: async (clusterId) => steps.push(`снята ${clusterId}`) > 0 && clusterId === '1',
        asksCandidate: async (_id, { clusterId }) => steps.push(`вопросы ${clusterId}`) < 0,
      }),
    );
    await harness.fill();
    expect(steps).toEqual(['снята 1', 'снята 2', 'вопросы 2']);
    expect(harness.written).toEqual(['2']);
  });
});

describe('площадки, где кнопку нажимает кандидат', () => {
  const byHand = (id: string, extra: Partial<AutoApplyVacancy> = {}) =>
    vacancy(id, { platform: 'site', targetUrl: `https://acme.bamboohr.com/careers/${id}`, ...extra });

  function setupByHand(
    vacancies: readonly AutoApplyVacancy[],
    mode: CandidateAutomationMode = 'approval_required',
    overrides: Partial<AutoApplyFillPorts> = {},
    free = 200,
  ) {
    const handed: { id: string; company: string }[] = [];
    const harness = setup(vacancies, mode, {
      byHand: {
        isFor: (_candidateId, { targetUrl }) => targetUrl.includes('.bamboohr.com'),
        waiting: () => ({ companies: handed.map(({ company }) => company), free: free - handed.length }),
        handOver: (_candidateId, { clusterId, company }) => handed.push({ id: clusterId, company }) > 0,
      },
      ...overrides,
    });
    harness.repository.saveSettings('alice', {
      ...harness.settings,
      rules: { ...harness.settings.rules, platforms: ['site'] },
    }, NOW.toISOString());
    const limit = (site: number) => {
      const { schedulerRepository } = harness.repository;
      const schedule = schedulerRepository.getSchedule('alice');
      schedulerRepository.saveSchedule('alice', { ...schedule, dailyLimits: { ...schedule.dailyLimits, site } });
    };
    return { ...harness, limit, handedIds: () => handed.map(({ id }) => id) };
  }

  it('отклик с письмом и анкетой идёт сразу кандидату, форма заранее не читается', async () => {
    const asksCandidate = vi.fn(async () => true);
    const prepareForm = vi.fn(async () => undefined);
    const harness = setupByHand([byHand('1'), byHand('2')], 'approval_required', { asksCandidate, prepareForm });
    await harness.fill();

    expect(harness.handedIds()).toEqual(['1', '2']);
    expect(harness.statuses()).toEqual([]);
    expect(asksCandidate).not.toHaveBeenCalled();
    expect(prepareForm).toHaveBeenCalledTimes(2);
  });

  it('в одну компанию второй отклик не готовится ни в этот проход, ни в следующий', async () => {
    const harness = setupByHand([byHand('1', { company: 'Ромашка' }), byHand('2', { company: 'Ромашка' })]);
    await harness.fill();
    await harness.fill(10);
    expect(harness.written).toEqual(['1']);
    expect(harness.handedIds()).toEqual(['1']);
  });

  it('ждёт не больше откликов, чем дневной предел сайтов; автоотклики от этого не убывают', async () => {
    const auto = vacancy('9', { platform: 'site', targetUrl: 'https://jobs.lever.co/acme/9' });
    const harness = setupByHand([byHand('1'), byHand('2'), byHand('3'), auto]);
    harness.limit(2);
    await harness.fill();
    await harness.fill(10);
    expect(harness.handedIds()).toEqual(['1', '2']);
    expect(harness.statuses()).toEqual(['9:pending_approval']);
  });

  it('в очереди кандидата осталось одно место: лишние письма не пишутся', async () => {
    const harness = setupByHand([byHand('1'), byHand('2')], 'approval_required', {}, 1);
    await harness.fill();
    await harness.fill(10);
    expect(harness.written).toEqual(['1']);
    expect(harness.handedIds()).toEqual(['1']);
  });

  it('автооткликам места на сегодня нет: отклики кандидату всё равно готовятся', async () => {
    const auto = (id: string) => vacancy(id, { platform: 'site', targetUrl: `https://jobs.lever.co/acme/${id}` });
    const harness = setupByHand([auto('8'), auto('9'), byHand('1')]);
    harness.limit(1);
    await harness.fill();
    expect(harness.statuses()).toEqual(['8:pending_approval']);
    expect(harness.handedIds()).toEqual(['1']);
  });

  it('до одобрения первого письма правила и без письма кандидату ничего не отдаётся', async () => {
    const first = setupByHand([byHand('1')], 'automatic');
    await first.fill();
    expect(first.written).toEqual([]);

    const empty = setupByHand([byHand('1')], 'approval_required', { writeLetter: async () => null });
    await empty.fill();
    expect(empty.handedIds()).toEqual([]);
  });

  it('правило выключили, пока писалось письмо: отклик не встаёт', async () => {
    const harness = setupByHand([byHand('1')], 'approval_required', {
      writeLetter: async () => {
        harness.repository.saveSettings('alice', { ...harness.settings, enabled: false }, later(1).toISOString());
        return 'Письмо';
      },
    });
    await harness.fill();
    expect(harness.handedIds()).toEqual([]);
  });
});
