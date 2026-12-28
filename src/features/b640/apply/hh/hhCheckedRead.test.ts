import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ invokeDesktopCommand: vi.fn(), readHhResumeContent: vi.fn(), saveHhReading: vi.fn() }));
vi.mock('../../../../services/desktop/desktopBridge', () => ({ invokeDesktopCommand: mocks.invokeDesktopCommand }));
vi.mock('./hhDesktop', () => ({
  readHhResumeContent: mocks.readHhResumeContent,
  summaryOf: ({ id, title }: { id: string; title: string }) => ({ id, title }),
}));
vi.mock('./hhSessionApi', () => ({ saveHhReading: mocks.saveHhReading }));

const { readResumeForAutoApply, rereadForAutoApply, saveWithVisibility } = await import('./hhCheckedRead');

const item = { id: 'r1', title: 'CTO', url: 'https://hh.ru/resume/r1' };
const content = { id: 'r1', title: 'CTO', text: 'Текст' };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.readHhResumeContent.mockResolvedValue(content);
  mocks.invokeDesktopCommand.mockResolvedValue('hidden');
  mocks.saveHhReading.mockResolvedValue([]);
});

describe('B982: чтение резюме для автооткликов', () => {
  it('текст и видимость уходят на сервер вместе; из окна — со списком, перед откликом — без него', async () => {
    await readResumeForAutoApply(item, [item]);
    expect(mocks.invokeDesktopCommand).toHaveBeenCalledWith('read_hh_resume_visibility', { resumeId: 'r1' });
    expect(mocks.saveHhReading).toHaveBeenCalledWith({ resume: content, visibility: 'hidden', resumes: [{ id: 'r1', title: 'CTO' }] });
    expect(await rereadForAutoApply({ id: 'r1', title: 'CTO' })).toBe(true);
    expect(mocks.readHhResumeContent).toHaveBeenLastCalledWith(item);
    expect(mocks.saveHhReading).toHaveBeenLastCalledWith({ resume: content, visibility: 'hidden' });
  });

  it.each([
    ['текст', () => mocks.readHhResumeContent.mockRejectedValue(new Error('hh_resume_not_read'))],
    ['видимость', () => mocks.invokeDesktopCommand.mockRejectedValue(new Error('editor_missing'))],
    ['видимость: ответ незнакомый', () => mocks.invokeDesktopCommand.mockResolvedValue('waiting')],
  ])('не прочиталось — %s: сервер не получает ничего', async (_name, fail) => {
    fail();
    await expect(readResumeForAutoApply(item)).rejects.toThrow();
    expect(await rereadForAutoApply(item)).toBe(false);
    expect(mocks.saveHhReading).not.toHaveBeenCalled();
  });
});

describe('B982: видимость выбранного для ручного отклика', () => {
  it('сохраняется с уже прочитанным текстом: страница резюме второй раз не открывается', async () => {
    mocks.readHhResumeContent.mockClear();
    expect(await saveWithVisibility(content)).toBe(true);
    expect(mocks.saveHhReading).toHaveBeenLastCalledWith({ resume: content, visibility: 'hidden' });
    expect(mocks.readHhResumeContent).not.toHaveBeenCalled();
  });

  it('прежняя сборка приложения без этой команды: отклик не ломается', async () => {
    mocks.saveHhReading.mockClear();
    mocks.invokeDesktopCommand.mockRejectedValue(new Error('command not found'));
    expect(await saveWithVisibility(content)).toBe(false);
    expect(mocks.saveHhReading).not.toHaveBeenCalled();
  });
});
