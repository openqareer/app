// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HhAutoApplyTask, LinkedinAutoApplyTask, SiteAutoApplyTask } from '../../../../../shared/autoApply';
import { CoachApiError } from '../../../coach/apiClient';
import { RESTART_WAIT_MS, cancelRestart, prepareRestart, trackCommand } from '../../../../services/desktop/restartGuard';
import type { HhAutoApplyDriver } from './hhAutoApplyPoller';

const bridge = vi.hoisted(() => ({ invokeDesktopCommand: vi.fn(), isTauriEnvironment: vi.fn() }));
const api = vi.hoisted(() => ({ claimAutoApply: vi.fn(), mayAutoApply: vi.fn(), sendAutoApplyResult: vi.fn(), claimAutoCheck: vi.fn(), sendAutoCheck: vi.fn() }));
const journal = vi.hoisted(() => ({ logConnectorDiagnostic: vi.fn() }));
vi.mock('../../../../services/desktop/desktopBridge', () => bridge);
vi.mock('../data/autoApplyApi', () => api);
vi.mock('../../../connections/connectorSession', () => journal);

const {
  AUTO_APPLY_ERROR_MS,
  AUTO_APPLY_IDLE_MS,
  AUTO_APPLY_OFF_MS,
  AUTO_APPLY_PERMIT_MS,
  AUTO_APPLY_STEP_MS,
  runHhAutoApplyOnce,
  startHhAutoApplyPoller,
} = await import('./hhAutoApplyPoller');

const task: HhAutoApplyTask = {
  taskId: 't1', platform: 'hh', vacancyId: '101', resumeId: 'abc123', resumeTitle: 'CTO', letter: 'Письмо',
};
const NOW = new Date('2026-10-12T07:00:00.000Z');
const closed = () => new CoachApiError('Исход уже записан', 'auto_apply_task_closed', false);

const driver = (report: unknown = { outcome: 'sent' }, free = true) => ({
  free: vi.fn(async () => free),
  send: vi.fn<HhAutoApplyDriver['send']>(async (): Promise<never> => {
    if (report instanceof Error) throw report;
    return report as never;
  }),
  sendLinkedin: vi.fn<HhAutoApplyDriver['sendLinkedin']>(async () => ({ outcome: 'sent' })),
  sendSite: vi.fn<HhAutoApplyDriver['sendSite']>(async () => ({ outcome: 'sent' })),
  reread: vi.fn<HhAutoApplyDriver['reread']>(async () => true),
  check: vi.fn<HhAutoApplyDriver['check']>(async () => ({ seen: 'sent' })),
});

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  bridge.isTauriEnvironment.mockReturnValue(true);
  api.claimAutoApply.mockResolvedValue({ task: null, nextCheckAt: null });
  api.sendAutoApplyResult.mockResolvedValue(undefined);
  api.claimAutoCheck.mockResolvedValue(null);
  api.sendAutoCheck.mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

describe('B922: автоотклик в окне hh.ru', () => {
  it('нет задания — окно не трогаем, спрашиваем по сроку сервера', async () => {
    const window = driver();
    expect(await runHhAutoApplyOnce(window)).toBe(AUTO_APPLY_IDLE_MS);
    api.claimAutoApply.mockResolvedValue({ task: null, nextCheckAt: '2026-10-12T07:04:00.000Z' });
    expect(await runHhAutoApplyOnce(window)).toBe(4 * 60_000);
    api.claimAutoApply.mockResolvedValue({ task: null, nextCheckAt: '2026-10-12T06:00:00.000Z' });
    expect(await runHhAutoApplyOnce(window)).toBe(AUTO_APPLY_STEP_MS);
    api.claimAutoApply.mockResolvedValue({ task: null, nextCheckAt: '2026-10-13T07:00:00.000Z' });
    expect(await runHhAutoApplyOnce(window)).toBe(AUTO_APPLY_IDLE_MS);
    expect(window.send).not.toHaveBeenCalled();
  });

  it('отправлять нечего — проверяет неясный отклик и ничего не отправляет', async () => {
    const check = { taskId: 't9', platform: 'hh', postingId: '101', checkId: 'c9' };
    api.claimAutoCheck.mockResolvedValue(check);
    const window = driver();
    window.check.mockResolvedValueOnce({ seen: 'not_sent' }).mockRejectedValueOnce(new Error('сбой'));
    expect(await runHhAutoApplyOnce(window)).toBe(AUTO_APPLY_STEP_MS);
    expect(api.sendAutoCheck).toHaveBeenLastCalledWith('t9', { seen: 'not_sent', checkId: 'c9' });
    await runHhAutoApplyOnce(window);
    expect(api.sendAutoCheck).toHaveBeenLastCalledWith('t9', { seen: 'unclear', failureCode: 'look_failed', checkId: 'c9' });
    for (const send of [window.send, window.sendLinkedin, window.sendSite]) expect(send).not.toHaveBeenCalled();
  });

  it('B987: перезапуск ждёт зависшую команду — новый отклик не берётся, после предела берётся', async () => {
    void trackCommand('run_hh_raise', new Promise(() => undefined));
    const restarted = prepareRestart(false).catch((error: Error) => error.message);
    await runHhAutoApplyOnce(driver());
    expect(api.claimAutoApply).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(RESTART_WAIT_MS + 1_000);
    expect(await restarted).toBe('restart_wait_limit');
    cancelRestart();
    await runHhAutoApplyOnce(driver());
    expect(api.claimAutoApply).toHaveBeenCalledTimes(1);
  });

  it('B982: резюме прочитано давно — читает его и спрашивает снова; не прочиталось — ждёт обычный срок', async () => {
    const staleHhResume = { id: 'abc123', title: 'CTO' };
    api.claimAutoApply.mockResolvedValue({ task: null, nextCheckAt: null, staleHhResume });
    const window = driver();
    expect(await runHhAutoApplyOnce(window)).toBe(AUTO_APPLY_STEP_MS);
    expect(window.reread).toHaveBeenCalledWith(staleHhResume);
    window.reread.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('сбой'));
    expect(await runHhAutoApplyOnce(window)).toBe(AUTO_APPLY_IDLE_MS);
    expect(await runHhAutoApplyOnce(window)).toBe(AUTO_APPLY_IDLE_MS);
    expect(window.send).not.toHaveBeenCalled();
  });

  it('есть что отправить — проверка ждёт', async () => {
    api.claimAutoApply.mockResolvedValue({ task, nextCheckAt: null });
    await runHhAutoApplyOnce(driver());
    expect(api.claimAutoCheck).not.toHaveBeenCalled();
  });

  it('окно занято — задание у сервера не берём', async () => {
    expect(await runHhAutoApplyOnce(driver(undefined, false))).toBe(AUTO_APPLY_STEP_MS);
    expect(api.claimAutoApply).not.toHaveBeenCalled();
  });

  it('задание отправляется один раз, исход уходит на сервер', async () => {
    api.claimAutoApply.mockResolvedValue({ task, nextCheckAt: null });
    const window = driver();
    expect(await runHhAutoApplyOnce(window)).toBe(AUTO_APPLY_STEP_MS);
    expect(window.send).toHaveBeenCalledTimes(1);
    expect(window.send).toHaveBeenCalledWith(task, expect.any(Function));
    expect(api.sendAutoApplyResult).toHaveBeenCalledWith('t1', { outcome: 'sent' });
    expect(localStorage).toHaveLength(0);
    // Без номера выдачи спросить сервер нечем: отправку не нажимаем.
    expect(await window.send.mock.calls[0]![1]()).toBe(false);
  });

  it.each([
    [{ outcome: 'failed', failureCode: 'captcha' }, { outcome: 'failed', failureCode: 'captcha' }],
    [{ outcome: 'sent', failureCode: 'sent_without_letter' }, { outcome: 'sent', failureCode: 'sent_without_letter' }],
    [
      { outcome: 'failed', failureCode: 'not_signed_in', submitted: false },
      { outcome: 'failed', failureCode: 'not_signed_in', submitted: false },
    ],
    [{ outcome: 'failed', failureCode: null }, { outcome: 'failed', failureCode: 'no_confirmation' }],
    [{ outcome: 'странно' }, { outcome: 'failed', failureCode: 'no_confirmation' }],
    [undefined, { outcome: 'failed', failureCode: 'no_confirmation' }],
    [new Error('hh_window_not_loaded: страница'), { outcome: 'failed', failureCode: 'hh_window_not_loaded' }],
    [new Error('Сбой'), { outcome: 'failed', failureCode: 'desktop_failed' }],
  ])('исход %j записывается как %j', async (report, expected) => {
    api.claimAutoApply.mockResolvedValue({ task, nextCheckAt: null });
    await runHhAutoApplyOnce({ ...driver(report instanceof Error ? report : report ?? null) });
    expect(api.sendAutoApplyResult).toHaveBeenCalledWith('t1', expected);
  });

  it('перед отправкой hh.ru спрашивает сервер об этой же выдаче', async () => {
    const claimId = NOW.toISOString();
    api.claimAutoApply.mockResolvedValue({ task, claimId, nextCheckAt: null });
    api.mayAutoApply.mockResolvedValue(true);
    const window = driver();
    await runHhAutoApplyOnce(window);
    expect(await window.send.mock.calls[0]![1]()).toBe(true);
    expect(api.mayAutoApply).toHaveBeenCalledWith('t1', claimId);
  });

  it('Mac уснул, пока сервер отвечал: старое разрешение отправку не нажимает', async () => {
    api.claimAutoApply.mockResolvedValue({ task, claimId: NOW.toISOString(), nextCheckAt: null });
    api.mayAutoApply.mockImplementation(async () => {
      vi.setSystemTime(NOW.getTime() + AUTO_APPLY_PERMIT_MS);
      return true;
    });
    const window = driver();
    await runHhAutoApplyOnce(window);
    expect(await window.send.mock.calls[0]![1]()).toBe(false);
  });

  it('называет серверу свои площадки, задание LinkedIn отправляет в окне LinkedIn', async () => {
    const linkedin: LinkedinAutoApplyTask = {
      taskId: 't2', platform: 'linkedin', vacancyId: 'cluster-1', jobId: '42',
      resume: { kind: 'targeted', versionId: 'v1', documentId: 'd1', snapshotAt: NOW.toISOString() },
    };
    const claimId = NOW.toISOString();
    api.claimAutoApply.mockResolvedValue({ task: linkedin, claimId, nextCheckAt: null });
    const window = driver();
    await runHhAutoApplyOnce(window);
    expect(api.claimAutoApply).toHaveBeenCalledWith(['hh', 'linkedin', 'site']);
    expect(window.sendLinkedin).toHaveBeenCalledWith(linkedin, expect.any(Function));
    expect(window.send).not.toHaveBeenCalled();
    expect(api.sendAutoApplyResult).toHaveBeenCalledWith('t2', { outcome: 'sent', claimId });
    api.mayAutoApply.mockResolvedValue(true);
    expect(await window.sendLinkedin.mock.calls[0]![1]()).toBe(true);
    expect(api.mayAutoApply).toHaveBeenCalledWith('t2', claimId);

    window.sendLinkedin.mockRejectedValueOnce(new Error('сбой'));
    await runHhAutoApplyOnce(window);
    expect(api.sendAutoApplyResult).toHaveBeenLastCalledWith('t2', { outcome: 'failed', failureCode: 'no_confirmation', claimId });
  });

  it('задание формы работодателя отправляет в окне форм; её сбой — неизвестный исход', async () => {
    const site: SiteAutoApplyTask = {
      taskId: 't3', platform: 'site', vacancyId: 'cluster-1', applicationId: 'card-1',
      url: 'https://jobs.lever.co/acme/1/apply', company: 'Acme', letter: 'Письмо',
      resume: { kind: 'targeted', versionId: 'v1', documentId: 'd1', snapshotAt: NOW.toISOString() },
    };
    const claimId = NOW.toISOString();
    api.claimAutoApply.mockResolvedValue({ task: site, claimId, nextCheckAt: null });
    const window = driver();
    await runHhAutoApplyOnce(window);
    expect(window.sendSite).toHaveBeenCalledWith(site, expect.any(Function));
    expect(window.send).not.toHaveBeenCalled();
    expect(window.sendLinkedin).not.toHaveBeenCalled();
    expect(api.sendAutoApplyResult).toHaveBeenCalledWith('t3', { outcome: 'sent', claimId });

    window.sendSite.mockRejectedValueOnce(new Error('сбой'));
    await runHhAutoApplyOnce(window);
    expect(api.sendAutoApplyResult).toHaveBeenLastCalledWith('t3', { outcome: 'failed', failureCode: 'no_confirmation', claimId });
  });

  it('сервер не ответил на исход: второй раз не отправляем, исход досылается до нового задания', async () => {
    api.claimAutoApply.mockResolvedValue({ task, nextCheckAt: null });
    api.sendAutoApplyResult.mockRejectedValue(new TypeError('network'));
    const window = driver();
    await expect(runHhAutoApplyOnce(window)).rejects.toThrow('network');
    // Приложение перезапустили, сервер всё ещё молчит.
    await expect(runHhAutoApplyOnce(window)).rejects.toThrow('network');
    expect(window.send).toHaveBeenCalledTimes(1);
    expect(api.claimAutoApply).toHaveBeenCalledTimes(1);

    api.sendAutoApplyResult.mockResolvedValue(undefined);
    api.claimAutoApply.mockResolvedValue({ task: null, nextCheckAt: null });
    await runHhAutoApplyOnce(window);
    expect(api.sendAutoApplyResult).toHaveBeenLastCalledWith('t1', { outcome: 'sent' });
    expect(api.claimAutoApply).toHaveBeenCalledTimes(2);
    expect(localStorage).toHaveLength(0);
  });

  it('задание уже закрыто сервером — запись убирается, работа идёт дальше', async () => {
    api.claimAutoApply.mockResolvedValue({ task, nextCheckAt: null });
    api.sendAutoApplyResult.mockRejectedValue(closed());
    expect(await runHhAutoApplyOnce(driver())).toBe(AUTO_APPLY_STEP_MS);
    expect(localStorage).toHaveLength(0);
  });

  it('сервер не принимает исход — запись не держит очередь вечно', async () => {
    api.claimAutoApply.mockResolvedValue({ task, nextCheckAt: null });
    api.sendAutoApplyResult.mockRejectedValue(new CoachApiError('нет', 'invalid_auto_apply_result', false));
    expect(await runHhAutoApplyOnce(driver())).toBe(AUTO_APPLY_STEP_MS);
    expect(localStorage).toHaveLength(0);
  });

  it('автоотклики кандидату не включены — спрашиваем редко', async () => {
    api.claimAutoApply.mockRejectedValue(new CoachApiError('нет', 'route_not_found', false));
    expect(await runHhAutoApplyOnce(driver())).toBe(AUTO_APPLY_OFF_MS);
  });

  it('в браузере не запускается; в приложении шаги идут друг за другом и останавливаются', async () => {
    bridge.isTauriEnvironment.mockReturnValue(false);
    startHhAutoApplyPoller(driver())();
    await vi.advanceTimersByTimeAsync(AUTO_APPLY_IDLE_MS * 2);
    expect(api.claimAutoApply).not.toHaveBeenCalled();

    bridge.isTauriEnvironment.mockReturnValue(true);
    const stop = startHhAutoApplyPoller(driver());
    await vi.advanceTimersByTimeAsync(AUTO_APPLY_STEP_MS);
    expect(api.claimAutoApply).toHaveBeenCalledTimes(1);
    api.claimAutoApply.mockRejectedValue(new TypeError('network'));
    await vi.advanceTimersByTimeAsync(AUTO_APPLY_IDLE_MS);
    expect(api.claimAutoApply).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(AUTO_APPLY_ERROR_MS);
    expect(api.claimAutoApply).toHaveBeenCalledTimes(3);
    stop();
    await vi.advanceTimersByTimeAsync(AUTO_APPLY_IDLE_MS * 3);
    expect(api.claimAutoApply).toHaveBeenCalledTimes(3);
  });
});
