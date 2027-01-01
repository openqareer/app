// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useImportReviewSync } from '../profile/importReviewSync';
import { hideResumeImport, resetResumeImport } from '../profile/resumeImportStore';
import { click, mount, type Mounted } from '../kit/testDom';
import { ResumeImportBanner } from '../shell/ResumeImportBanner';
import { ToastHost } from '../kit/Toast';
import { StartScreen } from './StartScreen';

type View = { draft: unknown; reader: unknown; importReview: unknown };
/** `after` — что сервер отдаёт, когда файл уже разобран. */
const server = vi.hoisted(() => ({
  view: {} as unknown,
  after: {} as unknown,
  campaign: (): Promise<unknown> => Promise.resolve({ roles: { value: [] } }),
}));
const student = {
  candidate: {},
  experience: [],
  education: [{ id: 'e1', institution: 'Псковский государственный университет' }],
  skills: [{ id: 's1', name: 'SQL' }],
};
const worker = { candidate: {}, experience: [{ id: 'p1', title: 'Кладовщик' }], skills: [] };

vi.mock('../shell/Link', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock('../../resume/resumeApi', async (original) => ({
  ...(await original<object>()),
  getResumeStudio: async () => server.view,
  importCandidateResume: async () => {
    server.view = server.after;
    return { refinement: 'done', resume: { draft: (server.after as View).draft } };
  },
  setResumeReviewHidden: async () => undefined,
}));
vi.mock('../../workspace/readResumeFile', async (original) => ({
  ...(await original<object>()),
  readResumeFile: async () => ({ text: 'текст', source: 'pdf', fileName: 'cv.pdf' }),
}));
vi.mock('../profile/statusChoice', async (original) => ({
  ...(await original<object>()),
  changeStatus: vi.fn(async () => ({})),
}));
vi.mock('../../coach/coachApi', async (original) => ({
  ...(await original<object>()),
  getRoleHypotheses: async () => [],
}));
vi.mock('../career/careerApi', async (original) => ({
  ...(await original<object>()),
  loadFreshCampaign: () => server.campaign(),
}));
vi.mock('../career/conditionsApi', async (original) => ({
  ...(await original<object>()),
  loadConditions: async () => ({ conditions: { geography: { selected: [] } } }),
}));

const nothing: View = { draft: null, reader: null, importReview: null };
const read = (draft: unknown, pending = 0) => ({
  draft,
  reader: { method: 'rules' },
  importReview: { pending, hidden: false },
});

function Shell({ onFinish }: { readonly onFinish: () => void }) {
  useImportReviewSync();
  return (
    <>
      <ResumeImportBanner node="s03" />
      <StartScreen onGoalSaved={vi.fn()} onFinish={onFinish} />
      <ToastHost />
    </>
  );
}

let view: Mounted | null = null;
const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
const text = () => view!.container.textContent ?? '';
const press = async (label: string) => {
  const button = [...view!.container.querySelectorAll('button')].find((item) =>
    item.textContent?.includes(label),
  )!;
  await act(async () => click(button));
  await settle();
};
async function open() {
  const onFinish = vi.fn();
  view = mount(<Shell onFinish={onFinish} />);
  await settle();
  return onFinish;
}
async function upload() {
  const input = view!.container.querySelector<HTMLInputElement>('input[type="file"]')!;
  const file = new File(['x'], 'cv.pdf', { type: 'application/pdf' });
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await settle();
  await settle();
}

beforeEach(() => {
  server.view = nothing;
  server.campaign = async () => ({ roles: { value: [] } });
});
afterEach(() => {
  view?.unmount();
  view = null;
  resetResumeImport();
});

describe('B877: разобранное резюме без мест работы', () => {
  it('после загрузки виден итог, а не «Загрузить резюме»; проверять нечего — плашки нет', async () => {
    await open();
    await press('Пропустить');
    server.after = read(student);
    await upload();

    expect(text()).not.toContain('Загрузить резюме');
    expect(text()).not.toContain('Ваш опыт из резюме');
    expect(text()).toContain('Резюме прочитано');
    expect(text()).toContain('Выбрать роль');
    expect(text()).toContain('Открыть профиль');
    expect(view!.container.querySelector('.rimp')).toBeNull();
  });

  it('перезагрузка сразу после разбора: «Пропустить» не возвращает загрузку', async () => {
    server.view = read(student);
    await open();
    await press('Пропустить');

    expect(text()).not.toContain('Загрузить резюме');
    expect(text()).toContain('Выбрать роль');
  });
});

describe('B877: резюме разобрано, всё уже принято', () => {
  it('тот же файл, всё уже принято: ни плашки, ни «Загрузить резюме»', async () => {
    await open();
    await press('Пропустить');
    server.after = read(worker);
    await upload();

    expect(text()).not.toContain('Загрузить резюме');
    expect(view!.container.querySelector('.rimp')).toBeNull();
  });

  it('перезагрузка: «Пропустить» на цели открывает обычное «Сегодня»', async () => {
    server.view = read(worker);
    const onFinish = await open();
    await press('Пропустить');

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(text()).not.toContain('Загрузить резюме');
  });

  it('«Скрыть» на плашке не возвращает шаг загрузки', async () => {
    await open();
    await press('Пропустить');
    server.after = read(worker, 1);
    await upload();
    expect(view!.container.querySelector('.rimp')).not.toBeNull();
    await act(async () => hideResumeImport());
    await settle();

    expect(text()).not.toContain('Загрузить резюме');
  });
});

describe('после разбора главный шаг — вакансии, если роль для подбора уже есть', () => {
  const actions = () =>
    [...view!.container.querySelectorAll('.st-act a')].map((link) => [
      link.textContent,
      link.getAttribute('href'),
    ]);
  async function parse() {
    await open();
    await press('Пропустить');
    server.after = read(worker);
    await upload();
  }

  it('роль есть: «Смотреть вакансии», затем «Показать роли»; второй ссылки на вакансии нет', async () => {
    server.campaign = async () => ({ roles: { value: ['Кладовщик'] } });
    await parse();

    expect(actions()).toEqual([
      ['Смотреть вакансии', '/app/vacancies'],
      ['Показать роли', '/app/career/roles'],
    ]);
    expect(text()).not.toContain('Открыть вакансии');
    expect(text()).toContain('Спросить ИИ-консультанта');
  });

  it('роли нет или она не прочиталась: прежние действия', async () => {
    await parse();
    expect(actions().map(([label]) => label)).toEqual(['Показать роли', 'Проверить опыт']);
    expect(text()).toContain('Открыть вакансии');

    view!.unmount();
    resetResumeImport();
    server.view = nothing;
    server.campaign = () => Promise.reject(new Error('нет связи'));
    await parse();
    expect(actions().map(([label]) => label)).toEqual(['Показать роли', 'Проверить опыт']);
  });

  it('пока роль читается, кнопок нет: главная не подменяется под пальцем', async () => {
    server.campaign = () => new Promise(() => undefined);
    await parse();
    expect(actions()).toEqual([]);
  });
});
