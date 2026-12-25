// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { click, mount, type Mounted } from '../kit/testDom';
import { ProjectsBlock } from './ProjectsBlock';

const api = vi.hoisted(() => ({
  saveResumeStudioDraft: vi.fn(),
  freshDraft: vi.fn(),
  show: vi.fn(),
}));
vi.mock('../../resume/resumeApi', () => ({ saveResumeStudioDraft: api.saveResumeStudioDraft }));
vi.mock('./ExperienceEditScreen', () => ({ freshDraft: api.freshDraft }));
vi.mock('../kit/Toast', () => ({ useToast: () => ({ show: api.show, hide: vi.fn() }) }));

const EMPTY = { candidate: {}, experience: [], education: [], languages: [] };
const DRAFT = {
  ...EMPTY,
  projects: [{ id: 'project-a1', name: 'Шлюз', employer: 'Банк' }],
} as unknown as ResumeDraft;

let view: Mounted;
beforeEach(() => {
  api.freshDraft.mockResolvedValue(DRAFT);
  api.saveResumeStudioDraft.mockResolvedValue(undefined);
});
afterEach(() => {
  view.unmount();
  vi.clearAllMocks();
});

const flush = () =>
  act(async () => {
    for (let step = 0; step < 8; step += 1) await Promise.resolve();
  });
const button = (text: string) =>
  [...view.container.querySelectorAll('button')].find((item) => item.textContent === text)!;

function type(selector: string, value: string): void {
  const field = view.container.querySelector<HTMLInputElement>(selector)!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

it('добавление: пустое имя не сохраняется, потом запись уходит в профиль', async () => {
  view = mount(<ProjectsBlock draft={DRAFT} list={false} />);
  click(button('Добавить проект'));
  click(view.container.querySelector('form button[type="submit"]'));
  await flush();
  expect(api.saveResumeStudioDraft).not.toHaveBeenCalled();
  expect(view.container.textContent).toContain('Назовите проект');
  type('#pr-name', 'Кошелёк');
  click(view.container.querySelector('form button[type="submit"]'));
  await flush();
  const saved = api.saveResumeStudioDraft.mock.calls[0]![0] as ResumeDraft;
  expect(saved.projects!.map((item) => item.name)).toEqual(['Шлюз', 'Кошелёк']);
  expect(view.container.querySelector('form')).toBeNull();
});

it('удаление убирает запись и предлагает «Отменить», который её возвращает', async () => {
  view = mount(<ProjectsBlock draft={DRAFT} list />);
  click(view.container.querySelector('button[aria-label="Изменить: Шлюз"]'));
  click(button('Удалить проект'));
  await flush();
  expect(api.saveResumeStudioDraft.mock.calls[0]![0].projects).toEqual([]);
  const toast = api.show.mock.calls[0]![0];
  api.freshDraft.mockResolvedValue({ ...EMPTY, projects: [] });
  await act(async () => toast.undo.onUndo());
  await flush();
  expect(api.saveResumeStudioDraft.mock.calls[1]![0].projects).toEqual(DRAFT.projects);
});

it('ошибка сети оставляет форму с введённым и повтором', async () => {
  api.saveResumeStudioDraft.mockRejectedValueOnce(new Error('net'));
  view = mount(<ProjectsBlock draft={DRAFT} list={false} />);
  click(view.container.querySelector('button[aria-label="Изменить: Шлюз"]'));
  type('#pr-name', 'Шлюз 2');
  click(view.container.querySelector('form button[type="submit"]'));
  await flush();
  expect(view.container.textContent).toContain('Проект не сохранился.');
  expect(view.container.querySelector<HTMLInputElement>('#pr-name')!.value).toBe('Шлюз 2');
  click(button('Повторить'));
  await flush();
  expect(api.saveResumeStudioDraft).toHaveBeenCalledTimes(2);
});

it('пустой раздел: «Не указано» и «Добавить проект»', () => {
  view = mount(<ProjectsBlock draft={{ ...EMPTY, projects: [] } as unknown as ResumeDraft} list />);
  expect(view.container.textContent).toContain('Не указано');
  expect(button('Добавить проект')).toBeTruthy();
});
