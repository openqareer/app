// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_BUILDER_RESUME } from '../../../../shared/resumeBuilder/model';
import { click, mount, type Mounted } from '../../b640/kit/testDom';
import { ResumeBuilderPage } from './ResumeBuilderPage';
import { writeBuilderState } from './resumeBuilderStorage';

const profile = vi.hoisted(() => ({ draft: null as object | null }));
const api = vi.hoisted(() => ({
  save: vi.fn(async () => undefined),
  download: vi.fn(async () => undefined),
}));

vi.mock('../../resume/resumeApi', async (original) => ({
  ...(await original<object>()),
  getResumeStudio: async () => ({ draft: profile.draft }),
}));
vi.mock('./resumeBuilderApi', async (original) => ({
  ...(await original<object>()),
  saveBuilderResumeToProfile: api.save,
  downloadResumeFile: api.download,
}));

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  window.localStorage.clear();
  api.save.mockClear();
  api.download.mockClear();
});

const filled = { experience: [{ id: 'a' }], skills: [], education: [] };
const button = (name: string) =>
  [...document.querySelectorAll('button')].find((item) => item.textContent?.includes(name)) ?? null;

async function returnFromSignIn(draft: object | null, resume = SAMPLE_BUILDER_RESUME) {
  profile.draft = draft;
  writeBuilderState({ resume, template: 'strict', pendingExport: 'pdf' });
  view = mount(<ResumeBuilderPage onNavigate={vi.fn()} signedIn />);
}

// React рисует изменения на выходе из act, поэтому ждём короткими шагами.
async function dialogShown() {
  for (let step = 0; step < 400 && !button('Дополнить профиль'); step += 1) {
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
  }
  expect(button('Дополнить профиль')).not.toBeNull();
}

describe('B809: конструктор резюме и заполненный профиль', () => {
  it('спрашивает до записи; «Дополнить профиль» записывает и скачивает файл', async () => {
    await returnFromSignIn(filled);
    await dialogShown();
    expect(api.save).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Дополнить профиль?');
    expect(document.body.textContent).toContain(
      'В профиле уже 1 место работы, оно останется. Из конструктора добавим новое и обновим совпавшее.',
    );
    expect(button('Дополнить профиль')?.className).not.toContain('is-danger');
    await act(async () => click(button('Дополнить профиль')));
    expect(api.save).toHaveBeenCalledTimes(1);
    expect(api.download).toHaveBeenCalledTimes(1);
  }, 30_000);

  it('убранное в конструкторе место в файл не возвращается', async () => {
    const [removed, ...jobs] = SAMPLE_BUILDER_RESUME.jobs;
    const resume = { ...SAMPLE_BUILDER_RESUME, jobs };
    await returnFromSignIn({ ...filled, experience: [{ id: 'a', employer: removed!.company }] }, resume);
    await dialogShown();
    await act(async () => click(button('Дополнить профиль')));
    const sent = api.download.mock.calls as unknown as readonly (readonly unknown[])[];
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContainEqual(resume);
  }, 30_000);

  it('«Отмена» не трогает профиль, файл всё равно скачивается', async () => {
    await returnFromSignIn(filled);
    await dialogShown();
    await act(async () => click(button('Отмена')));
    expect(api.save).not.toHaveBeenCalled();
    expect(api.download).toHaveBeenCalledTimes(1);
  }, 30_000);

  it('пустой профиль заполняется без вопроса', async () => {
    await returnFromSignIn(null);
    await act(async () => {
      await vi.waitFor(() => expect(api.download).toHaveBeenCalledTimes(1));
    });
    expect(api.save).toHaveBeenCalledTimes(1);
    expect(button('Дополнить профиль')).toBeNull();
  });
});
