// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { ResumePdfButton } from './ResumePdfButton';

const api = vi.hoisted(() => ({
  stored: vi.fn(),
  own: vi.fn(),
  save: vi.fn(),
  load: vi.fn(),
  download: vi.fn(),
  sheet: vi.fn(() => ({ fullName: 'Олег' })),
}));
vi.mock('../../vacancies/vacancyLetterApi', () => ({ readStoredLetter: api.stored }));
vi.mock('../../vacancies/vacancyLetterResumePreview', () => ({
  loadLetterResumePreview: api.load,
}));
vi.mock('../../site/resumeBuilder/resumeBuilderApi', () => ({
  downloadResumeFile: api.download,
  saveFile: api.save,
}));
vi.mock('../apply/ats/atsFacts', () => ({ loadAtsResume: api.own }));
vi.mock('../apply/model/resumeSheet', () => ({ sheetFromDocument: api.sheet }));

let view: Mounted | null = null;

afterEach(() => {
  view?.unmount();
  view = null;
  vi.clearAllMocks();
});

async function press() {
  api.load.mockResolvedValue({ document: { id: 'd' } });
  view = mount(<ResumePdfButton vacancyId="v-1" />);
  expect(api.load).not.toHaveBeenCalled();
  click(view.container.querySelector('button'));
  await act(async () => {
    for (let step = 0; step < 8; step += 1) await Promise.resolve();
  });
}

it('собирает резюме под вакансию только по нажатию и отдаёт PDF', async () => {
  api.stored.mockResolvedValue({ approval: null });
  await press();
  expect(api.load).toHaveBeenCalledWith('v-1', null);
  expect(api.download).toHaveBeenCalledWith({ fullName: 'Олег' }, 'strict', 'pdf');
});

it('после одобрения PDF — из того же снимка, что уйдёт с откликом', async () => {
  const resume = { kind: 'master', versionId: null, documentId: 'd1', snapshotAt: '' };
  api.stored.mockResolvedValue({ approval: { resume } });
  await press();
  expect(api.load).toHaveBeenCalledWith('v-1', resume);
});

it('к отклику приложен свой файл: отдаём его, а не собираем из профиля', async () => {
  const resume = { kind: 'general', versionId: null, documentId: 'd1', snapshotAt: '' };
  api.stored.mockResolvedValue({ approval: { resume } });
  api.own.mockResolvedValue({ name: 'resume.pdf', type: 'application/pdf', base64: btoa('%PDF') });
  await press();
  expect(api.save).toHaveBeenCalledWith(expect.any(Blob), 'resume.pdf');
  expect(api.load).not.toHaveBeenCalled();
  expect(api.download).not.toHaveBeenCalled();
});
