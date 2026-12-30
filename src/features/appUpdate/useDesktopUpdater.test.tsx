// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const bridge = vi.hoisted(() => ({
  checkForUpdate: vi.fn(),
  downloadAndInstall: vi.fn(),
  relaunch: vi.fn(),
  logUpdate: vi.fn(),
}));

vi.mock('./appUpdateBridge', async (original) => ({
  ...(await original<typeof import('./appUpdateBridge')>()),
  ...bridge,
}));

import {
  RESTART_WAIT_MS,
  cancelRestart,
  finishBeforeRestart,
  isRestartPlanned,
  trackCommand,
  watchEditedText,
} from '../../services/desktop/restartGuard';
import { SignatureVerificationError } from './appUpdateBridge';
import {
  UPDATE_CHECK_DELAY_MS,
  UPDATE_CHECK_INTERVAL_MS,
  createDesktopUpdater,
  useDesktopUpdater,
} from './useDesktopUpdater';

let stops: ReadonlyArray<() => void> = [];
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  for (const stop of stops) stop();
  stops = [];
  vi.useRealTimers();
  vi.clearAllMocks();
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function launched(autoInstall = false) {
  const result = { current: null as unknown as ReturnType<typeof useDesktopUpdater> };
  const updater = createDesktopUpdater();
  updater.setAutoInstall(autoInstall);
  stops = [...stops, updater.start()];
  function Probe() {
    result.current = useDesktopUpdater(updater);
    return null;
  }
  await act(async () => createRoot(document.createElement('div')).render(<Probe />));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(UPDATE_CHECK_DELAY_MS);
  });
  return { result };
}

type Shown = Awaited<ReturnType<typeof launched>>['result'];
const restart = (result: Shown, ms = 1_000) =>
  act(async () => {
    result.current.actions.onRestart();
    await vi.advanceTimersByTimeAsync(ms);
  });

async function ready() {
  bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
  bridge.downloadAndInstall.mockResolvedValue({ status: 'installed' });
  bridge.relaunch.mockResolvedValue({ status: 'relaunching' });
  return launched(true);
}

describe('B987: «Перезапустить»', () => {
  afterEach(() => {
    cancelRestart();
    document.body.replaceChildren();
  });

  it('во время отправки отклика ждёт её конца и записи исхода', async () => {
    const { result } = await ready();
    let sent: () => void = () => undefined;
    const outcome = vi.fn();
    void finishBeforeRestart(new Promise<void>((resolve) => (sent = resolve)).then(outcome));
    await restart(result, 60_000);
    expect(result.current.status.state).toBe('busy_sending');
    expect(isRestartPlanned()).toBe(true);
    expect(bridge.relaunch).not.toHaveBeenCalled();
    sent();
    await act(async () => void (await vi.advanceTimersByTimeAsync(1_000)));
    expect(outcome).toHaveBeenCalledTimes(1);
    expect(bridge.relaunch).toHaveBeenCalledTimes(1);
  });

  it('с несохранённым текстом не перезапускает, второе нажатие перезапускает', async () => {
    const stop = watchEditedText();
    const { result } = await ready();
    const field = document.body.appendChild(document.createElement('textarea'));
    field.value = 'Правка резюме';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await restart(result);
    expect(bridge.relaunch).not.toHaveBeenCalled();
    expect(result.current.status).toMatchObject({ state: 'ready', errorMessage: 'Есть несохранённый текст', isTextUnsaved: true });
    expect(isRestartPlanned()).toBe(false);
    await restart(result);
    expect(bridge.relaunch).toHaveBeenCalledTimes(1);
    stop();
  });

  it('команда зависла: через 10 минут перезапуск отменён, фоновые отправки идут, второе нажатие перезапускает', async () => {
    const { result } = await ready();
    void trackCommand('ats_form_submit', new Promise(() => undefined));
    await restart(result, RESTART_WAIT_MS - 1_000);
    expect(result.current.status.state).toBe('busy_sending');
    expect(isRestartPlanned()).toBe(true);
    await act(async () => void (await vi.advanceTimersByTimeAsync(2_000)));
    expect(result.current.status).toMatchObject({ state: 'ready', errorMessage: 'Перезапустить не получилось' });
    expect(isRestartPlanned()).toBe(false);
    expect(bridge.relaunch).not.toHaveBeenCalled();
    await restart(result);
    expect(bridge.relaunch).toHaveBeenCalledTimes(1);
  });

  it('не вышло: говорит об этом, и кнопка работает снова', async () => {
    const { result } = await ready();
    bridge.relaunch.mockRejectedValueOnce(new Error('install failed'));
    await restart(result);
    expect(result.current.status).toMatchObject({ state: 'ready', errorMessage: 'Перезапустить не получилось' });
    expect(isRestartPlanned()).toBe(false);
    await restart(result);
    expect(bridge.relaunch).toHaveBeenCalledTimes(2);
  });

  it('загрузка сорвалась сама: сбой виден, «Повторить» ищет версию снова', async () => {
    const { result } = await ready();
    expect(result.current.status.state).toBe('ready');
    const updater = createDesktopUpdater();
    bridge.downloadAndInstall.mockRejectedValue(new Error('network'));
    updater.setAutoInstall(true);
    const stop = updater.start();
    await vi.advanceTimersByTimeAsync(UPDATE_CHECK_DELAY_MS);
    expect(updater.getStatus().state).toBe('error');
    bridge.downloadAndInstall.mockResolvedValue({ status: 'installed' });
    bridge.checkForUpdate.mockClear();
    updater.actions.onRetryNow();
    await vi.advanceTimersByTimeAsync(0);
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(1);
    expect(updater.getStatus().state).toBe('ready');
    stop();
  });
});

describe('useDesktopUpdater', () => {
  it('B771: a check says what it found — latest, available or failed', async () => {
    const updater = createDesktopUpdater();
    bridge.checkForUpdate.mockResolvedValueOnce({ status: 'up_to_date' });
    await expect(updater.check()).resolves.toBe('latest');
    bridge.checkForUpdate.mockRejectedValueOnce(new Error('offline'));
    await expect(updater.check()).resolves.toBe('failed');
    expect(updater.getStatus().state).toBe('idle');
    bridge.checkForUpdate.mockResolvedValueOnce({ status: 'available', version: '1.1.196', currentVersion: '1.1.195' });
    await expect(updater.check()).resolves.toBe('available');
    await expect(updater.check()).resolves.toBe('busy');
  });

  it('stays idle when the installation is current', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'up_to_date' });
    const { result } = await launched();
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(1);
    expect(result.current.status.state).toBe('idle');
  });

  it('offers a found update, installs it with progress and relaunches', async () => {
    bridge.checkForUpdate.mockResolvedValue({
      status: 'available', version: '1.0.2', currentVersion: '1.0.1', notes: 'Исправления',
    });
    bridge.downloadAndInstall.mockImplementation(async (onProgress: (p: unknown) => void) => {
      onProgress({ downloadedBytes: 1024 * 1024, totalBytes: 2 * 1024 * 1024, progressPercent: 50 });
      return { status: 'installed' };
    });
    const { result } = await launched();
    expect(result.current.status.state).toBe('available');
    expect(result.current.status.info).toMatchObject({ version: '1.0.2', currentVersion: '1.0.1' });
    await act(async () => result.current.actions.onInstall());
    expect(result.current.status).toMatchObject({ state: 'ready', modal: 'none' });
    expect(result.current.status.info.progressPercent).toBe(50);
    await restart(result);
    expect(bridge.relaunch).toHaveBeenCalledTimes(1);
  });

  it('reports a failed signature and never relaunches', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
    bridge.downloadAndInstall.mockRejectedValue(new SignatureVerificationError());
    const { result } = await launched();
    await act(async () => result.current.actions.onInstall());
    expect(result.current.status).toMatchObject({ state: 'error', modal: 'none' });
    expect(result.current.status.errorMessage).toMatch(/Подпись/u);
    expect(bridge.relaunch).not.toHaveBeenCalled();
  });

  it('B722: with automatic updates on, a found update downloads by itself and waits for a restart', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
    bridge.downloadAndInstall.mockResolvedValue({ status: 'installed' });
    const { result } = await launched(true);
    expect(bridge.downloadAndInstall).toHaveBeenCalledTimes(1);
    expect(result.current.status).toMatchObject({ state: 'ready', modal: 'none' });
    expect(bridge.relaunch).not.toHaveBeenCalled();
  });

  it('B722: with automatic updates off, a found update only waits for the candidate', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
    const { result } = await launched(false);
    expect(bridge.downloadAndInstall).not.toHaveBeenCalled();
    expect(result.current.status.state).toBe('available');
  });

  it('B987: скачанную версию заменяет более новая, хватает одного перезапуска', async () => {
    const found = (version: string) => ({ status: 'available', version, currentVersion: '1.0.1' });
    bridge.checkForUpdate.mockResolvedValue(found('1.0.2'));
    bridge.downloadAndInstall.mockResolvedValue({ status: 'installed' });
    const { result } = await launched(true);
    const later = () => act(async () => void (await vi.advanceTimersByTimeAsync(UPDATE_CHECK_INTERVAL_MS)));
    await later();
    expect(bridge.downloadAndInstall).toHaveBeenCalledTimes(1);
    bridge.checkForUpdate.mockResolvedValue(found('1.0.3'));
    await later();
    expect(bridge.downloadAndInstall).toHaveBeenCalledTimes(2);
    expect(result.current.status).toMatchObject({ state: 'ready', info: { version: '1.0.3' } });
    bridge.checkForUpdate.mockResolvedValue(found('1.0.4'));
    bridge.downloadAndInstall.mockRejectedValue(new Error('network'));
    await later();
    expect(result.current.status).toMatchObject({ state: 'ready', info: { version: '1.0.3' } });
    expect(bridge.relaunch).not.toHaveBeenCalled();
  });

  it('keeps quiet when the feed is unreachable', async () => {
    bridge.checkForUpdate.mockRejectedValue(new Error('network'));
    const { result } = await launched();
    expect(result.current.status.state).toBe('idle');
  });
});

describe('B987: обновление находится без перезапуска приложения', () => {
  const MINUTE = 60_000;
  const later = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
  const show = () => act(async () => void document.dispatchEvent(new Event('visibilitychange')));

  async function running(autoInstall = true) {
    const updater = createDesktopUpdater();
    updater.setAutoInstall(autoInstall);
    stops = [...stops, updater.start()];
    await later(UPDATE_CHECK_DELAY_MS);
    return updater;
  }

  it('проверяет не реже раза в час', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'up_to_date' });
    await running();
    await later(61 * MINUTE);
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(2);
  });

  it('проверяет, когда окно показали, но не на каждое переключение', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'up_to_date' });
    await running();
    await show();
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(1);
    await later(10 * MINUTE);
    await show();
    await act(async () => void window.dispatchEvent(new Event('focus')));
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(2);
  });

  it('после сбоя повторяет через 1, 5 и 15 минут, дальше раз в час; удача возвращает обычный шаг', async () => {
    let times: readonly number[] = [];
    bridge.checkForUpdate.mockImplementation(async () => {
      times = [...times, Date.now()];
      if (times.length <= 5) throw new Error('network');
      return { status: 'up_to_date' };
    });
    await running();
    await later(4 * 60 * MINUTE);
    const gaps = times.slice(1).map((time, index) => Math.round((time - times[index]) / MINUTE));
    expect(gaps).toEqual([1, 5, 15, 60, 60, 60]);
  });

  it('загрузка после запуска оборвалась: сама доходит до «готово» без нажатий', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.1.649', currentVersion: '1.1.647' });
    bridge.downloadAndInstall
      .mockRejectedValueOnce(new Error('error decoding response body'))
      .mockResolvedValue({ status: 'installed' });
    const updater = await running();
    expect(updater.getStatus().state).toBe('error');
    await later(1.5 * MINUTE);
    expect(updater.getStatus()).toMatchObject({ state: 'ready', errorMessage: undefined });
  });

  it('ручная загрузка тоже оборвалась: следующая попытка через минуты, а не через час', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
    bridge.downloadAndInstall.mockRejectedValueOnce(new Error('network')).mockImplementationOnce(
      () => new Promise((_, reject) => setTimeout(() => reject(new Error('network')), 3 * MINUTE)),
    );
    const updater = await running();
    updater.actions.onRetryNow();
    await later(3.5 * MINUTE);
    expect(updater.getStatus().state).toBe('error');
    bridge.downloadAndInstall.mockResolvedValue({ status: 'installed' });
    await later(5 * MINUTE);
    expect(updater.getStatus().state).toBe('ready');
  });

  it('версию отозвали после сбоя загрузки: сбой больше не показан', async () => {
    bridge.checkForUpdate.mockResolvedValueOnce({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
    bridge.downloadAndInstall.mockRejectedValue(new Error('network'));
    const updater = await running();
    bridge.checkForUpdate.mockResolvedValue({ status: 'up_to_date' });
    await later(1.5 * MINUTE);
    expect(updater.getStatus()).toMatchObject({ state: 'idle', errorMessage: undefined });
  });

  it('после сна компьютера проверяет в первую же минуту', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'up_to_date' });
    await running();
    vi.setSystemTime(Date.now() + 8 * 60 * MINUTE);
    await later(MINUTE);
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(2);
  });

  it('сбой прошлой загрузки не мешает следующей проверке', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
    bridge.downloadAndInstall.mockRejectedValue(new Error('network'));
    const updater = await running();
    expect(updater.getStatus().state).toBe('error');
    bridge.downloadAndInstall.mockResolvedValue({ status: 'installed' });
    await later(61 * MINUTE);
    expect(updater.getStatus()).toMatchObject({ state: 'ready', errorMessage: undefined });
  });

  it('«Повторить» во время фоновой проверки и двойное нажатие — одна загрузка', async () => {
    const found = { status: 'available', version: '1.0.2', currentVersion: '1.0.1' };
    bridge.checkForUpdate.mockResolvedValue(found);
    bridge.downloadAndInstall.mockRejectedValue(new Error('network'));
    const updater = await running();
    expect(updater.getStatus().state).toBe('error');
    bridge.downloadAndInstall.mockReset().mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ status: 'installed' }), MINUTE)),
    );
    let answer: (value: unknown) => void = () => undefined;
    bridge.checkForUpdate.mockReset().mockImplementation(() => new Promise((resolve) => (answer = resolve)));
    await later(61 * MINUTE);
    updater.actions.onRetryNow();
    await later(0);
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(1);
    answer(found);
    await later(2 * MINUTE);
    expect(bridge.downloadAndInstall).toHaveBeenCalledTimes(1);
    expect(updater.getStatus().state).toBe('ready');
  });

  it('пока «Повторить» ищет версию, показ окна второй проверки не начинает', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
    bridge.downloadAndInstall.mockRejectedValue(new Error('network'));
    const updater = await running();
    bridge.checkForUpdate.mockReset().mockImplementation(() => new Promise(() => undefined));
    updater.actions.onRetryNow();
    updater.actions.onRetryNow();
    await later(10 * MINUTE);
    await show();
    expect(updater.getStatus().state).toBe('downloading');
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(1);
  });

  it('две проверки сразу — один запрос', async () => {
    bridge.checkForUpdate.mockResolvedValue({ status: 'up_to_date' });
    const updater = createDesktopUpdater();
    await expect(Promise.all([updater.check(), updater.check()])).resolves.toEqual(['latest', 'latest']);
    expect(bridge.checkForUpdate).toHaveBeenCalledTimes(1);
  });

  it('сбой фоновой проверки, загрузки и замены виден в журнале приложения', async () => {
    bridge.checkForUpdate.mockRejectedValueOnce(new Error('offline'));
    const updater = await running();
    expect(bridge.logUpdate).toHaveBeenLastCalledWith('check-failed', expect.any(Error));
    bridge.checkForUpdate.mockResolvedValue({ status: 'available', version: '1.0.2', currentVersion: '1.0.1' });
    bridge.downloadAndInstall.mockRejectedValueOnce(new Error('network')).mockResolvedValue({ status: 'installed' });
    await later(1.5 * MINUTE);
    expect(bridge.logUpdate).toHaveBeenLastCalledWith('download-failed', expect.any(Error));
    await later(6 * MINUTE);
    expect(updater.getStatus().state).toBe('ready');
    bridge.checkForUpdate.mockRejectedValueOnce(new Error('offline'));
    await later(61 * MINUTE);
    expect(bridge.logUpdate).toHaveBeenLastCalledWith('replace-failed', expect.any(Error));
  });
});
