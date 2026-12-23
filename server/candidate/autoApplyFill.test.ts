import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { autoApplyRuleKey } from '../domain/autoApply';
import {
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
    vacancies: async () => vacancies,
    fitsRoles: () => true,
    applications: () => [],
    isTaken: () => false,
    saveCard: (_candidateId, { clusterId }) => `card-${clusterId}`,
    writeLetter: async (_candidateId, clusterId) => {
      written.push(clusterId);
      return `Письмо ${clusterId}`;
    },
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
    schedulerRepository.saveSchedule('alice', { ...schedulerRepository.getSchedule('alice'), dailyLimits: { hh: 4, linkedin: 1 } });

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
