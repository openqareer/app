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
  approved: vi.fn(),
  unapproved: vi.fn(),
}));
vi.mock('../../vacancies/vacancyLetterApi', () => ({ readStoredLetter: api.stored }));
vi.mock('../../vacancies/vacancyLetterResumePreview', () => ({
  loadLetterResumePreview: api.load,
}));
vi.mock('../../site/resumeBuilder/resumeBuilderApi', () => ({
  saveFile: api.save,
}));
vi.mock('../apply/ats/atsFacts', () => ({ loadAtsResume: api.own }));
vi.mock('../apply/model/approvedResumeFileApi', () => ({
  downloadApprovedResume: api.approved,
  downloadUnapprovedResume: api.unapproved,
}));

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
  expect(api.unapproved).toHaveBeenCalledWith('v-1', { id: 'd' }, 'pdf');
});

it('после одобрения PDF — из того же снимка, что уйдёт с откликом', async () => {
  const resume = { kind: 'master', versionId: null, documentId: 'd1', snapshotAt: '' };
  api.stored.mockResolvedValue({ approval: { resume } });
  await press();
  expect(api.approved).toHaveBeenCalledWith('d1', 'pdf');
  expect(api.load).not.toHaveBeenCalled();
});

it('к отклику приложен свой файл: отдаём его, а не собираем из профиля', async () => {
  const resume = { kind: 'general', versionId: null, documentId: 'd1', snapshotAt: '' };
  api.stored.mockResolvedValue({ approval: { resume } });
  api.own.mockResolvedValue({ name: 'resume.pdf', type: 'application/pdf', base64: btoa('%PDF') });
  await press();
  expect(api.save).toHaveBeenCalledWith(expect.any(Blob), 'resume.pdf');
  expect(api.load).not.toHaveBeenCalled();
  expect(api.approved).not.toHaveBeenCalled();
});
