import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HhAutoApplyTask } from '../../../../../shared/autoApply';

const bridge = vi.hoisted(() => ({ invokeDesktopCommand: vi.fn() }));
const hhWindow = vi.hoisted(() => ({ ensureHhWindow: vi.fn() }));
const personWindow = vi.hoisted(() => ({ hideHhWindow: vi.fn() }));
vi.mock('../../../../services/desktop/desktopBridge', () => bridge);
vi.mock('./hhWindow', () => hhWindow);
vi.mock('./hhPersonWindow', () => personWindow);
vi.mock('./hhVpnScreen', () => ({ noteVpnOnScreen: vi.fn(async () => false) }));

const { sendHhTask } = await import('./hhAutoApplyTask');

const task: HhAutoApplyTask = {
  taskId: 't1', platform: 'hh', vacancyId: '101', resumeId: 'abc123', resumeTitle: 'CTO', letter: 'Письмо',
};
const request = { vacancyId: '101', resumeId: 'abc123', letter: 'Письмо', uniqueResumeTitle: 'CTO' };
const phases = () => bridge.invokeDesktopCommand.mock.calls.map(([, args]) => args.request.phase);

beforeEach(() => {
  vi.resetAllMocks();
  hhWindow.ensureHhWindow.mockResolvedValue('ready');
});

describe('B922: отклик hh.ru в два шага', () => {
  it('форма заполнена, сервер подтвердил — отправка нажимается один раз', async () => {
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'ready' }).mockResolvedValueOnce({ outcome: 'sent' });
    const asked: unknown[] = [];
    const maySend = vi.fn(async () => {
      asked.push(phases());
      return true;
    });

    expect(await sendHhTask(task, maySend)).toEqual({ outcome: 'sent' });
    // Сервер спрошен перед «Откликнуться» и ещё раз перед отправкой заполненной формы.
    expect(asked).toEqual([[], ['fill']]);
    expect(bridge.invokeDesktopCommand.mock.calls).toEqual([
      ['run_hh_apply', { request: { ...request, phase: 'fill' } }],
      ['run_hh_apply', { request: { ...request, phase: 'submit' } }],
    ]);
    // Второй шаг окно не открывает заново: заполненная форма уже в нём.
    expect(hhWindow.ensureHhWindow).toHaveBeenCalledOnce();
  });

  it.each([
    ['кандидат отозвал согласие', async () => false],
    ['сервер не ответил', async () => Promise.reject(new Error('сеть'))],
  ])('%s до первого нажатия: вакансия не открывается', async (_name, maySend) => {
    expect(await sendHhTask(task, maySend)).toEqual({ outcome: 'failed', failureCode: 'not_started' });
    expect(bridge.invokeDesktopCommand).not.toHaveBeenCalled();
  });

  it.each([
    ['кандидат отозвал согласие', async () => false],
    ['сервер не ответил', async () => Promise.reject(new Error('сеть'))],
  ])('%s, пока форма заполнялась: отправка не нажимается', async (_name, second) => {
    bridge.invokeDesktopCommand.mockResolvedValue({ outcome: 'ready' });
    const maySend = vi.fn<() => Promise<boolean>>(second).mockResolvedValueOnce(true);
    expect(await sendHhTask(task, maySend)).toEqual({ outcome: 'failed', failureCode: 'not_started' });
    expect(phases()).toEqual(['fill']);
  });

  it('hh.ru принял отклик сразу, без формы: он отправлен, но без письма', async () => {
    bridge.invokeDesktopCommand.mockResolvedValue({ outcome: 'sent' });
    const maySend = vi.fn(async () => true);
    expect(await sendHhTask(task, maySend)).toEqual({ outcome: 'sent', failureCode: 'sent_without_letter' });
    expect(maySend).toHaveBeenCalledOnce();
    expect(phases()).toEqual(['fill']);
  });

  it.each([{ outcome: 'questionnaire' }, { outcome: 'failed', failureCode: 'captcha' }])(
    'форма не заполнилась (%j): второго шага нет',
    async (report) => {
      bridge.invokeDesktopCommand.mockResolvedValue(report);
      const maySend = vi.fn(async () => true);
      expect(await sendHhTask(task, maySend)).toEqual(report);
      expect(maySend).toHaveBeenCalledOnce();
      expect(phases()).toEqual(['fill']);
    },
  );

  it('кандидат вышел из hh.ru: форма не открывается', async () => {
    hhWindow.ensureHhWindow.mockResolvedValue('signed_out');
    expect(await sendHhTask(task, async () => true)).toEqual({
      outcome: 'failed', failureCode: 'not_signed_in', submitted: false,
    });
    expect(bridge.invokeDesktopCommand).not.toHaveBeenCalled();
  });

  it('сбой второго шага уходит наверх: отклик мог уйти', async () => {
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'ready' }).mockRejectedValueOnce(new Error('Сбой'));
    await expect(sendHhTask(task, async () => true)).rejects.toThrow('Сбой');
  });
});
