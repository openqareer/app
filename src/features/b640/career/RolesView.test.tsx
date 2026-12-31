// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CampaignMetaView } from '../../coach/matchedVacancyApi';
import {
  bindSectionCacheOwner,
  clearSectionCache,
  SECTION_CACHE_KEYS,
  writeSectionCache,
} from '../../shell/sectionCache';
import { mount, type Mounted } from '../kit/testDom';
import { nodeByCode } from '../routes';
import * as api from './careerApi';
import { RolesView } from './RolesScreen';

const shell = vi.hoisted(() => ({ search: '' }));
vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ search: shell.search, navigate: () => undefined }),
}));
vi.mock('./careerApi', () => ({
  loadCampaign: vi.fn(),
  loadFreshCampaign: vi.fn(),
  saveSearchRoles: vi.fn(),
  loadRoles: vi.fn(),
  loadSkillStrip: vi.fn().mockResolvedValue(null),
}));

const quotas = vi.hoisted(() => vi.fn());
vi.mock('../../tariffs/tariffQuotaApi', () => ({ fetchTariffQuotas: quotas }));
vi.mock('./conditionsApi', () => ({ loadConditions: vi.fn().mockRejectedValue(new Error('нет')) }));

const campaign = {
  roles: { value: ['Архитектор'], origin: 'user' },
} as unknown as CampaignMetaView;
let view: Mounted | null = null;
beforeEach(() => {
  vi.clearAllMocks();
  shell.search = '';
  quotas.mockResolvedValue({ ladder: null });
  vi.mocked(api.loadSkillStrip).mockResolvedValue(null);
});
afterEach(() => {
  view?.unmount();
  clearSectionCache();
});

const render = async () => {
  view = mount(<RolesView node={nodeByCode('s09')!} />);
  await act(async () => undefined);
  return view.container;
};

describe('B792: «Карьера» частями', () => {
  it('роль поиска видна, пока роли ещё считаются; навыки ждут таблицу', async () => {
    let done!: (data: api.RolesData) => void;
    vi.mocked(api.loadCampaign).mockResolvedValue(campaign);
    vi.mocked(api.loadRoles).mockReturnValue(new Promise((resolve) => (done = resolve)));
    const page = await render();
    expect(page.textContent).toContain('Архитектор');
    expect(page.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(api.loadSkillStrip).not.toHaveBeenCalled();
    await act(async () => done({ rows: [], searchTitles: ['Архитектор'], campaign }));
    expect(page.querySelector('[aria-busy="true"]')).toBeNull();
    expect(api.loadSkillStrip).toHaveBeenCalled();
    expect(page.textContent).not.toContain('по подборке');
  });

  it('ни опыта, ни роли поиска — только объяснение и открытые разделы (career#pusto)', async () => {
    const empty = { roles: { value: [], origin: 'default' } } as unknown as CampaignMetaView;
    vi.mocked(api.loadCampaign).mockResolvedValue(empty);
    vi.mocked(api.loadRoles).mockResolvedValue({ rows: [], searchTitles: [], campaign: empty });
    const page = await render();
    expect(page.textContent).toContain('Роли появятся после опыта');
    expect(page.textContent).toContain('Уже открыто');
    expect(page.textContent).not.toContain('Проверка навыков');
    expect(page.textContent).not.toContain('Ваши роли');
  });

  it('сбой ролей — ошибка на месте таблицы, роль поиска остаётся', async () => {
    vi.mocked(api.loadCampaign).mockResolvedValue(campaign);
    vi.mocked(api.loadRoles).mockRejectedValue(new Error('сбой'));
    const page = await render();
    expect(page.textContent).toContain('Архитектор');
    expect(page.textContent).toContain('Роли не загрузились.');
  });

  it('«Проверка навыков» видна с первого кадра, число вопросов дописывается после чтения', async () => {
    let done!: (value: { questions: number; role: string }) => void;
    vi.mocked(api.loadCampaign).mockResolvedValue(campaign);
    vi.mocked(api.loadRoles).mockResolvedValue({ rows: [], searchTitles: [], campaign });
    vi.mocked(api.loadSkillStrip).mockReturnValue(new Promise((resolve) => (done = resolve)));
    const page = await render();
    expect(page.textContent).toContain('Вопросы по роли.');
    expect(page.textContent).toContain('Проверить навыки');
    await act(async () => done({ questions: 6, role: 'Архитектор' }));
    expect(page.textContent).toContain('6 вопросов по роли.');
  });

  it('выбор ролей отмечает роли свежей кампании, а не показанной', async () => {
    shell.search = '?pick=1';
    const row = (title: string) =>
      ({ id: title, title, label: title, origin: 'search', wage: null, vacancies: 1 }) as never;
    const rows = [row('Архитектор'), row('CTO')];
    vi.mocked(api.loadCampaign).mockResolvedValue(campaign);
    vi.mocked(api.loadRoles).mockResolvedValue({ rows, searchTitles: ['Архитектор'], campaign });
    vi.mocked(api.loadFreshCampaign).mockResolvedValue({
      roles: { value: ['CTO'], origin: 'user' },
    } as unknown as CampaignMetaView);
    await render();
    const boxes = [...document.querySelectorAll<HTMLInputElement>('.rs-set input')];
    expect(boxes.map((box) => box.checked)).toEqual([false, true]);
  });

  // Прод 25.12: роли считались 71 с, и всё это время кнопка молчала.
  it('B940: «Сменить роли» открывает окно, пока роли считаются, и показывает их сразу', async () => {
    let done!: (data: api.RolesData) => void;
    vi.mocked(api.loadCampaign).mockResolvedValue(campaign);
    vi.mocked(api.loadFreshCampaign).mockResolvedValue(campaign);
    vi.mocked(api.loadRoles).mockReturnValue(new Promise((resolve) => (done = resolve)));
    const page = await render();
    const change = [...page.querySelectorAll('button')].find(
      (button) => button.textContent === 'Сменить роли',
    );
    await act(async () => change!.click());
    expect(document.querySelector('.rs-dlg [aria-busy="true"]')).not.toBeNull();
    // Подбор сам пишет роли в кампанию: до него она устарела.
    expect(api.loadFreshCampaign).not.toHaveBeenCalled();
    const row = { id: 'a', title: 'Архитектор', label: 'Архитектор', origin: 'search', wage: null };
    const rows = [{ ...row, vacancies: 1 } as never];
    await act(async () => done({ rows, searchTitles: ['Архитектор'], campaign }));
    expect(document.querySelectorAll('.rs-set input')).toHaveLength(1);
  });

  it('B940: новый список не посчитался — прежний на месте, рядом «Повторить»', async () => {
    bindSectionCacheOwner('candidate-1');
    const row = { id: 'a', title: 'Архитектор', label: 'Архитектор', origin: 'search', wage: null };
    const data = { rows: [{ ...row, vacancies: 1 }], searchTitles: ['Архитектор'], campaign };
    writeSectionCache(SECTION_CACHE_KEYS.careerRoles, { data: { ...data, recounting: true } });
    vi.mocked(api.loadCampaign).mockResolvedValue(campaign);
    vi.mocked(api.loadRoles).mockRejectedValueOnce(new Error('сбой'));
    const page = await render();
    expect(page.querySelectorAll('.cr-rt-r')).toHaveLength(1);
    expect(page.textContent).toContain('Роли не загрузились.');
    vi.mocked(api.loadRoles).mockResolvedValue(data as never);
    const retry = [...page.querySelectorAll('button')].find((b) => b.textContent === 'Повторить');
    await act(async () => retry!.click());
    clearSectionCache();
    expect(page.querySelectorAll('.cr-rt-r')).toHaveLength(1);
    expect(page.textContent).not.toContain('Роли не загрузились.');
  });

  it('B940: роли не загрузились — «Сменить роли» предлагает повторить', async () => {
    vi.mocked(api.loadCampaign).mockResolvedValue(campaign);
    vi.mocked(api.loadRoles).mockRejectedValue(new Error('сбой'));
    const page = await render();
    const change = [...page.querySelectorAll('button')].find(
      (button) => button.textContent === 'Сменить роли',
    );
    await act(async () => change!.click());
    expect(document.querySelector('.rs-dlg')?.textContent).toContain('Не удалось загрузить роли.');
  });
});

describe('B1009: «Вакансии» у роли вне поиска открывает «Роли поиска»', () => {
  const row = (title: string, origin: string) =>
    ({ id: title, title, label: title, origin, wage: null, vacancies: 1 }) as never;
  const open = async (roles: object | null, current = campaign) => {
    quotas.mockResolvedValue({ ladder: roles ? { roles } : null });
    vi.mocked(api.loadCampaign).mockResolvedValue(current);
    vi.mocked(api.loadFreshCampaign).mockResolvedValue(current);
    vi.mocked(api.loadRoles).mockResolvedValue({
      rows: [row('Архитектор', 'search'), row('CTO', 'experience')],
      searchTitles: ['Архитектор'],
      campaign: current,
    });
    const page = await render();
    const go = page.querySelector<HTMLElement>('.cr-rt [aria-label="Вакансии по роли «CTO»"]');
    await act(async () => go!.click());
    return [...document.querySelectorAll<HTMLInputElement>('.rs-set input')].map((b) => b.checked);
  };
  const free = { selected: 1, max: 1, canChange: true, changeAvailableFrom: null };

  it('Free: новая роль стоит вместо прежней, до сохранения сказано про раз в месяц', async () => {
    expect(await open(free)).toEqual([false, true]);
    const dialog = document.querySelector('.rs-dlg')!;
    expect(dialog.textContent).toContain('На Free роль можно менять раз в месяц');
    expect(api.saveSearchRoles).not.toHaveBeenCalled();
  });

  it('Free: прежняя роль с названием не из строк уходит, а не остаётся второй', async () => {
    vi.mocked(api.saveSearchRoles).mockResolvedValue(undefined as never);
    const old = { ...campaign, roles: { ...campaign.roles, value: ['Solution Architect'] } };
    await open(free, old);
    const save = [...document.querySelectorAll('.rs-dlg button')].find((b) =>
      b.textContent?.startsWith('Искать в роли'),
    ) as HTMLElement;
    await act(async () => save.click());
    expect(api.saveSearchRoles).toHaveBeenCalledWith(['CTO'], ['Solution Architect']);
  });

  it('Free после смены: до сохранения названа дата', async () => {
    const changeAvailableFrom = '2027-01-01T00:00:00.000Z';
    await open({ ...free, canChange: false, changeAvailableFrom });
    expect(document.querySelector('.rs-dlg')!.textContent).toContain('Сменить роль можно 1 января');
  });

  it('платный тариф: роль добавляется к прежним, предупреждения нет', async () => {
    expect(await open({ ...free, max: 3 })).toEqual([true, true]);
    expect(document.querySelector('.rs-dlg')!.textContent).not.toContain('раз в месяц');
  });

  it('предел не прочитался — окно всё равно открывается', async () => {
    expect(await open(null)).toEqual([true, true]);
  });
});
