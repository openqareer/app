import { t } from '../../../shared/i18n/t';
import { useSyncExternalStore } from 'react';
import {
  SignatureVerificationError,
  checkForUpdate,
  downloadAndInstall,
  logUpdate,
  relaunch,
  type UpdateProgress,
} from './appUpdateBridge';
import { cancelRestart, isWorkRunning, prepareRestart } from '../../services/desktop/restartGuard';
import type { AppUpdateActions, AppUpdateReleaseInfo, AppUpdateStatusData } from './appUpdateTypes';

/** B987: первая проверка вскоре после запуска, дальше раз в час и при показе окна. */
export const UPDATE_CHECK_DELAY_MS = 15_000;
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;
/** После сбоя подряд проверка повторяется раньше часа: через 1, 5 и 15 минут. */
const RETRY_DELAYS_MS: readonly number[] = [60_000, 5 * 60_000, 15 * 60_000];
/** Срок считается по часам компьютера: после сна проверка идёт в первую же минуту. */
const CLOCK_TICK_MS = 15_000;
/** Окно показывают часто: чаще этого показ новой проверки не запускает. */
const SHOWN_CHECK_GAP_MS = 5 * 60 * 1000;
const MEGABYTE = 1024 * 1024;

const EMPTY_INFO: AppUpdateReleaseInfo = {
  version: '',
  currentVersion: '',
  releaseDate: '',
  downloadSizeMb: 0,
  autoUpdateEnabled: false,
  changelog: [],
};

export const IDLE_UPDATER_STATUS: AppUpdateStatusData = {
  state: 'idle',
  modal: 'none',
  info: EMPTY_INFO,
};

/** B771: what one check found; `busy` — an update is already found, loading or waiting. */
export type CheckOutcome = 'latest' | 'available' | 'failed' | 'busy';

type Patch = (next: Partial<AppUpdateStatusData>, info?: Partial<AppUpdateReleaseInfo>) => void;

export interface DesktopUpdater {
  readonly getStatus: () => AppUpdateStatusData;
  readonly subscribe: (listener: () => void) => () => void;
  readonly start: () => () => void;
  readonly check: () => Promise<CheckOutcome>;
  /** B722: «Обновлять автоматически» — найденная версия скачивается сама и ждёт перезапуска. */
  readonly setAutoInstall: (enabled: boolean) => void;
  readonly actions: AppUpdateActions;
}

function releaseDate(date?: string): string {
  const parsed = date ? new Date(date.replace(' ', 'T').replace(/ \+00:00:00$/u, 'Z')) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
}

function progressInfo(progress: UpdateProgress): Partial<AppUpdateReleaseInfo> {
  return {
    progressPercent: progress.progressPercent,
    downloadedMb: Math.round(progress.downloadedBytes / MEGABYTE),
    ...(progress.totalBytes ? { downloadSizeMb: Math.round(progress.totalBytes / MEGABYTE) } : {}),
  };
}

function foundInfo(result: {
  readonly version: string;
  readonly currentVersion: string;
  readonly date?: string;
  readonly notes?: string;
}): Partial<AppUpdateReleaseInfo> {
  return {
    version: result.version,
    currentVersion: result.currentVersion,
    releaseDate: releaseDate(result.date),
    changelog: result.notes ? [{ tag: 'new', tagLabel: t('Новое'), text: result.notes }] : [],
  };
}

function errorText(error: unknown): string {
  if (error instanceof SignatureVerificationError) return error.message;
  return t('Загрузка прервалась. Работа продолжается на текущей версии, ничего не потеряно.');
}

function createActions(patch: Patch, install: () => Promise<void>, restart: () => void): AppUpdateActions {
  const close = () => patch({ modal: 'none' });
  const dismiss = () => patch({ state: 'idle', modal: 'none' });
  return {
    onInstall: () => void install(),
    onEnableAutoUpdate: () => patch({}, { autoUpdateEnabled: true }),
    onWhatsNew: () => patch({ modal: 'whats_new' }),
    onPostpone: dismiss,
    onRestart: restart,
    onNextLaunch: dismiss,
    onCancelDownload: close,
    onRetryNow: () => void install(),
    onForceRestart: restart,
    onCloseModal: close,
    onDismissBanner: dismiss,
  };
}

type GetStatus = () => AppUpdateStatusData;

/** B987: проверки по часам и при показе окна; после сбоя раньше. Возвращает остановку. */
function scheduleChecks(check: () => Promise<CheckOutcome>, getStatus: GetStatus): () => void {
  let checkedAt: number | null = null;
  let isRunning = false;
  let failures = 0;
  const run = async () => {
    if (isRunning) return;
    isRunning = true;
    const outcome = await check();
    // «Занято» не удача: идёт загрузка по нажатию, и счёт сбоев остаётся прежним.
    if (outcome !== 'busy') failures = outcome === 'failed' ? failures + 1 : 0;
    checkedAt = Date.now();
    isRunning = false;
  };
  const runIfOlder = (age: number) => {
    if (checkedAt !== null && Date.now() - checkedAt >= age) void run();
  };
  const nextDelay = () => {
    const attempt = failures === 0 && getStatus().state === 'error' ? 1 : failures;
    return RETRY_DELAYS_MS[attempt - 1] ?? UPDATE_CHECK_INTERVAL_MS;
  };
  const onShown = () => {
    if (document.visibilityState === 'visible') runIfOlder(SHOWN_CHECK_GAP_MS);
  };
  const first = window.setTimeout(() => void run(), UPDATE_CHECK_DELAY_MS);
  const clock = window.setInterval(() => runIfOlder(nextDelay()), CLOCK_TICK_MS);
  document.addEventListener('visibilitychange', onShown);
  window.addEventListener('focus', onShown);
  return () => {
    window.clearTimeout(first);
    window.clearInterval(clock);
    document.removeEventListener('visibilitychange', onShown);
    window.removeEventListener('focus', onShown);
  };
}

/** После сбоя найденная версия забыта: «Повторить» находит её снова. */
async function findAgain(patch: Patch): Promise<boolean> {
  patch({ state: 'downloading', errorMessage: undefined }, { progressPercent: 0, downloadedMb: 0 });
  try {
    const result = await checkForUpdate();
    if (result.status === 'available') patch({}, foundInfo(result));
    else patch({ state: 'idle' });
    return result.status === 'available';
  } catch (error: unknown) {
    logUpdate('check-failed', error);
    patch({ state: 'error', errorMessage: errorText(error) });
    return false;
  }
}

function createDownloads(getStatus: GetStatus, patch: Patch, searched: () => Promise<unknown> | null) {
  let replacing = false;

  /** B987: скачанную версию, пока она ждёт перезапуска, заменяет более новая. */
  const replaceReady = async (): Promise<CheckOutcome> => {
    if (replacing) return 'busy';
    replacing = true;
    try {
      const result = await checkForUpdate();
      if (result.status !== 'available' || result.version === getStatus().info.version) return 'latest';
      await downloadAndInstall(() => undefined);
      patch({}, foundInfo(result));
      return 'available';
    } catch (error: unknown) {
      // Прежняя скачанная версия остаётся и ставится перезапуском; следующая проверка повторит.
      logUpdate('replace-failed', error);
      return 'failed';
    } finally {
      replacing = false;
    }
  };

  const download = async (): Promise<boolean> => {
    patch(
      { state: 'downloading', modal: 'none', errorMessage: undefined },
      { progressPercent: 0, downloadedMb: 0 },
    );
    try {
      await downloadAndInstall((progress) => patch({}, progressInfo(progress)));
      patch({ state: 'ready', modal: 'none' });
      return true;
    } catch (error: unknown) {
      logUpdate('download-failed', error);
      patch({ state: 'error', modal: 'none', errorMessage: errorText(error) });
      return false;
    }
  };

  /** Фоновая проверка могла уже начать своё: ждём её, вторую загрузку рядом не начинаем. */
  const install = async (): Promise<void> => {
    const running = searched();
    if (running) await running;
    const { state } = getStatus();
    if (state !== 'available' && state !== 'error') return;
    if (state === 'error' && !(await findAgain(patch))) return;
    await download();
  };

  return { download, install, replaceReady };
}

/** Ждёт конца отправки и сохранения; второе нажатие подряд перезапускает и с несохранённым текстом. */
function createRestart(getStatus: GetStatus, patch: Patch): () => Promise<void> {
  return async (): Promise<void> => {
    const { state, isTextUnsaved = false } = getStatus();
    if (state !== 'ready') return;
    patch({
      state: isWorkRunning() ? 'busy_sending' : 'restarting',
      modal: 'none',
      errorMessage: undefined,
      isTextUnsaved: false,
    });
    try {
      if (await prepareRestart(isTextUnsaved)) {
        await relaunch();
        return;
      }
      patch({ state: 'ready', errorMessage: t('Есть несохранённый текст'), isTextUnsaved: true });
    } catch {
      cancelRestart();
      patch({ state: 'ready', errorMessage: t('Перезапустить не получилось') });
    }
  };
}

/** One updater per app window: the banner can unmount with its screen, the download goes on. */
export function createDesktopUpdater(): DesktopUpdater {
  let status = IDLE_UPDATER_STATUS;
  let autoInstall = false;
  const listeners = new Set<() => void>();
  const patch: Patch = (next, info) => {
    status = { ...status, ...next, info: { ...status.info, ...info } };
    for (const listener of listeners) listener();
  };

  const getStatus = () => status;
  let searching: Promise<CheckOutcome> | null = null;
  const { download, install, replaceReady } = createDownloads(getStatus, patch, () => searching);
  const restart = createRestart(getStatus, patch);

  const search = async (): Promise<CheckOutcome> => {
    try {
      const result = await checkForUpdate();
      if (result.status !== 'available') {
        patch({ state: 'idle', errorMessage: undefined });
        return 'latest';
      }
      patch({ state: 'available', modal: 'none', errorMessage: undefined }, foundInfo(result));
      if (!autoInstall) return 'available';
      return (await download()) ? 'available' : 'failed';
    } catch (error: unknown) {
      // Offline or the feed is unreachable: the background check stays quiet and
      // retries; a check the candidate started says so in place.
      logUpdate('check-failed', error);
      return 'failed';
    }
  };

  const check = async (isBackground: boolean): Promise<CheckOutcome> => {
    if (status.state === 'ready' && autoInstall) return replaceReady();
    // B987: прошлый сбой не держит фоновую проверку, она находит версию заново.
    const isFree = status.state === 'idle' || (isBackground && status.state === 'error');
    if (!isFree) return 'busy';
    searching ??= search().finally(() => {
      searching = null;
    });
    return searching;
  };

  return {
    getStatus,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start: () => scheduleChecks(() => check(true), getStatus),
    check: () => check(false),
    setAutoInstall: (enabled) => {
      autoInstall = enabled;
    },
    actions: createActions(patch, install, () => void restart()),
  };
}

export const desktopUpdater = createDesktopUpdater();

export function useDesktopUpdater(updater: DesktopUpdater = desktopUpdater) {
  const status = useSyncExternalStore(updater.subscribe, updater.getStatus, updater.getStatus);
  return { status, actions: updater.actions, check: updater.check };
}
