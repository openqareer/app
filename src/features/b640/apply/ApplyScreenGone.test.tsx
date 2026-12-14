// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoachApiError } from '../../coach/apiClient';
import { application } from '../responses/model/testApplication';
import { mount, type Mounted } from '../kit/testDom';

vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({
    path: '/app/responses/a1/letter',
    search: '?step=form',
    navigate: () => undefined,
  }),
  useScreenChrome: () => undefined,
}));
vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
}));

const api = vi.hoisted(() => ({
  listApplications: vi.fn(),
  getSavedVacancyStates: vi.fn(),
  getVacancyCard: vi.fn(),
  postApplyTarget: vi.fn(),
}));
vi.mock('../../applications/applicationsApi', async (original) => ({
  ...(await original<object>()),
  listApplications: api.listApplications,
}));
vi.mock('../../vacancies/savedVacancyStatesApi', () => ({
  getSavedVacancyStates: api.getSavedVacancyStates,
}));
vi.mock('../vacancies/b640Api', async (original) => ({
  ...(await original<object>()),
  getVacancyCard: api.getVacancyCard,
  postApplyTarget: api.postApplyTarget,
}));
vi.mock('../../vacancies/vacancyDetailApi', async (original) => ({
  ...(await original<object>()),
  useVacancyDetail: () => ({ data: undefined, loading: false }),
}));
vi.mock('./data/manualApplyApi', async (original) => ({
  ...(await original<object>()),
  getManualApply: vi.fn(async () => null),
}));

const { ApplyScreen } = await import('./ApplyScreen');

const SAVED = application({
  id: 'a1',
  stage: 'saved',
  clusterId: 'cluster-1',
  vacancy: { title: 'IT Director', company: '', url: 'https://example.com/1', source: 'remotive' },
});

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  view = null;
  vi.resetAllMocks();
});

const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

async function open() {
  view = mount(<ApplyScreen responseId="a1" />);
  for (let turn = 0; turn < 4; turn += 1) await flush();
  return view.container;
}

function expectClosed(container: HTMLElement) {
  const text = container.textContent ?? '';
  expect(container.querySelector('h2')?.textContent).toBe('Вакансия закрыта');
  expect(text).not.toContain('Письмо не собралось');
  expect(text).not.toContain('Повторить');
  expect(text).not.toMatch(/410|vacancy_gone/u);
  const link = [...container.querySelectorAll('a')].find(
    (item) => item.textContent === 'Смотреть вакансии',
  );
  expect(link?.getAttribute('href')).toContain('/app/vacancies');
}

describe('Д1: отклик по снятой вакансии', () => {
  it('сервер подтвердил снятие: вместо письма и анкеты — «Вакансия закрыта» с датой', async () => {
    api.listApplications.mockResolvedValue([SAVED]);
    api.getVacancyCard.mockImplementation(() => new Promise(() => undefined));
    api.getSavedVacancyStates.mockResolvedValue({
      'cluster-1': { closed: true, inCatalog: false, closedAt: '2026-11-30T09:00:00.000Z' },
    });
    const container = await open();
    expectClosed(container);
    expect(container.textContent).toContain('Работодатель снял её 30.11.');
  });

  it('карточка вакансии ответила «снята» — то же состояние', async () => {
    api.listApplications.mockResolvedValue([SAVED]);
    api.getSavedVacancyStates.mockResolvedValue({});
    api.getVacancyCard.mockRejectedValue(new CoachApiError('Снята', 'vacancy_gone', false));
    expectClosed(await open());
  });
});
