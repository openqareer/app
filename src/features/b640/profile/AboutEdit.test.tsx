// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { AboutEdit } from './AboutEdit';

const api = vi.hoisted(() => ({ correctFact: vi.fn(), revertFactCorrection: vi.fn() }));
vi.mock('./factCorrectionApi', () => api);
const drafts = vi.hoisted(() => ({ saveResumeStudioDraft: vi.fn(), freshDraft: vi.fn() }));
vi.mock('../../resume/resumeApi', () => ({ saveResumeStudioDraft: drafts.saveResumeStudioDraft }));
vi.mock('./ExperienceEditScreen', () => ({ freshDraft: drafts.freshDraft }));

let view: Mounted | null = null;

afterEach(() => {
  view?.unmount();
  view = null;
  vi.clearAllMocks();
});

const flush = () =>
  act(async () => {
    for (let step = 0; step < 6; step += 1) await Promise.resolve();
  });

it('карандаш открывает правку, «Сохранить» пишет «О себе» одной правкой', async () => {
  api.correctFact.mockResolvedValue({ id: 'c1', changes: [{ after: 'Новый текст' }] });
  view = mount(<AboutEdit about="Старый текст" />);
  click(view.container.querySelector('button[aria-label="Изменить: О себе"]')!);
  const area = view.container.querySelector('textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(
      area,
      'Новый текст',
    );
    area.dispatchEvent(new Event('input', { bubbles: true }));
  });
  click([...view.container.querySelectorAll('button')].find((b) => b.textContent === 'Сохранить')!);
  await flush();
  expect(api.correctFact).toHaveBeenCalledWith({
    target: { kind: 'about' },
    before: 'Старый текст',
    after: 'Новый текст',
  });
  expect(view.container.querySelector('textarea')).toBeNull();
});

it('«Отменить» закрывает правку без записи', async () => {
  view = mount(<AboutEdit about="Текст" />);
  click(view.container.querySelector('button[aria-label="Изменить: О себе"]')!);
  click([...view.container.querySelectorAll('button')].find((b) => b.textContent === 'Отменить')!);
  await flush();
  expect(api.correctFact).not.toHaveBeenCalled();
  expect(view.container.textContent).toContain('Текст');
});

it('пустое «О себе» добавляется руками и уходит в профиль', async () => {
  drafts.freshDraft.mockResolvedValue({ candidate: { fullName: 'И' } });
  drafts.saveResumeStudioDraft.mockResolvedValue(undefined);
  view = mount(<AboutEdit />);
  expect(view.container.textContent).toContain('Не указано');
  click([...view.container.querySelectorAll('button')].find((b) => b.textContent === 'Добавить')!);
  const area = view.container.querySelector('textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(
      area,
      'Обо мне',
    );
    area.dispatchEvent(new Event('input', { bubbles: true }));
  });
  click([...view.container.querySelectorAll('button')].find((b) => b.textContent === 'Сохранить')!);
  await flush();
  expect(drafts.saveResumeStudioDraft).toHaveBeenCalledWith({
    candidate: { fullName: 'И', about: 'Обо мне' },
  });
  expect(api.correctFact).not.toHaveBeenCalled();
  expect(view.container.querySelector('textarea')).toBeNull();
});
