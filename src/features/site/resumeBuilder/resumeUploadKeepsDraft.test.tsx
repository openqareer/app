// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import { EMPTY_BUILDER_RESUME, type BuilderResume } from '../../../../shared/resumeBuilder/model';
import { sampleBuilderResume } from '../../../../shared/resumeBuilder/samples';
import { DICTIONARIES } from '../../i18n/dictionaries';
import { ResumeBuilderPage } from './ResumeBuilderPage';
import { readResumeFile } from './resumeFromFile';
import { readBuilderState, writeBuilderState } from './resumeBuilderStorage';

vi.mock('./resumeFromFile', () => ({ readResumeFile: vi.fn() }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  window.localStorage.clear();
  setTranslatorSource(null);
});

async function mountGerman(): Promise<HTMLDivElement> {
  const { messages } = await DICTIONARIES.de();
  const translator = createTranslator('de', messages);
  setTranslatorSource(() => translator);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => root!.render(<ResumeBuilderPage onNavigate={() => {}} />));
  return host;
}

async function upload(container: HTMLElement, resume: BuilderResume): Promise<void> {
  // Что прочитано и годится ли оно решает `resumeFromText`; здесь проверяется страница.
  const usable = resume.jobs.some((job) => job.company) || resume.education.some((e) => e.school);
  vi.mocked(readResumeFile).mockResolvedValue({ resume, usable });
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, 'files', {
    configurable: true,
    value: [new File(['cv'], 'cv.pdf', { type: 'application/pdf' })],
  });
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.dynamicImportSettled();
  });
}

describe('B919: конструктор резюме на языке страницы', () => {
  it('файл без опыта и учёбы не стирает черновик', async () => {
    const draft = sampleBuilderResume('de');
    writeBuilderState({ resume: draft, template: 'strict' });
    const page = await mountGerman();
    await upload(page, { ...EMPTY_BUILDER_RESUME, fullName: 'Julia Becker' });
    expect(readBuilderState()?.resume.jobs[0].company).toBe(draft.jobs[0].company);
    expect(page.querySelector('.sheet')?.textContent).toContain(draft.jobs[0].company);
  });

  it('после английской страницы бумага снова A4, заголовки по языку страницы', async () => {
    writeBuilderState({
      resume: { ...sampleBuilderResume('en'), fullName: 'Julia Becker' },
      template: 'strict',
      pendingExport: 'pdf',
    });
    await mountGerman();
    expect(readBuilderState()?.resume).toMatchObject({
      lang: 'de',
      paper: 'a4',
      fullName: 'Julia Becker',
    });
  });
});
