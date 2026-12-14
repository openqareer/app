// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { ResumePdfButton } from './ResumePdfButton';

const api = vi.hoisted(() => ({
  load: vi.fn(),
  download: vi.fn(),
  sheet: vi.fn(() => ({ fullName: 'Олег' })),
}));
vi.mock('../../vacancies/vacancyLetterResumePreview', () => ({
  loadLetterResumePreview: api.load,
}));
vi.mock('../../site/resumeBuilder/resumeBuilderApi', () => ({ downloadResumeFile: api.download }));
vi.mock('../apply/model/resumeSheet', () => ({ sheetFromDocument: api.sheet }));

let view: Mounted | null = null;

afterEach(() => {
  view?.unmount();
  view = null;
  vi.clearAllMocks();
});

it('собирает резюме под вакансию только по нажатию и отдаёт PDF', async () => {
  api.load.mockResolvedValue({ document: { id: 'd' } });
  view = mount(<ResumePdfButton vacancyId="v-1" />);
  expect(api.load).not.toHaveBeenCalled();
  click(view.container.querySelector('button'));
  await act(async () => {
    for (let step = 0; step < 8; step += 1) await Promise.resolve();
  });
  expect(api.load).toHaveBeenCalledWith('v-1', null);
  expect(api.download).toHaveBeenCalledWith({ fullName: 'Олег' }, 'strict', 'pdf');
});
