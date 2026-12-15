// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PROFILE_CHANGED } from './profileChanged';

const api = vi.hoisted(() => ({
  importCandidateResume: vi.fn(),
  getResumeRefinement: vi.fn(),
}));

vi.mock('../../resume/resumeApi', () => api);
vi.mock('../../workspace/readResumeFile', () => ({
  readResumeFile: async () => ({ text: 'текст', fileName: 'cv.pdf', source: 'pdf' }),
}));

import { readResumeImport, resetResumeImport, startResumeImport } from './resumeImportStore';

/**
 * B811: the model answered after «Резюме прочитано» (59 and 168 seconds on the owner's PDF). The
 * review screen listens for PROFILE_CHANGED and reloads itself; nothing is added to the screen.
 */
describe('B811: поздний ответ модели обновляет экран проверки сам', () => {
  const changed = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    resetResumeImport();
    api.importCandidateResume.mockResolvedValue({ refinement: 'pending', resume: { draft: null } });
    window.addEventListener(PROFILE_CHANGED, changed);
  });

  afterEach(() => {
    window.removeEventListener(PROFILE_CHANGED, changed);
    changed.mockReset();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('после «прочитано» ждёт ещё и перезагружает экран, когда модель ответила', async () => {
    let calls = 0;
    api.getResumeRefinement.mockImplementation(async () => ({ status: ++calls > 40 ? 'refined' : 'pending' }));
    const finished = startResumeImport(new File(['x'], 'cv.pdf'));
    await vi.advanceTimersByTimeAsync(140_000);
    await finished;
    expect(readResumeImport()).toEqual({ step: 'done' });
    const reloadsAtDone = changed.mock.calls.length;
    await vi.advanceTimersByTimeAsync(120_000);
    expect(changed.mock.calls.length).toBe(reloadsAtDone + 1);
  });

  it('модель, которая не ответила, экран не трогает', async () => {
    api.getResumeRefinement.mockResolvedValue({ status: 'kept' });
    const finished = startResumeImport(new File(['x'], 'cv.pdf'));
    await vi.advanceTimersByTimeAsync(10_000);
    await finished;
    const reloadsAtDone = changed.mock.calls.length;
    await vi.advanceTimersByTimeAsync(300_000);
    expect(changed.mock.calls.length).toBe(reloadsAtDone);
  });

  it('новый импорт отменяет ожидание старого', async () => {
    api.getResumeRefinement.mockResolvedValue({ status: 'pending' });
    const first = startResumeImport(new File(['x'], 'cv.pdf'));
    await vi.advanceTimersByTimeAsync(140_000);
    await first;
    resetResumeImport();
    api.getResumeRefinement.mockResolvedValue({ status: 'refined' });
    api.importCandidateResume.mockResolvedValue({ refinement: 'none', resume: { draft: null } });
    await startResumeImport(new File(['y'], 'cv2.pdf'));
    const reloads = changed.mock.calls.length;
    await vi.advanceTimersByTimeAsync(300_000);
    expect(changed.mock.calls.length).toBe(reloads);
  });
});
