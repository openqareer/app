// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { StartScreen } from './StartScreen';

const profile = vi.hoisted(() => ({ draft: {} as object }));
const startResumeImport = vi.hoisted(() => vi.fn(async () => undefined));

// Ссылкам нужен корень кабинета, а проверяется только загрузка файла.
vi.mock('../shell/Link', () => ({ Link: () => null }));
vi.mock('../profile/ExperienceEditScreen', () => ({ freshDraft: async () => profile.draft }));
vi.mock('../profile/resumeImportStore', () => ({
  startResumeImport,
  resetResumeImport: vi.fn(),
  useResumeImport: () => ({ step: 'idle' }),
}));

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  startResumeImport.mockClear();
});

const draft = (extra: object = {}, candidate: object = {}) => ({
  candidate,
  experience: [],
  skills: [],
  education: [],
  ...extra,
});
const button = (name: string) =>
  [...document.querySelectorAll('button')].find((item) => item.textContent?.includes(name)) ?? null;

async function upload(profileDraft: object): Promise<File> {
  profile.draft = profileDraft;
  view = mount(<StartScreen onGoalSaved={vi.fn()} onFinish={vi.fn()} />);
  click(button('Пропустить'));
  const input = view.container.querySelector<HTMLInputElement>('input[type="file"]')!;
  const file = new File(['x'], 'resume.pdf', { type: 'application/pdf' });
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  return file;
}

describe('B809: загрузка файла поверх заполненного профиля', () => {
  it('спрашивает согласие и называет полную замену и фото', async () => {
    const file = await upload(draft({ skills: [{ id: 's' }] }, { photoMediaId: 'm1' }));
    expect(startResumeImport).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Резюме в профиле заменится целиком');
    expect(document.body.textContent).toContain('Фото профиля удалится');
    click(button('Заменить'));
    expect(startResumeImport).toHaveBeenCalledWith(file);
  });

  it('без фото о нём не пишет; «Отмена» ничего не загружает', async () => {
    await upload(draft({ experience: [{ id: 'e' }] }));
    expect(document.body.textContent).not.toContain('Фото профиля');
    click(button('Отмена'));
    expect(startResumeImport).not.toHaveBeenCalled();
  });

  it('пустой профиль загружается сразу', async () => {
    const file = await upload(draft());
    expect(startResumeImport).toHaveBeenCalledWith(file);
  });
});
