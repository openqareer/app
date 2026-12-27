// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../coach/coachApi';
import { click, mount, type Mounted } from '../kit/testDom';
import { nodeByCode } from '../routes';
import { ShellProvider } from '../shell/ShellContext';
import { ConnectionsScreen } from './ConnectionsScreen';

const api = vi.hoisted(() => ({
  getConnections: vi.fn(),
  getHhSessionState: vi.fn(),
  signInToHh: vi.fn(),
  inApp: vi.fn(() => true),
  readHhResumeList: vi.fn(),
  chooseHhResume: vi.fn(),
  refreshHhProfile: vi.fn(),
  autoApplyResumes: vi.fn(),
  readForAutoApply: vi.fn(),
  confirmForAutoApply: vi.fn(),
  refreshLinkedInProfile: vi.fn(),
  watchLinkedInNeedsPerson: vi.fn(),
  showLinkedInWindow: vi.fn(),
}));
vi.mock('../../coach/coachApi', async (original) => ({
  ...(await original<typeof import('../../coach/coachApi')>()),
  getConnections: api.getConnections,
}));
vi.mock('../../account/notificationPreferencesApi', () => ({
  getNotificationChannelStatus: async () => ({ telegram: { available: false } }),
}));
vi.mock('./hhSessionApi', () => ({ getHhSessionState: api.getHhSessionState }));
vi.mock('../apply/hh/hhDesktop', () => ({ signInToHh: api.signInToHh }));
vi.mock('../../../services/desktop/desktopBridge', async (original) => ({
  ...(await original<typeof import('../../../services/desktop/desktopBridge')>()),
  isTauriEnvironment: api.inApp,
}));
vi.mock('./linkedinSession', () => ({
  refreshLinkedInProfile: api.refreshLinkedInProfile,
  watchLinkedInNeedsPerson: api.watchLinkedInNeedsPerson,
  showLinkedInWindow: api.showLinkedInWindow,
}));
vi.mock('./hhResumeSession', () => ({
  readHhResumeList: api.readHhResumeList,
  chooseHhResume: api.chooseHhResume,
  refreshHhProfile: api.refreshHhProfile,
  autoApplyResumes: api.autoApplyResumes,
  readForAutoApply: api.readForAutoApply,
  confirmForAutoApply: api.confirmForAutoApply,
}));

const session: AuthUser = {
  username: 'flagged.test',
  email: 'm.sokolova@mail.test',
  displayName: 'Марина Соколова',
  role: 'candidate',
  isTest: true,
  candidateId: 'candidate-1',
  features: { cabinetB640: true },
  emailVerified: true,
};
const hh = {
  platform: 'hh',
  available: true,
  capabilities: [],
  importsCareerHistory: true,
  status: 'connected',
  accessMode: 'native_session_snapshot',
  connectedAt: '2026-11-10T09:00:00.000Z',
  lastImportedAt: '2026-11-03T06:12:00.000Z',
  factCount: 12,
};
const resumes = [
  { id: 'r1', title: 'Руководитель разработки', url: 'https://hh.ru/resume/r1' },
  { id: 'r2', title: 'CTO', url: 'https://hh.ru/resume/r2', updatedLabel: 'обновлено 3 ноября' },
];

let view: Mounted | null = null;

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((done) => setTimeout(done, 0));
  });
}

async function open(search = ''): Promise<HTMLElement> {
  const value = {
    session,
    path: '/app/account/connections',
    search,
    match: null,
    consultantRoute: null,
    navigate: vi.fn(),
    signOut: vi.fn(async () => undefined),
    theme: 'light' as const,
    setTheme: () => undefined,
  };
  view = mount(
    <ShellProvider value={value}>
      <ConnectionsScreen node={nodeByCode('n03')!} />
    </ShellProvider>,
  );
  await settle();
  return view.container;
}

function menuItem(root: HTMLElement, text: string): Element | undefined {
  // В вебе пункты лежат в меню «⋯», в окне приложения — кнопками в строке (макет account.html).
  return [...root.querySelectorAll('[role="menuitem"], .cn-row .cn-end > button')].find(
    (item) => item.textContent === text,
  );
}

const result = (root: HTMLElement) => root.querySelector('.cn-row .set-l .res-row')?.textContent;

beforeEach(() => {
  vi.clearAllMocks();
  api.inApp.mockReturnValue(true);
  api.getConnections.mockResolvedValue([hh]);
  api.getHhSessionState.mockResolvedValue({ expired: false });
  api.readHhResumeList.mockResolvedValue({ kind: 'ready', resumes, selectedId: 'r2' });
  api.refreshHhProfile.mockResolvedValue(undefined);
  api.chooseHhResume.mockResolvedValue(undefined);
  api.autoApplyResumes.mockResolvedValue(null);
  api.watchLinkedInNeedsPerson.mockResolvedValue(() => undefined);
});
afterEach(() => {
  view?.unmount();
  view = null;
  document.body.innerHTML = '';
});

describe('n03, строка hh.ru: «Обновить сейчас» и «Сменить резюме» (B774)', () => {
  it('в вебе пунктов нет: резюме читаются только в приложении', async () => {
    api.inApp.mockReturnValue(false);
    const root = await open();
    expect(menuItem(root, 'Обновить сейчас')).toBeUndefined();
    expect(menuItem(root, 'Сменить резюме')).toBeUndefined();
    expect(menuItem(root, 'Отключить')).toBeDefined();
  });

  it('в приложении на ПК кнопки стоят в строке, меню «⋯» нет, время обновления — текстом строки', async () => {
    const root = await open();
    const buttons = [...root.querySelectorAll('.cn-row .cn-end > button')].map(
      (item) => item.textContent,
    );
    expect(buttons).toEqual(['Обновить сейчас', 'Сменить резюме', 'Отключить']);
    expect(root.querySelector('.cn-menu .icon-btn')).toBeNull();
    expect(root.querySelectorAll('.cn-row .set-l')[1]?.textContent).toContain('Обновлено 3 ноября');
  });

  it('B704: вход истёк — «Подключить» на месте; после входа данные обновлены, пометки нет', async () => {
    api.getHhSessionState.mockResolvedValue({ expired: true });
    let signedIn: (ok: boolean) => void = () => undefined;
    api.signInToHh.mockReturnValue(
      new Promise<boolean>((resolve) => {
        signedIn = resolve;
      }),
    );
    const root = await open();
    const connect = root.querySelector('[aria-label="Подключить hh.ru"]');
    expect(connect?.textContent).toBe('Подключить');
    // Отключить остаётся рядом с «Подключить»: тихой кнопкой, не меню.
    expect(menuItem(root, 'Отключить')).toBeDefined();
    click(connect);
    await settle();
    expect(api.readHhResumeList).not.toHaveBeenCalled();
    api.getHhSessionState.mockResolvedValue({ expired: false });
    signedIn(true);
    await settle();
    expect(result(root)).toContain('Профиль обновлён из hh.ru');
    expect(root.querySelector('.set-v.is-warn')).toBeNull();
  });

  it('B843: импорт выключен — строка не говорит, что профиль обновлён', async () => {
    api.refreshHhProfile.mockResolvedValue('hh.ru подключён. Профиль не изменился.');
    const root = await open();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(result(root)).toContain('Профиль не изменился.');
    expect(result(root)).not.toContain('Профиль обновлён');
  });

  it('B704: вход снят, даже если сам профиль не обновился', async () => {
    api.getHhSessionState.mockResolvedValueOnce({ expired: true });
    api.refreshHhProfile.mockRejectedValue(new Error('сеть'));
    const root = await open();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(root.querySelector('.set-v.is-warn')).toBeNull();
    expect(root.textContent).toContain('Профиль из hh.ru не обновился');
  });

  it('B704: в вебе вход истёк — войти можно только в приложении, кнопки входа нет', async () => {
    api.inApp.mockReturnValue(false);
    api.getHhSessionState.mockResolvedValue({ expired: true });
    const root = await open();
    expect(root.querySelector('[aria-label="Подключить hh.ru"]')).toBeNull();
    expect(root.querySelector('.cn-off')).not.toBeNull();
  });

  it('капча hh.ru — «Открыть окно hh.ru», а не общий сбой', async () => {
    api.readHhResumeList.mockRejectedValueOnce(new Error('hh_captcha'));
    const root = await open();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(root.textContent).toContain('hh.ru просит пройти проверку');
    expect(root.textContent).toContain('Открыть окно hh.ru');
  });

  it('«Обновить сейчас» читает выбранное резюме, итог на месте, список перечитан', async () => {
    const root = await open();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(api.refreshHhProfile).toHaveBeenCalledWith(resumes, 'r2');
    expect(result(root)).toContain('Профиль обновлён из hh.ru');
    expect(api.getConnections).toHaveBeenCalledTimes(2);
  });

  it('нет входа в hh.ru — так и сказано, с кнопкой входа', async () => {
    api.readHhResumeList.mockResolvedValue({ kind: 'signin', selectedId: null });
    const root = await open();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(api.refreshHhProfile).not.toHaveBeenCalled();
    expect(root.textContent).toContain('Нужен вход в hh.ru');
    expect(root.querySelector('.res-act')?.textContent).toBe('Войти в hh.ru');
  });

  it('сбой обновления — ошибка на месте и «Повторить»', async () => {
    api.refreshHhProfile.mockRejectedValueOnce(new Error('hh_resume_not_read'));
    const root = await open();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(root.querySelector('.set-res.is-err span')?.textContent).toBe(
      'Профиль из hh.ru не обновился',
    );
    click(root.querySelector('.set-res.is-err button'));
    await settle();
    expect(result(root)).toContain('Профиль обновлён из hh.ru');
  });

  it('«Сменить резюме»: список с отмеченным текущим, выбор сохраняется, итог на месте', async () => {
    const root = await open();
    click(menuItem(root, 'Сменить резюме') ?? null);
    await settle();
    const radios = [...root.querySelectorAll<HTMLInputElement>('.hh2-pick input[type="radio"]')];
    expect(radios.map((radio) => radio.checked)).toEqual([false, true]);
    click(radios[0]);
    const confirm = [...document.querySelectorAll('button')].find(
      (item) => item.textContent === 'Выбрать резюме',
    );
    click(confirm ?? null);
    await settle();
    expect(api.chooseHhResume).toHaveBeenCalledWith(resumes, resumes[0]);
    expect(result(root)).toContain('Резюме для откликов: Руководитель разработки');
  });

  it('n03c: выбор резюме — в самой строке hh.ru, не окном; «Отмена» убирает выбор', async () => {
    const root = await open();
    click(menuItem(root, 'Сменить резюме') ?? null);
    await settle();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    const chooser = root.querySelector('.cn-row .hh-choose');
    expect(chooser?.querySelector('legend')?.textContent).toBe('Какое резюме hh.ru взять');
    expect(chooser?.querySelectorAll('input[type="radio"]').length).toBe(2);
    const cancel = [...(chooser?.querySelectorAll('button') ?? [])].find(
      (item) => item.textContent === 'Отмена',
    );
    click(cancel ?? null);
    await settle();
    expect(root.querySelector('.hh-choose')).toBeNull();
    expect(api.chooseHhResume).not.toHaveBeenCalled();
  });
});

describe('n03, строка LinkedIn: «Обновить сейчас» (B645)', () => {
  const linkedin = { ...hh, platform: 'linkedin' };

  it('в приложении — «Обновить сейчас» без «Сменить резюме»; итог импорта на месте, список перечитан', async () => {
    api.getConnections.mockResolvedValue([linkedin]);
    api.refreshLinkedInProfile.mockResolvedValue({
      ok: true,
      message: 'Из LinkedIn сохранено 12 фактов.',
    });
    const root = await open();
    expect(menuItem(root, 'Сменить резюме')).toBeUndefined();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(api.refreshLinkedInProfile).toHaveBeenCalledTimes(1);
    expect(api.readHhResumeList).not.toHaveBeenCalled();
    expect(result(root)).toContain('Из LinkedIn сохранено 12 фактов.');
    expect(api.getConnections).toHaveBeenCalledTimes(2);
  });

  it('LinkedIn просит человека — окно открывает только кнопка', async () => {
    api.getConnections.mockResolvedValue([linkedin]);
    api.watchLinkedInNeedsPerson.mockImplementationOnce(async (onChange) => {
      onChange(true);
      return () => undefined;
    });
    api.refreshLinkedInProfile.mockReturnValue(new Promise(() => undefined));
    const root = await open();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(root.textContent).toContain('Нужен вход в LinkedIn');
    expect(api.showLinkedInWindow).not.toHaveBeenCalled();
    const button = [...root.querySelectorAll('button')].find(
      (item) => item.textContent === 'Открыть окно',
    );
    click(button ?? null);
    await settle();
    expect(api.showLinkedInWindow).toHaveBeenCalledOnce();
  });

  it('импорт не вышел — его объяснение на месте и «Повторить»', async () => {
    api.getConnections.mockResolvedValue([linkedin]);
    api.refreshLinkedInProfile
      .mockResolvedValueOnce({
        ok: false,
        message: 'Окно LinkedIn закрыто, импорт не завершён. Профиль не изменился.',
      })
      .mockRejectedValueOnce(new Error('сеть'));
    const root = await open();
    click(menuItem(root, 'Обновить сейчас') ?? null);
    await settle();
    expect(root.querySelector('.set-res.is-err span')?.textContent).toBe(
      'Окно LinkedIn закрыто, импорт не завершён. Профиль не изменился.',
    );
    click(root.querySelector('.set-res.is-err button'));
    await settle();
    expect(root.querySelector('.set-res.is-err span')?.textContent).toBe(
      'Профиль из LinkedIn не обновился',
    );
    expect(api.getConnections).toHaveBeenCalledTimes(1);
  });

  it('в вебе пункта нет', async () => {
    api.inApp.mockReturnValue(false);
    api.getConnections.mockResolvedValue([linkedin]);
    const root = await open();
    expect(menuItem(root, 'Обновить сейчас')).toBeUndefined();
  });
});

describe('B982: резюме для автооткликов в окне «Сменить резюме»', () => {
  const sections = {
    title: 'CTO',
    about: 'О себе',
    skills: ['Go'],
    placesComplete: true,
    places: [
      {
        employer: 'Ромашка',
        title: 'CTO',
        period: '2020 — 2022',
        text: 'Сократил расходы на 40 %',
      },
    ],
  };
  const [first, second] = resumes.map(({ id, title }) => ({ id, title }));
  const states = (over: object) => [
    { ...first, state: 'unread' },
    { ...second, ...over },
  ];
  const button = (root: HTMLElement, text: string) =>
    [...root.querySelectorAll('.hh-choose button')].filter((item) => item.textContent === text);
  const last = (root: HTMLElement) => root.querySelectorAll('.hh2-pick')[1]!;
  const press = async (target: Element | undefined) => {
    click(target!);
    await settle();
  };

  async function chooser(over: object = { state: 'unread' }): Promise<HTMLElement> {
    api.autoApplyResumes.mockResolvedValue(states(over));
    const root = await open('?hh=resumes');
    await settle();
    return root;
  }

  it('ссылка из-под «Автооткликов» сразу открывает окно; без автооткликов в нём ничего нового', async () => {
    const root = await open('?hh=resumes');
    await settle();
    expect(root.querySelectorAll('.hh2-pick')).toHaveLength(2);
    expect(api.readHhResumeList).toHaveBeenCalledTimes(1);
    expect(root.querySelector('.hh-auto')).toBeNull();
  });

  it('текст читается с hh.ru по нажатию, подтверждается показанный, подтверждение снимается', async () => {
    const root = await chooser();
    expect(button(root, 'Подтвердить для автооткликов')).toHaveLength(0);
    api.readForAutoApply.mockResolvedValue(states({ state: 'unconfirmed', sections, mark: 'm1' }));
    await press(button(root, 'Показать текст')[1]);
    expect(api.readForAutoApply).toHaveBeenCalledWith(resumes[1], resumes);
    expect(last(root).querySelector('.hh-auto-text')?.textContent).toContain(
      'Сократил расходы на 40 %',
    );

    api.confirmForAutoApply.mockResolvedValue(states({ state: 'confirmed', sections, mark: 'm1' }));
    await press(button(root, 'Подтвердить для автооткликов')[0]);
    expect(api.confirmForAutoApply).toHaveBeenCalledWith('r2', 'm1');
    expect(last(root).textContent).toContain('Подтверждено для автооткликов');

    api.confirmForAutoApply.mockResolvedValue(
      states({ state: 'unconfirmed', sections, mark: 'm1' }),
    );
    await press(button(root, 'Снять подтверждение')[0]);
    expect(api.confirmForAutoApply).toHaveBeenLastCalledWith('r2', null);
    expect(last(root).textContent).not.toContain('Подтверждено для автооткликов');
    expect(api.chooseHhResume).not.toHaveBeenCalled();
  });

  it('не прочиталось: прежний текст не показан и подтвердить нечего; «Повторить» читает снова', async () => {
    const root = await chooser({ state: 'confirmed', sections, mark: 'm0' });
    api.readForAutoApply.mockRejectedValueOnce(new Error('hh_resume_not_read'));
    await press(button(root, 'Показать текст')[1]);
    expect(last(root).textContent).toContain('Резюме не прочиталось');
    expect(last(root).textContent).not.toContain('Подтверждено для автооткликов');
    expect(root.querySelector('.hh-auto-text')).toBeNull();
    api.readForAutoApply.mockResolvedValue(states({ state: 'changed', sections, mark: 'm1' }));
    await press(button(root, 'Повторить')[0]);
    expect(last(root).textContent).toContain('Изменилось, подтвердите заново');
    expect(button(root, 'Подтвердить для автооткликов')).toHaveLength(1);
  });

  it('выбрано неподтверждённое, а подтверждено другое: это видно у выбранного', async () => {
    api.autoApplyResumes.mockResolvedValue([
      { ...first, state: 'confirmed' },
      { ...second, state: 'unread' },
    ]);
    const root = await open('?hh=resumes');
    await settle();
    expect(last(root).textContent).toContain('Не подтверждено для автооткликов');
    click(root.querySelector('.hh2-pick input'));
    await settle();
    expect(root.textContent).not.toContain('Не подтверждено для автооткликов');
  });

  it('скрытое резюме названо скрытым у заголовка, подтвердить его можно', async () => {
    const root = await chooser({ state: 'unconfirmed', hidden: true, sections, mark: 'm1' });
    expect(last(root).querySelector('.vt-opt-t')?.textContent).toContain('Скрыто на hh.ru');
    expect(root.querySelectorAll('.hh2-pick')[0]!.textContent).not.toContain('Скрыто на hh.ru');
    api.readForAutoApply.mockResolvedValue(
      states({ state: 'unconfirmed', hidden: true, sections, mark: 'm1' }),
    );
    await press(button(root, 'Показать текст')[1]);
    expect(button(root, 'Подтвердить для автооткликов')[0]?.hasAttribute('disabled')).toBe(false);
  });

  it('не сохранилось: сказано, текст и решение на месте', async () => {
    const root = await chooser();
    api.readForAutoApply.mockResolvedValue(states({ state: 'unconfirmed', sections, mark: 'm1' }));
    await press(button(root, 'Показать текст')[1]);
    api.confirmForAutoApply.mockRejectedValue(new Error('сеть'));
    await press(button(root, 'Подтвердить для автооткликов')[0]);
    expect(last(root).textContent).toContain('Резюме не сохранилось');
    expect(button(root, 'Подтвердить для автооткликов')).toHaveLength(1);
  });
});
