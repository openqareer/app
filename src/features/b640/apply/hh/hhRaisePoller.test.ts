import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const bridge = vi.hoisted(() => ({ invokeDesktopCommand: vi.fn(), isTauriEnvironment: vi.fn() }));
const api = vi.hoisted(() => ({ claimHhRaise: vi.fn(), sendHhRaiseResult: vi.fn() }));
vi.mock('../../../../services/desktop/desktopBridge', () => bridge);
vi.mock('../../platforms/hh/hhRaiseApi', () => api);
const hhWindow = vi.hoisted(() => ({ ensureHhWindow: vi.fn() }));
vi.mock('./hhWindow', () => hhWindow);
const journal = vi.hoisted(() => ({ logConnectorDiagnostic: vi.fn() }));
vi.mock('../../../connections/connectorSession', () => journal);

const guard = vi.hoisted(() => ({
  isRestartPlanned: vi.fn(() => false),
  finishBeforeRestart: <T,>(work: Promise<T>) => work,
}));
vi.mock('../../../../services/desktop/restartGuard', () => guard);

const { HH_RAISE_POLL_MS, requestHhRaiseStep, runHhRaiseOnce, startHhRaisePoller } = await import('./hhRaisePoller');
const task = { taskId: 't1', resumeId: 'abc123' };

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  bridge.isTauriEnvironment.mockReturnValue(true);
  hhWindow.ensureHhWindow.mockResolvedValue('ready');
  api.claimHhRaise.mockResolvedValue({ task: null });
  api.sendHhRaiseResult.mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

describe('B699: опрос поднятия резюме', () => {
  it('нет задания — команда не запускается', async () => {
    await runHhRaiseOnce();
    expect(bridge.invokeDesktopCommand).not.toHaveBeenCalled();
    expect(api.sendHhRaiseResult).not.toHaveBeenCalled();
  });

  it('B987: перезапуск ждёт — новое поднятие не берётся', async () => {
    guard.isRestartPlanned.mockReturnValueOnce(true);
    await runHhRaiseOnce();
    expect(api.claimHhRaise).not.toHaveBeenCalled();
    await runHhRaiseOnce();
    expect(api.claimHhRaise).toHaveBeenCalledTimes(1);
  });

  it('есть задание — команда с резюме и исход уходит на сервер', async () => {
    api.claimHhRaise.mockResolvedValue({ task });
    bridge.invokeDesktopCommand.mockResolvedValue({ outcome: 'captcha' });
    await runHhRaiseOnce();
    expect(bridge.invokeDesktopCommand).toHaveBeenCalledWith('run_hh_raise', { request: { resumeId: 'abc123' } });
    expect(api.sendHhRaiseResult).toHaveBeenCalledWith('t1', 'captcha', undefined);
  });

  it('сбой команды или чужой исход — error; занятое окно — без отправки', async () => {
    api.claimHhRaise.mockResolvedValue({ task });
    bridge.invokeDesktopCommand.mockRejectedValueOnce('session_window_missing');
    await runHhRaiseOnce();
    expect(api.sendHhRaiseResult).toHaveBeenLastCalledWith('t1', 'error', undefined);
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'weird' });
    await runHhRaiseOnce();
    expect(api.sendHhRaiseResult).toHaveBeenLastCalledWith('t1', 'error', undefined);
    api.sendHhRaiseResult.mockClear();
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'busy' });
    await runHhRaiseOnce();
    expect(api.sendHhRaiseResult).not.toHaveBeenCalled();
  });

  it('B868: шаг, не дошедший до страницы hh.ru, оставляет причину в журнале приложения', async () => {
    api.claimHhRaise.mockResolvedValue({ task });
    const logged = async () => {
      journal.logConnectorDiagnostic.mockClear();
      await runHhRaiseOnce();
      return journal.logConnectorDiagnostic.mock.calls;
    };
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'busy' });
    expect(await logged()).toEqual([['hh-raise', 'skipped', 'busy']]);
    hhWindow.ensureHhWindow.mockResolvedValueOnce('signed_out');
    expect(await logged()).toEqual([['hh-raise', 'failed', 'logged_out']]);
    hhWindow.ensureHhWindow.mockRejectedValueOnce(new Error('hh_window_not_opened'));
    expect(await logged()).toEqual([['hh-raise', 'failed', 'hh_window_not_opened']]);
    // Исход со страницы hh.ru пишет сама команда приложения.
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'ok' });
    expect(await logged()).toEqual([]);
  });

  it('B708: окна нет — открывается до команды; страница входа — logged_out, сбой окна — error', async () => {
    api.claimHhRaise.mockResolvedValue({ task });
    hhWindow.ensureHhWindow.mockResolvedValueOnce('signed_out');
    await runHhRaiseOnce();
    expect(api.sendHhRaiseResult).toHaveBeenLastCalledWith('t1', 'logged_out', undefined);
    hhWindow.ensureHhWindow.mockRejectedValueOnce(new Error('hh_window_not_opened'));
    await runHhRaiseOnce();
    expect(api.sendHhRaiseResult).toHaveBeenLastCalledWith('t1', 'error', undefined);
    expect(bridge.invokeDesktopCommand).not.toHaveBeenCalled();
  });

  it('«ещё рано»: время с кнопки уходит на сервер, негодное — нет', async () => {
    api.claimHhRaise.mockResolvedValue({ task });
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'too_early', availableAt: '20:55' });
    await runHhRaiseOnce();
    expect(api.sendHhRaiseResult).toHaveBeenLastCalledWith('t1', 'too_early', '20:55');
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'too_early', availableAt: '25:00' });
    await runHhRaiseOnce();
    expect(api.sendHhRaiseResult).toHaveBeenLastCalledWith('t1', 'too_early', undefined);
  });

  it('в браузере не запускается', () => {
    bridge.isTauriEnvironment.mockReturnValue(false);
    const stop = startHhRaisePoller();
    vi.advanceTimersByTime(HH_RAISE_POLL_MS * 3);
    expect(api.claimHhRaise).not.toHaveBeenCalled();
    stop();
  });

  it('в приложении спрашивает сразу и раз в 5 минут, пока не остановлен', async () => {
    const stop = startHhRaisePoller();
    await vi.advanceTimersByTimeAsync(0);
    expect(api.claimHhRaise).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(HH_RAISE_POLL_MS);
    expect(api.claimHhRaise).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(HH_RAISE_POLL_MS * 2);
    expect(api.claimHhRaise).toHaveBeenCalledTimes(2);
  });

  it('шаг по требованию: сразу, без наложения; просьба во время шага исполняется после него один раз', async () => {
    let release: (value: { task: null }) => void = () => undefined;
    api.claimHhRaise.mockReturnValueOnce(new Promise((resolve) => { release = resolve; }));
    const stop = startHhRaisePoller();
    requestHhRaiseStep();
    requestHhRaiseStep();
    await vi.advanceTimersByTimeAsync(HH_RAISE_POLL_MS);
    expect(api.claimHhRaise).toHaveBeenCalledTimes(1);
    release({ task: null });
    await vi.advanceTimersByTimeAsync(0);
    expect(api.claimHhRaise).toHaveBeenCalledTimes(2);
    requestHhRaiseStep();
    await vi.advanceTimersByTimeAsync(0);
    expect(api.claimHhRaise).toHaveBeenCalledTimes(3);
    stop();
  });

  it('шаг по требованию в браузере не запускается', () => {
    bridge.isTauriEnvironment.mockReturnValue(false);
    requestHhRaiseStep();
    expect(api.claimHhRaise).not.toHaveBeenCalled();
  });

  it('ошибка сервера не роняет опрос', async () => {
    api.claimHhRaise.mockRejectedValueOnce(new Error('offline'));
    const stop = startHhRaisePoller();
    await vi.advanceTimersByTimeAsync(HH_RAISE_POLL_MS);
    expect(api.claimHhRaise).toHaveBeenCalledTimes(2);
    stop();
  });
});

describe('B868: проверка VPN при поднятии', () => {
  it.each([
    ['команда приложения', () => bridge.invokeDesktopCommand.mockRejectedValue('hh_vpn_check')],
    ['окно hh.ru', () => hhWindow.ensureHhWindow.mockRejectedValue(new Error('hh_vpn_check'))],
  ])('%s сообщает о ней — уходит свой исход, а не «ошибка»', async (_from, fail) => {
    api.claimHhRaise.mockResolvedValue({ task });
    fail();
    await runHhRaiseOnce();
    expect(api.sendHhRaiseResult).toHaveBeenCalledWith('t1', 'vpn_check', undefined);
  });
});
