import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HhAutoApplyTask } from '../../../../../shared/autoApply';

const bridge = vi.hoisted(() => ({ invokeDesktopCommand: vi.fn() }));
const session = vi.hoisted(() => ({
  inspectSessionPage: vi.fn(),
  readSessionPage: vi.fn(),
  logConnectorDiagnostic: vi.fn(),
}));
const api = vi.hoisted(() => ({ claimAutoApply: vi.fn(), mayAutoApply: vi.fn(), sendAutoApplyResult: vi.fn() }));
const hhWindow = vi.hoisted(() => ({ ensureHhWindow: vi.fn(), ensureSettledHhWindow: vi.fn() }));
const vpn = vi.hoisted(() => ({ noteHhFailure: vi.fn(), noteHhRead: vi.fn() }));
vi.mock('../../../../services/desktop/desktopBridge', () => bridge);
vi.mock('../../../connections/connectorSession', () => session);
vi.mock('../../../connections/hhVpn', () => vpn);
vi.mock('./hhWindow', () => hhWindow);
vi.mock('../data/autoApplyApi', () => api);
vi.mock('./hhPersonWindow', () => ({
  hideHhWindow: vi.fn(),
  openHhSignIn: vi.fn(),
  showHhCaptcha: vi.fn(),
  showHhResponse: vi.fn(),
  signInToHh: vi.fn(),
}));

const { sendHhTask } = await import('./hhAutoApplyTask');
const { runHhAutoApplyOnce } = await import('./hhAutoApplyPoller');
const { runHhApplyInSession } = await import('./hhDesktop');

const task: HhAutoApplyTask = {
  taskId: 't1', platform: 'hh', vacancyId: '101', resumeId: 'abc123', letter: 'Письмо',
};
const allowed = async () => true;
const vpnPage = { ready: true, url: 'https://hh.ru/vpncheeck?backurl=%2F', vpnCheck: true };
const notSent = { outcome: 'failed', failureCode: 'hh_vpn_check', submitted: false };

beforeEach(() => {
  vi.resetAllMocks();
  hhWindow.ensureHhWindow.mockResolvedValue('ready');
  session.inspectSessionPage.mockResolvedValue({ ready: true, url: 'https://hh.ru/vacancy/101' });
});

describe('B868: проверка VPN у hh.ru в автоотклике', () => {
  it('окно показывает проверку ещё до вакансии — не отправлено', async () => {
    hhWindow.ensureHhWindow.mockRejectedValue(new Error('hh_vpn_check'));

    await expect(sendHhTask(task, allowed)).resolves.toEqual(notSent);
    expect(bridge.invokeDesktopCommand).not.toHaveBeenCalled();
  });

  it('проверка при открытии вакансии — не отправлено, причина запоминается для экранов', async () => {
    bridge.invokeDesktopCommand.mockRejectedValue('hh_vpn_check');

    await expect(sendHhTask(task, allowed)).resolves.toEqual(notSent);
    expect(vpn.noteHhFailure).toHaveBeenCalledWith('hh_vpn_check');
  });

  it('проверка после нажатия «Отправить» — исход неизвестен', async () => {
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'ready' }).mockRejectedValueOnce('hh_vpn_check');

    await expect(sendHhTask(task, allowed)).resolves.toEqual({ outcome: 'failed', failureCode: 'no_confirmation' });
    expect(vpn.noteHhFailure).toHaveBeenCalledWith('hh_vpn_check');
  });

  it('проверка посреди заполнения, нажатий не было — не отправлено', async () => {
    bridge.invokeDesktopCommand.mockResolvedValue({ outcome: 'failed', failureCode: 'resume_not_found' });
    session.inspectSessionPage.mockResolvedValue(vpnPage);

    await expect(sendHhTask(task, allowed)).resolves.toEqual(notSent);
  });

  it('после «Откликнуться» без ответа исход прежний, причина названа', async () => {
    bridge.invokeDesktopCommand.mockResolvedValue({ outcome: 'failed', failureCode: 'popup_missing' });
    session.inspectSessionPage.mockResolvedValue(vpnPage);

    await expect(sendHhTask(task, allowed)).resolves.toEqual({ outcome: 'failed', failureCode: 'popup_missing' });
    expect(vpn.noteHhFailure).toHaveBeenCalledWith('hh_vpn_check');
  });

  it('окно на проверке перед «Отправить» — не отправлено и само не выдаётся снова', async () => {
    bridge.invokeDesktopCommand
      .mockResolvedValueOnce({ outcome: 'ready' })
      .mockResolvedValueOnce({ outcome: 'failed', failureCode: 'apply_running' });
    session.inspectSessionPage.mockResolvedValue(vpnPage);

    await expect(sendHhTask(task, allowed)).resolves.toEqual(notSent);
  });

  it('форма заполнилась — прежняя отметка о VPN снимается', async () => {
    bridge.invokeDesktopCommand.mockResolvedValueOnce({ outcome: 'ready' }).mockResolvedValueOnce({ outcome: 'sent' });

    await sendHhTask(task, allowed);

    expect(vpn.noteHhRead).toHaveBeenCalled();
  });

  it('другой сбой моста не подменяется и не теряется', async () => {
    bridge.invokeDesktopCommand.mockRejectedValue('hh_window_not_loaded: x');

    await expect(sendHhTask(task, allowed)).rejects.toBe('hh_window_not_loaded: x');
  });
});

describe('B868: сбой окна hh.ru не оставляет задание автоотклика висеть', () => {
  it.each([
    ['проверка VPN', 'hh_vpn_check', notSent],
    ['другой сбой моста', 'hh_window_not_loaded: x', { outcome: 'failed', failureCode: 'hh_window_not_loaded' }],
  ])('%s — сервер получает исход', async (_name, reason, expected) => {
    api.claimAutoApply.mockResolvedValue({ task, claimId: 'c1', nextCheckAt: null });
    api.mayAutoApply.mockResolvedValue(true);
    bridge.invokeDesktopCommand.mockRejectedValue(reason);
    const driver = { free: async () => true, send: sendHhTask, sendLinkedin: vi.fn(), sendSite: vi.fn(), reread: vi.fn(), check: vi.fn() };

    await runHhAutoApplyOnce(driver);

    expect(api.sendAutoApplyResult).toHaveBeenCalledWith('t1', { ...expected, claimId: 'c1' });
  });
});

describe('B868: проверка VPN посреди шагов отклика по нажатию', () => {
  const input = { vacancyId: '101', resumeId: 'abc123', letter: 'Письмо' };

  it('окно осталось на проверке — причина названа, исход остаётся прежним', async () => {
    bridge.invokeDesktopCommand.mockResolvedValue({ outcome: 'failed', failureCode: 'popup_missing' });
    session.inspectSessionPage.mockResolvedValue(vpnPage);

    await expect(runHhApplyInSession(input)).resolves.toEqual({ outcome: 'failed', failureCode: 'popup_missing' });
    expect(vpn.noteHhFailure).toHaveBeenCalledWith('hh_vpn_check');
  });

  it('обычная страница или нечитаемое окно причину не меняют', async () => {
    bridge.invokeDesktopCommand.mockResolvedValue({ outcome: 'failed', failureCode: 'popup_missing' });
    session.inspectSessionPage.mockResolvedValueOnce({ ready: true, url: 'https://hh.ru/vacancy/101' });
    await runHhApplyInSession(input);
    session.inspectSessionPage.mockRejectedValueOnce('eval_timeout');
    await runHhApplyInSession(input);

    expect(vpn.noteHhFailure).not.toHaveBeenCalled();
  });

  it('отправленный отклик окно не перечитывает', async () => {
    bridge.invokeDesktopCommand.mockResolvedValue({ outcome: 'sent' });

    await runHhApplyInSession(input);

    expect(session.inspectSessionPage).not.toHaveBeenCalled();
  });
});
