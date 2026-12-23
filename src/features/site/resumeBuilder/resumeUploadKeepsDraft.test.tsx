// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import { EMPTY_BUILDER_RESUME, EMPTY_JOB, type BuilderResume } from '../../../../shared/resumeBuilder/model';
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

async function upload(
  container: HTMLElement,
  resume: BuilderResume,
  partial?: boolean,
): Promise<void> {
  // Что прочитано и годится ли оно решает `resumeFromText`; здесь проверяется страница.
  const usable =
    !partial &&
    (resume.jobs.some((job) => job.company) || resume.education.some((e) => e.school));
  vi.mocked(readResumeFile).mockResolvedValue({ resume, usable, partial });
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

  const halfRead: BuilderResume = {
    ...EMPTY_BUILDER_RESUME,
    fullName: 'Julia Becker',
    jobs: [{ ...EMPTY_JOB, bullets: ['Viele Jahre in der Buchhaltung.'] }],
    education: [{ school: 'Universität Hamburg', degree: 'BWL', year: '2017' }],
    skills: 'DATEV',
  };

  it('прочитанный наполовину файл без черновика заполняет форму', async () => {
    const page = await mountGerman();
    await upload(page, halfRead, true);
    const saved = readBuilderState()!.resume;
    expect(saved.jobs[0].bullets).toEqual(['Viele Jahre in der Buchhaltung.']);
    expect(saved.education[0].school).toBe('Universität Hamburg');
    expect(page.querySelector('.rb-notice')?.textContent).toMatch(/Berufserfahrung|Schritt/u);
  });

  it('прочитанный наполовину файл не трогает набранное, добавляет только пустое', async () => {
    const draft = { ...sampleBuilderResume('de'), skills: '' };
    writeBuilderState({ resume: draft, template: 'strict' });
    const page = await mountGerman();
    await upload(page, halfRead, true);
    const saved = readBuilderState()!.resume;
    expect(saved.jobs).toEqual(draft.jobs);
    expect(saved.education).toEqual(draft.education);
    expect(saved.fullName).toBe(draft.fullName);
    expect(saved.skills).toBe('DATEV');
  });

  it('набранное, пока файл читался, остаётся', async () => {
    writeBuilderState({ resume: { ...sampleBuilderResume('de'), skills: '' }, template: 'strict' });
    const page = await mountGerman();
    let finish: (read: Awaited<ReturnType<typeof readResumeFile>>) => void = () => {};
    vi.mocked(readResumeFile).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const input = page.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new File(['cv'], 'cv.pdf', { type: 'application/pdf' })],
    });
    await act(async () => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await vi.dynamicImportSettled();
    });
    const name = page.querySelector<HTMLInputElement>('.rb-field input')!;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => {
      setValue.call(name, 'Neuer Name');
      name.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => finish({ resume: halfRead, usable: false, partial: true }));
    expect(readBuilderState()!.resume.fullName).toBe('Neuer Name');
    expect(readBuilderState()!.resume.skills).toBe('DATEV');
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
