// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CoachApiError } from '../../coach/apiClient';
import type { CampaignMetaView } from '../../coach/matchedVacancyApi';
import { click, mount, type Mounted } from '../kit/testDom';
import { buildNodePath, nodeByCode } from '../routes';
import * as api from './careerApi';
import { CompareMobile } from './CompareMobile';
import { CompareView } from './CompareView';
import { RolePickDialog } from './RolePickDialog';
import type { RoleRow } from './rolesModel';
import type { RolesData } from './careerApi';

// B867: выбор роли показывает настоящую причину отказа и выход, а не «попробуйте ещё раз».
vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ openConsultant: vi.fn(), navigate: vi.fn(), search: '' }),
}));
vi.mock('./careerApi', () => ({ saveSearchRoles: vi.fn(), loadFreshCampaign: vi.fn() }));
vi.mock('../today/useLoad', () => ({ useLoad: () => ({ state: 'loading' }) }));

const campaign = { roles: { value: ['A'], origin: 'user' } } as unknown as CampaignMetaView;
const rows: readonly RoleRow[] = ['A', 'B', 'C', 'D', 'E', 'F'].map((title) => ({
  id: title,
  title,
  label: `Роль ${title}`,
  wage: null,
  origin: 'search',
  confirms: null,
  confirmedNames: [],
  lacks: null,
  requirements: [],
  vacancies: 3,
  check: null,
})) as unknown as readonly RoleRow[];
const tariffs = buildNodePath('t01');

const TECH = /role_limit|role_change_locked|http_|network_error|\b[45]\d\d\b|\bcode\b/i;

interface Case {
  readonly name: string;
  readonly error: CoachApiError;
  /** Что человек должен прочитать. */
  readonly text: RegExp;
  /** Ссылка на тарифы как выход. */
  readonly exit: RegExp | null;
  /** «Попробуйте ещё раз» уместно только для сети и 5xx. */
  readonly retry: boolean;
}

const cases: readonly Case[] = [
  {
    name: 'role_limit на Free: одна роль, выход — тарифы',
    error: new CoachApiError(
      'В подборе доступна одна роль.',
      'role_limit',
      false,
      {},
      {
        max: 1,
        plan: 'free',
        upgradePlan: 'standard',
      },
    ),
    text: /доступна одна роль/,
    exit: /Standard/,
    retry: false,
  },
  {
    name: 'role_limit на Standard: до трёх ролей, выход — Pro',
    error: new CoachApiError(
      'В подборе доступно до 3 ролей.',
      'role_limit',
      false,
      {},
      {
        max: 3,
        plan: 'standard',
        upgradePlan: 'pro',
      },
    ),
    text: /до трёх ролей/,
    exit: /Pro/,
    retry: false,
  },
  {
    name: 'role_change_locked с датой: когда можно сменить',
    error: new CoachApiError(
      'Роль подбора можно сменить раз в месяц.',
      'role_change_locked',
      false,
      {},
      {
        changeAvailableFrom: '2027-01-03T12:00:00.000Z',
      },
    ),
    text: /сменить с 3 января/,
    exit: /Standard/,
    retry: false,
  },
  {
    name: 'role_change_locked без даты: раз в месяц',
    error: new CoachApiError(
      'Роль подбора можно сменить раз в месяц.',
      'role_change_locked',
      false,
    ),
    text: /раз в месяц/,
    exit: /Standard/,
    retry: false,
  },
  {
    name: 'сеть: попробуйте ещё раз',
    error: new CoachApiError('Нет связи.', 'network_error', true),
    text: /попробуйте ещё раз/,
    exit: null,
    retry: true,
  },
  {
    name: '5xx: попробуйте ещё раз',
    error: new CoachApiError('Сервис не завершил действие.', 'http_500', true),
    text: /попробуйте ещё раз/,
    exit: null,
    retry: true,
  },
];

let view: Mounted | null = null;
beforeEach(() => vi.clearAllMocks());
afterEach(() => view?.unmount());

const flush = () => act(async () => undefined);

function lines(container: HTMLElement) {
  const alert = container.ownerDocument.querySelector('[role="alert"]');
  return {
    text: alert?.textContent ?? '',
    link: alert?.querySelector<HTMLAnchorElement>('a') ?? null,
    again: [...(alert?.querySelectorAll('button') ?? [])].find((b) =>
      /Повторить/.test(b.textContent ?? ''),
    ),
  };
}

/** `again`: у диалога есть «Повторить»; на экране роли повторяет главная кнопка. */
function expectCase(container: HTMLElement, item: Case, again = false) {
  const shown = lines(container);
  expect(shown.text).toMatch(item.text);
  expect(shown.text).not.toMatch(TECH);
  if (!item.retry) expect(shown.text).not.toMatch(/ещё раз/);
  if (item.exit) {
    expect(shown.link?.getAttribute('href')).toBe(tariffs);
    expect(shown.link?.textContent).toMatch(item.exit);
  } else {
    expect(shown.link).toBeNull();
  }
  expect(Boolean(shown.again)).toBe(again && item.retry);
}

describe('B867: диалог «Роли поиска»', () => {
  it.each(cases)('$name', async (item) => {
    vi.mocked(api.saveSearchRoles).mockRejectedValue(item.error);
    view = mount(<RolePickDialog open onClose={() => undefined} rows={rows} campaign={campaign} />);
    click(document.querySelector('.rs-dlg .btn.is-primary'));
    await flush();
    expectCase(view.container, item, true);
  });

  it('прочий отказ без повтора не зовёт «попробуйте ещё раз»', async () => {
    vi.mocked(api.saveSearchRoles).mockRejectedValue(
      new CoachApiError('Роль не принята.', 'invalid_role', false),
    );
    view = mount(<RolePickDialog open onClose={() => undefined} rows={rows} campaign={campaign} />);
    click(document.querySelector('.rs-dlg .btn.is-primary'));
    await flush();
    const shown = lines(view.container);
    expect(shown.text).toMatch(/не сохранились/);
    expect(shown.text).not.toMatch(/ещё раз/);
    expect(shown.again).toBeUndefined();
  });
});

describe('B867: экран «Кем вы можете работать»', () => {
  it.each(cases)('390: $name', async (item) => {
    vi.mocked(api.saveSearchRoles).mockRejectedValue(item.error);
    const data = { rows, campaign } as unknown as RolesData;
    view = mount(<CompareMobile node={nodeByCode('s10')!} data={data} reload={() => undefined} />);
    click(
      [...view.container.querySelectorAll('button')].find((b) =>
        /Смотреть вакансии/.test(b.textContent ?? ''),
      ) ?? null,
    );
    await flush();
    expectCase(view.container, item);
  });

  it.each(cases)('1440: $name', async (item) => {
    vi.mocked(api.saveSearchRoles).mockRejectedValue(item.error);
    const data = { rows, campaign } as unknown as RolesData;
    view = mount(
      <CompareView
        node={nodeByCode('s10')!}
        state="default"
        data={data}
        reload={() => undefined}
      />,
    );
    click(
      [...view.container.querySelectorAll('button')].find((b) =>
        /Смотреть вакансии/.test(b.textContent ?? ''),
      ) ?? null,
    );
    await flush();
    expectCase(view.container, item);
  });
});

describe('B940: окно «Роли поиска» называет снятые роли', () => {
  it('снятая роль подбора уходит вторым списком, неотмеченная прежде в него не попадает', async () => {
    vi.mocked(api.saveSearchRoles).mockResolvedValue([]);
    const inSearch = { roles: { value: ['A', 'B', 'Z'] } } as unknown as CampaignMetaView;
    view = mount(<RolePickDialog open onClose={() => undefined} rows={rows} campaign={inSearch} />);
    click(document.querySelectorAll('.rs-dlg input[type="checkbox"]')[1] ?? null);
    click(document.querySelector('.rs-dlg .btn.is-primary'));
    await flush();
    expect(api.saveSearchRoles).toHaveBeenLastCalledWith(['A', 'Z'], ['B']);
  });
});

describe('B940: ролей больше, чем вмещает выбор', () => {
  it('окно называет причину сервера, а не общее «не сохранились»', async () => {
    const text = 'В подборе уже десять ролей. Уберите одну, чтобы добавить новую.';
    vi.mocked(api.saveSearchRoles).mockRejectedValue(
      new CoachApiError(text, 'too_many_roles', false),
    );
    view = mount(<RolePickDialog open onClose={() => undefined} rows={rows} campaign={campaign} />);
    click(document.querySelector('.rs-dlg .btn.is-primary'));
    await flush();
    expect(lines(view.container).text).toContain(text);
  });
});
