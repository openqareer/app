// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mount } from '../../kit/testDom';
import { getOwnVacancy } from '../ownVacancyApi';
import { OwnCardScreen } from './OwnCardScreen';
import {
  createApplication,
  listApplications,
  patchApplication,
} from '../../../applications/applicationsApi';

vi.mock('../../shell/ShellContext', () => ({ useShell: () => ({ journey: null }) }));
vi.mock('../ownVacancyApi', () => ({ getOwnVacancy: vi.fn() }));
vi.mock('../../../applications/applicationsApi', () => ({
  createApplication: vi.fn(),
  listApplications: vi.fn(async () => []),
  patchApplication: vi.fn(),
  restoreApplicationFromArchive: vi.fn(),
}));

const application = (stage: string) => ({ id: 'app-1', clusterId: 'own-1', stage, version: 3 });

async function open(width: 'phone' | 'wide', over: object = {}) {
  vi.mocked(getOwnVacancy).mockResolvedValue({ ...detail, ...over } as never);
  window.matchMedia = ((query: string) => ({
    matches: width === 'wide' && query.includes('min-width'),
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as never;
  const view = mount(
    <div className="b640">
      <OwnCardScreen vacancyId="own-1" />
    </div>,
  );
  await vi.waitFor(() => expect(view.container.querySelector('#vc-title')).not.toBeNull());
  return view;
}

const mark = (root: HTMLElement) =>
  [...root.querySelectorAll('button')].find((b) =>
    ['Отметить отправленным', 'Отправлено'].includes(b.textContent ?? ''),
  );
const ready = async (root: HTMLElement) => {
  await vi.waitFor(() => expect(mark(root)?.disabled).toBe(false));
  return mark(root)!;
};

const detail = {
  id: 'own-1',
  title: 'Руководитель группы бэкенда',
  company: 'Ритм Ритейл',
  location: 'Москва',
  workFormat: 'office',
  url: 'https://ritm.example/jobs/1',
  createdAt: '2026-11-18T10:00:00.000Z',
  coverage: { matched: 1, total: 1 },
  comparing: false,
  text: 'О нас',
  fit: {
    state: 'ready',
    requirements: [
      {
        id: 'r1',
        text: 'Go',
        sourceQuote: 'Go',
        origin: 'explicit',
        importance: 'high',
        kind: 'other',
        hard: false,
        stopFactor: false,
      },
    ],
    result: {
      status: 'assessed',
      gates: {},
      coverage: { matched: 1, total: 1, unknown: 0 },
      assessments: [{ requirementId: 'r1', status: 'matched', evidence: [] }],
    },
  },
};

describe('v04c: карточка своей вакансии', () => {
  it('шапка, «не оценка рынка», свёрнутые требования и текст в окне', async () => {
    vi.mocked(getOwnVacancy).mockResolvedValue(detail as never);
    window.matchMedia = (() => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as never;
    const view = mount(
      <div className="b640">
        <OwnCardScreen vacancyId="own-1" />
      </div>,
    );
    await vi.waitFor(() => expect(view.container.querySelector('#vc-title')).not.toBeNull());
    expect(view.container.querySelector('.v4-coname')!.textContent).toBe('Ритм Ритейл');
    expect(view.container.querySelector('.v4-co-sub')!.textContent).toBe('Москва · на месте');
    expect(view.container.querySelector('.v4-one')!.textContent).toBe(
      'Сравнение с одной вакансией — не оценка рынка',
    );
    const row = view.container.querySelector('button.v4-req-row')!;
    expect(row.textContent).toBe('Требования: 1 из 1 есть в профиле');
    expect(view.container.querySelector('.v4-reqs-open')).toBeNull();
    click(row);
    expect(view.container.querySelector('.v4-reqs-open')).not.toBeNull();
    expect(view.container.querySelector('a.is-primary')!.getAttribute('href')).toBe(detail.url);
    click(view.container.querySelector('button.v4-text'));
    expect(view.container.querySelector('[role="dialog"]')!.textContent).toContain('О нас');
    view.unmount();
  });

  it('не открылась — «Повторить»', async () => {
    vi.mocked(getOwnVacancy).mockRejectedValue(new Error('x'));
    const view = mount(<OwnCardScreen vacancyId="own-1" />);
    await vi.waitFor(() =>
      expect(view.container.textContent).toContain('Не удалось открыть вакансию'),
    );
    expect(view.container.textContent).toContain('Повторить');
    view.unmount();
  });
});

describe.each(['phone', 'wide'] as const)('B966: отклик со своей вакансии (%s)', (width) => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listApplications).mockResolvedValue([]);
    vi.mocked(createApplication).mockResolvedValue(application('applied') as never);
    vi.mocked(patchApplication).mockResolvedValue(application('applied') as never);
  });

  it('«Отметить отправленным» заводит отклик и показывает «Откликнулся»', async () => {
    const view = await open(width);
    click(await ready(view.container));
    await vi.waitFor(() => expect(view.container.textContent).toContain('Откликнулся'));
    expect(createApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        clusterId: 'own-1',
        stage: 'applied',
        manualVacancy: {
          title: detail.title,
          company: detail.company,
          source: 'other',
          url: detail.url,
        },
      }),
    );
    expect(mark(view.container)).toBeUndefined();
    view.unmount();
  });

  it('подпись: на 390 короткая, в половину ширины', async () => {
    const view = await open(width);
    expect((await ready(view.container)).textContent).toBe(
      width === 'phone' ? 'Отправлено' : 'Отметить отправленным',
    );
    view.unmount();
  });

  it('вставленный текст без ссылки — отметка остаётся, тупика нет', async () => {
    const view = await open(width, { url: null });
    click(await ready(view.container));
    await vi.waitFor(() => expect(createApplication).toHaveBeenCalled());
    expect(vi.mocked(createApplication).mock.calls[0]![0].manualVacancy).not.toHaveProperty('url');
    view.unmount();
  });

  it('сохранённая становится отправленной, а не заводится второй раз', async () => {
    vi.mocked(listApplications).mockResolvedValue([application('saved')] as never);
    const view = await open(width);
    click(await ready(view.container));
    await vi.waitFor(() =>
      expect(patchApplication).toHaveBeenCalledWith(
        'app-1',
        expect.objectContaining({ stage: 'applied', expectedVersion: 3 }),
      ),
    );
    expect(createApplication).not.toHaveBeenCalled();
    view.unmount();
  });

  it('уже отправленный отклик: ссылка на него, кнопки отметки нет', async () => {
    vi.mocked(listApplications).mockResolvedValue([application('applied')] as never);
    const view = await open(width);
    await vi.waitFor(() => expect(view.container.textContent).toContain('Откликнулся'));
    expect(mark(view.container)).toBeUndefined();
    view.unmount();
  });

  it('отметка не прошла — причина на экране, повтор её пишет', async () => {
    vi.mocked(createApplication).mockRejectedValueOnce(new Error('x'));
    const view = await open(width);
    click(await ready(view.container));
    await vi.waitFor(() =>
      expect(view.container.textContent).toContain('Отметка не сохранилась. Повторите.'),
    );
    click(await ready(view.container));
    await vi.waitFor(() => expect(view.container.textContent).toContain('Откликнулся'));
    view.unmount();
  });
});
