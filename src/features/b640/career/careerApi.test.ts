import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  getRoleHypotheses: vi.fn(),
  getCandidateCampaign: vi.fn(),
  pickCampaignRoles: vi.fn(),
  getCheckedRoles: vi.fn(),
  getRoleSkillDemand: vi.fn(),
  getCurrentRoleSkillAssessment: vi.fn(),
  changeCareerRole: vi.fn(),
  readSelectionTotal: vi.fn(),
  getResumeStudio: vi.fn(),
}));

vi.mock('../../coach/coachApi', () => ({ getRoleHypotheses: api.getRoleHypotheses }));
vi.mock('../../coach/matchedVacancyApi', () => ({
  getCandidateCampaign: api.getCandidateCampaign,
  pickCampaignRoles: api.pickCampaignRoles,
}));
vi.mock('../../skills/roleSkillAssessmentApi', () => ({
  getCheckedRoles: api.getCheckedRoles,
  getCurrentRoleSkillAssessment: api.getCurrentRoleSkillAssessment,
}));
vi.mock('../../skills/roleSkillDemandApi', () => ({ getRoleSkillDemand: api.getRoleSkillDemand }));
vi.mock('../../career-map/careerRoleApi', () => ({ changeCareerRole: api.changeCareerRole }));
vi.mock('../../resume/resumeApi', () => ({ getResumeStudio: api.getResumeStudio }));
vi.mock('../vacancies/list/selectionCount', () => ({ readSelectionTotal: api.readSelectionTotal }));

import { clearEarlyReads } from '../../shell/earlyRead';
import {
  bindSectionCacheOwner,
  clearSectionCache,
  readSectionCache,
  SECTION_CACHE_KEYS,
  writeSectionCache,
} from '../../shell/sectionCache';
import { CoachApiError } from '../../coach/apiClient';
import {
  addOwnRole,
  loadRoles,
  loadSkillRoles,
  loadSkillRolesOnDemand,
  loadSkillStrip,
  loadSkillStripFirst,
  readSkillGap,
  saveSearchRoles,
  type RolesData,
} from './careerApi';

const campaign = (roles: string[]) => ({
  roles: { value: roles, origin: 'explicit' },
  regions: { value: [], origin: 'default' },
});

beforeEach(() => {
  clearEarlyReads();
  vi.clearAllMocks();
  api.getRoleHypotheses.mockResolvedValue([]);
  api.getCheckedRoles.mockResolvedValue([]);
  api.getCandidateCampaign.mockResolvedValue(campaign(['Аналитик']));
  api.getCurrentRoleSkillAssessment.mockResolvedValue({
    state: 'ready',
    roleTitle: 'Аналитик',
    skills: [{ name: 'SQL' }, { name: 'BI' }, { name: 'Excel' }],
  });
});

describe('loadRoles', () => {
  it('B811: статусы проверок закрыты тарифом (402) — роли всё равно читаются', async () => {
    api.getCheckedRoles.mockRejectedValue(
      new CoachApiError('Доступно на Pro', 'feature_locked', false),
    );
    const data = await loadRoles(new AbortController().signal);
    expect(data.searchTitles).toEqual(['Аналитик']);
  });

  it('B801: подбор ещё считается — роли читаются снова без ошибки на экране', async () => {
    vi.useFakeTimers();
    try {
      api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] });
      api.getRoleHypotheses.mockRejectedValueOnce(
        new CoachApiError('Подбор считается.', 'vacancy_match_busy', true),
      );
      const read = loadRoles(new AbortController().signal);
      await vi.advanceTimersByTimeAsync(5_000);
      expect((await read).searchTitles).toEqual(['Аналитик']);
      expect(api.getRoleHypotheses).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  // Прод 25.12: набор ролей сменился, подборка собиралась около минуты — трёх попыток мало.
  it('B940: подбор считается дольше минуты — роли всё равно дожидаются', async () => {
    vi.useFakeTimers();
    try {
      api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] });
      const readyAt = Date.now() + 70_000;
      api.getRoleHypotheses.mockImplementation(async () => {
        await new Promise((resolve) => setTimeout(resolve, 12_000));
        if (Date.now() >= readyAt) return [];
        throw new CoachApiError('Подбор считается.', 'vacancy_match_busy', true);
      });
      const read = loadRoles(new AbortController().signal);
      read.catch(() => undefined);
      await vi.advanceTimersByTimeAsync(100_000);
      expect((await read).searchTitles).toEqual(['Аналитик']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('B940: подбор не собрался за две минуты — ошибка, а не вечное ожидание', async () => {
    vi.useFakeTimers();
    try {
      api.getRoleHypotheses.mockRejectedValue(
        new CoachApiError('Подбор считается.', 'vacancy_match_busy', true),
      );
      const read = expect(loadRoles(new AbortController().signal)).rejects.toThrow('считается');
      await vi.advanceTimersByTimeAsync(130_000);
      await read;
    } finally {
      vi.useRealTimers();
    }
  });

  it('B801: другой сбой не повторяется', async () => {
    api.getRoleHypotheses.mockRejectedValue(new CoachApiError('Сбой', 'internal_error', true));
    await expect(loadRoles(new AbortController().signal)).rejects.toThrow('Сбой');
    expect(api.getRoleHypotheses).toHaveBeenCalledTimes(1);
  });

  it('B768: таблица ролей не ждёт числа вакансий выбора (на проде 3,6 с)', async () => {
    api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] });
    api.readSelectionTotal.mockReturnValue(new Promise(() => {}));
    const data = await loadRoles(new AbortController().signal);
    expect(data.searchTitles).toEqual(['Аналитик']);
    expect(api.readSelectionTotal).not.toHaveBeenCalled();
  });

  it('пробелы считает по роли поиска', async () => {
    api.getRoleSkillDemand.mockResolvedValue({
      state: 'ready',
      roles: [
        { roleTitle: 'Другая', skills: [{ name: 'A', inProfile: false }] },
        {
          roleTitle: 'аналитик',
          skills: [
            { name: 'SQL', inProfile: false },
            { name: 'Excel', inProfile: true },
            { name: 'BI', inProfile: false },
          ],
        },
      ],
    });
    const data = await loadRoles(new AbortController().signal);
    await expect(loadSkillStrip()).resolves.toEqual({
      questions: 6,
      role: 'Аналитик',
    });
    expect(data.searchTitles).toEqual(['Аналитик']);
    expect(data.rows.map((row) => row.title)).toEqual(['Аналитик']);
  });

  it('полоса берёт первую готовую роль в порядке поиска, роли спрашивает разом (B645 s09)', async () => {
    api.getCandidateCampaign.mockResolvedValue(campaign(['VP', 'COO', 'IT Director']));
    const pending: Array<() => void> = [];
    api.getCurrentRoleSkillAssessment.mockImplementation(
      (role: string) =>
        new Promise((resolve) => {
          const answer =
            role === 'VP'
              ? { state: 'insufficient_requirements', roleTitle: 'VP', collecting: false }
              : { state: 'ready', roleTitle: role, skills: [{ name: 'X' }, { name: 'Y' }] };
          pending.push(() => resolve(answer));
        }),
    );
    api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] });
    const strip = loadSkillStrip();
    await vi.waitFor(() => expect(api.getCurrentRoleSkillAssessment).toHaveBeenCalledTimes(3));
    // Все три запроса ушли до первого ответа; последний отвечает первым.
    [...pending].reverse().forEach((answer) => answer());
    await expect(strip).resolves.toEqual({ questions: 5, role: 'COO' });
  });

  it('таблица ролей не ждёт проверки навыков (B645 s09)', async () => {
    api.getCurrentRoleSkillAssessment.mockReturnValue(new Promise(() => undefined));
    api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] });
    const data = await loadRoles(new AbortController().signal);
    expect(data.rows.map((row) => row.title)).toEqual(['Аналитик']);
    expect(api.getCurrentRoleSkillAssessment).not.toHaveBeenCalled();
  });

  it('ни одна роль поиска не готова — полосы нет', async () => {
    api.getCurrentRoleSkillAssessment.mockResolvedValue({
      state: 'insufficient_requirements',
      roleTitle: 'Аналитик',
    });
    api.getRoleSkillDemand.mockResolvedValue({
      state: 'ready',
      roles: [{ roleTitle: 'Аналитик', skills: [{ name: 'SQL', inProfile: false }] }],
    });
    await expect(loadSkillStrip()).resolves.toBeNull();
  });

  it('«Чего не хватает» без данных роли — первый навык из вакансий, которого нет в профиле (B645 s10)', async () => {
    api.getRoleSkillDemand.mockResolvedValue({
      state: 'ready',
      roles: [
        {
          roleTitle: 'Аналитик',
          skills: [
            { name: 'Excel', inProfile: true },
            { name: 'Работа с ВЭД', inProfile: false },
          ],
        },
      ],
    });
    const data = await loadRoles(new AbortController().signal);
    expect(data.rows[0]!.lacks).toBe('Работа с ВЭД');
  });

  it('B747: «Чего не хватает» не берёт навык, который уже подтверждает опыт роли', async () => {
    api.getRoleHypotheses.mockResolvedValue([
      {
        id: 'r1',
        title: 'Аналитик',
        origin: 'model',
        reason: null,
        evidenceRefs: [],
        family: null,
        confirmation: {
          state: 'observed',
          sampleSize: 40,
          observedFrom: '2026-10-11',
          observedTo: '2026-11-10T09:00:00.000Z',
          sources: [{ source: 'hh', count: 40 }],
          repeatedRequirements: ['Excel', 'Операционная  эффективность'],
          matchedRequirementNames: ['Excel', 'Операционная  эффективность'],
        },
      },
    ]);
    api.getRoleSkillDemand.mockResolvedValue({
      state: 'ready',
      roles: [
        {
          roleTitle: 'Аналитик',
          skills: [
            { name: 'Операционная эффективность', inProfile: false },
            { name: 'BI', inProfile: false },
          ],
        },
      ],
    });
    const data = await loadRoles(new AbortController().signal);
    const row = data.rows.find((item) => item.title === 'Аналитик')!;
    expect(row.confirms).toContain('Excel');
    expect(row.lacks).toBe('BI');
  });

  it('требования не прочитались — полосы нет, экран читается', async () => {
    api.getRoleSkillDemand.mockRejectedValue(new Error('сбой'));
    const data = await loadRoles(new AbortController().signal);
    expect(data.rows).toHaveLength(1);
    await expect(loadSkillStrip()).resolves.toEqual({
      questions: 6,
      role: 'Аналитик',
    });
  });

  it('роли не прочитались — ошибка экрана', async () => {
    api.getRoleHypotheses.mockRejectedValue(new Error('сбой'));
    await expect(loadRoles(new AbortController().signal)).rejects.toThrow('сбой');
  });
});

describe('сохранение', () => {
  it('роли поиска уходят в кампанию целиком', async () => {
    api.pickCampaignRoles.mockResolvedValue(campaign(['A', 'B']));
    await expect(saveSearchRoles(['A', 'B'], ['Аналитик'])).resolves.toEqual(['A', 'B']);
    expect(api.pickCampaignRoles).toHaveBeenCalledWith(['A', 'B'], ['Аналитик']);
  });

  // Прод 30.12: после смены ролей список пропадал примерно на минуту.
  it('B940: после смены ролей прежний список остаётся, отметки поиска уже новые', async () => {
    bindSectionCacheOwner('candidate-1');
    const row = (title: string, origin: string) => ({ id: title, title, label: title, origin });
    const rows = [row('A', 'search'), row('B', 'experience')];
    writeSectionCache(SECTION_CACHE_KEYS.careerRoles, {
      data: { rows, searchTitles: ['A'], campaign: campaign(['A']) },
    });
    api.pickCampaignRoles.mockResolvedValue(campaign(['B']));
    await saveSearchRoles(['B'], ['A']);
    const kept = readSectionCache<{ data: RolesData }>(SECTION_CACHE_KEYS.careerRoles)?.data;
    clearSectionCache();
    expect(kept).toMatchObject({
      rows: [row('A', 'experience'), row('B', 'search')],
      searchTitles: ['B'],
      campaign: { roles: { value: ['B'] } },
      recounting: true,
    });
  });

  it('своя роль добавляется в роли поиска', async () => {
    api.changeCareerRole.mockResolvedValue(undefined);
    await addOwnRole('Архитектор');
    expect(api.changeCareerRole).toHaveBeenCalledWith('add', 'Архитектор');
  });
});

describe('readSkillGap (строка навыков в «Вакансиях», s07)', () => {
  it('считает и ведёт туда же, что полоса «Роли»: первая роль с готовой проверкой', async () => {
    api.getCurrentRoleSkillAssessment.mockImplementation(async (role: string) =>
      role === 'VP'
        ? { state: 'insufficient_requirements', roleTitle: 'VP', collecting: false }
        : {
            state: 'ready',
            roleTitle: role,
            skills: [{ name: 'X' }, { name: 'Y' }, { name: 'Z' }],
          },
    );
    api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] });
    expect(await readSkillGap(['VP', 'COO'])).toEqual({ gap: 3, role: 'COO' });
  });

  it('B645: проверка роли уже пройдена (result) — строка о пробелах из спроса и ссылка на эту роль', async () => {
    api.getCurrentRoleSkillAssessment.mockImplementation(async (role: string) =>
      role === 'COO'
        ? { state: 'result', run: { roleTitle: 'COO' } }
        : { state: role === 'VP' ? 'run' : 'insufficient_requirements', roleTitle: role },
    );
    api.getRoleSkillDemand.mockResolvedValue({
      state: 'ready',
      roles: [
        {
          roleTitle: 'COO',
          skills: [
            { name: 'P&L', inProfile: false },
            { name: 'Lean', inProfile: false },
            { name: 'ITIL', inProfile: true },
          ],
        },
      ],
    });
    expect(await readSkillGap(['VP', 'CTO', 'COO'])).toEqual({ gap: 2, role: 'COO' });
  });

  it('готовая проверка важнее пройденной; у пройденной без данных спроса строки нет', async () => {
    api.getCurrentRoleSkillAssessment.mockImplementation(async (role: string) =>
      role === 'COO'
        ? { state: 'result', run: { roleTitle: 'COO' } }
        : { state: 'ready', roleTitle: role, skills: [{ name: 'X' }] },
    );
    api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] });
    expect(await readSkillGap(['COO', 'CTO'])).toEqual({ gap: 1, role: 'CTO' });
    expect(await readSkillGap(['COO'])).toEqual({ gap: 0, role: 'COO' });
  });

  it('ни одна роль не готова — строки нет', async () => {
    api.getCurrentRoleSkillAssessment.mockResolvedValue({
      state: 'insufficient_requirements',
      roleTitle: 'VP',
    });
    api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] });
    expect(await readSkillGap(['VP'])).toEqual({ gap: 0, role: null });
  });
});

describe('B702: полоса и строка навыков не спрашивают все роли поиска разом', () => {
  const roles = Array.from({ length: 14 }, (_, index) => `Роль ${index + 1}`);
  const answer = (role: string, state: string) => ({
    state,
    roleTitle: role,
    skills: [{ name: 'X' }],
  });

  beforeEach(() => api.getRoleSkillDemand.mockResolvedValue({ state: 'ready', roles: [] }));

  it('готовая роль среди первых трёх — остальные не спрашиваются', async () => {
    api.getCurrentRoleSkillAssessment.mockImplementation(async (role: string) =>
      answer(role, role === 'Роль 2' ? 'ready' : 'run'),
    );
    expect(await readSkillGap(roles)).toEqual({ gap: 1, role: 'Роль 2' });
    expect(api.getCurrentRoleSkillAssessment).toHaveBeenCalledTimes(3);
  });

  it('готовая дальше по списку — идём тройками до неё, не больше трёх сразу', async () => {
    let inFlight = 0;
    let peak = 0;
    api.getCurrentRoleSkillAssessment.mockImplementation(async (role: string) => {
      peak = Math.max(peak, (inFlight += 1));
      await Promise.resolve();
      inFlight -= 1;
      return answer(role, role === 'Роль 8' ? 'ready' : role === 'Роль 1' ? 'result' : 'run');
    });
    expect(await readSkillGap(roles)).toEqual({ gap: 1, role: 'Роль 8' });
    expect(api.getCurrentRoleSkillAssessment).toHaveBeenCalledTimes(9);
    expect(peak).toBe(3);
  });
});

describe('loadSkillRoles (выбор роли на C04)', () => {
  it('B726: на выбор только роли, проверку которых можно открыть; непрочитанная роль остаётся', async () => {
    api.getCandidateCampaign.mockResolvedValue(
      campaign(['CTO', 'COO', 'Head of IT', 'CIO', 'VP', 'Lead']),
    );
    const answers: Record<string, unknown> = {
      CTO: { state: 'insufficient_requirements', roleTitle: 'CTO', collecting: false },
      COO: { state: 'result', run: {} },
      'Head of IT': { state: 'too_few_vacancies', roleTitle: 'Head of IT' },
      CIO: { state: 'ready', roleTitle: 'CIO', skills: [] },
      VP: { state: 'insufficient_requirements', roleTitle: 'VP', collecting: true },
    };
    api.getCurrentRoleSkillAssessment.mockImplementation((title: string) =>
      title in answers ? Promise.resolve(answers[title]) : Promise.reject(new Error('net')),
    );
    const roles = await loadSkillRoles(new AbortController().signal);
    expect(roles.checkable).toEqual(['COO', 'CIO', 'Lead']);
    expect(roles.ready).toBe('CIO');
    expect(api.getCurrentRoleSkillAssessment).toHaveBeenCalledTimes(6);
  });

  it('B767: два варианта одной роли с одним русским названием — на выбор одна роль, пройденная проверка первой', async () => {
    api.getCandidateCampaign.mockResolvedValue({
      ...campaign(['Head of Technical Support', 'CTO', 'Customer Support Director']),
      titlesRu: {
        'Head of Technical Support': 'Руководитель службы поддержки',
        'Customer Support Director': 'Руководитель службы поддержки',
        CTO: 'Технический директор (CTO)',
      },
    });
    const answers: Record<string, unknown> = {
      'Head of Technical Support': {
        state: 'ready',
        roleTitle: 'Head of Technical Support',
        skills: [],
      },
      CTO: { state: 'ready', roleTitle: 'CTO', skills: [] },
      'Customer Support Director': { state: 'result', run: {} },
    };
    api.getCurrentRoleSkillAssessment.mockImplementation((title: string) =>
      Promise.resolve(answers[title]),
    );
    const roles = await loadSkillRoles(new AbortController().signal);
    expect(roles.searchTitles).toEqual(['Customer Support Director', 'CTO']);
    expect(roles.checkable).toEqual(['Customer Support Director', 'CTO']);
    expect(roles.ready).toBe('CTO');
  });
});

describe('B839: на 390 проверка навыков не спрашивает все роли поиска', () => {
  const roles = Array.from({ length: 15 }, (_, index) => `Роль ${index + 1}`);

  beforeEach(() => api.getCandidateCampaign.mockResolvedValue(campaign(roles)));

  it('главная: один запрос — по первой роли поиска', async () => {
    await expect(loadSkillStripFirst()).resolves.toEqual({ questions: 6, role: 'Роль 1' });
    expect(api.getCurrentRoleSkillAssessment).toHaveBeenCalledTimes(1);
    expect(api.getCurrentRoleSkillAssessment).toHaveBeenCalledWith('Роль 1');
  });

  it('главная: первая роль не готова — числа вопросов нет, другие не спрашиваются', async () => {
    api.getCurrentRoleSkillAssessment.mockResolvedValue({ state: 'insufficient_requirements' });
    await expect(loadSkillStripFirst()).resolves.toBeNull();
    expect(api.getCurrentRoleSkillAssessment).toHaveBeenCalledTimes(1);
  });

  it('экран проверки: роли без статусов, запрос уйдёт только по открытой роли', async () => {
    const data = await loadSkillRolesOnDemand(new AbortController().signal);
    expect(data.checkable).toEqual(roles);
    expect(data.ready).toBeNull();
    expect(api.getCurrentRoleSkillAssessment).not.toHaveBeenCalled();
  });

  it('B767: из двух вариантов одной роли остаётся тот, чья проверка пройдена', async () => {
    api.getCandidateCampaign.mockResolvedValue({
      ...campaign(['Head of Support', 'Support Director']),
      titlesRu: { 'Head of Support': 'Поддержка', 'Support Director': 'Поддержка' },
    });
    api.getCheckedRoles.mockResolvedValue([{ roleTitle: 'Support Director' }]);
    const data = await loadSkillRolesOnDemand(new AbortController().signal);
    expect(data.checkable).toEqual(['Support Director']);
  });
});

describe('B811: почему список ролей пуст', () => {
  const hypotheses = (reason?: string) =>
    api.getRoleHypotheses.mockImplementation(
      async (_signal: unknown, _zone: unknown, onReason?: (value: string) => void) => {
        if (reason) onReason?.(reason);
        return [];
      },
    );
  const causeOf = async (reason: string | undefined, experience: readonly unknown[]) => {
    hypotheses(reason);
    api.getCandidateCampaign.mockResolvedValue(campaign([]));
    api.getCheckedRoles.mockResolvedValue([]);
    api.getResumeStudio.mockResolvedValue({ draft: { experience } });
    return (await loadRoles(new AbortController().signal)).emptyCause;
  };

  it('есть места, но не подтверждены', async () => {
    expect(await causeOf('candidate_profile_unconfirmed', [{}])).toBe('unconfirmed');
  });
  it('есть места, рынок ничего не назвал', async () => {
    expect(await causeOf(undefined, [{}])).toBe('no_match');
  });
  it('опыта нет — прежнее пустое состояние', async () => {
    expect(await causeOf('candidate_profile_unconfirmed', [])).toBeUndefined();
  });
});
