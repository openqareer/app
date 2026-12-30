import { t } from '../../../shared/i18n/t';
import { Channel, Resource, invoke, isTauri } from '@tauri-apps/api/core';

// The Rust plugins are registered, but their guest npm packages are not in this lockfile.

interface UpdateMetadata {
  readonly rid: number;
  readonly currentVersion: string;
  readonly version: string;
  readonly date?: string;
  readonly body?: string;
}

type DownloadEvent =
  | { readonly event: 'Started'; readonly data: { readonly contentLength?: number } }
  | { readonly event: 'Progress'; readonly data: { readonly chunkLength: number } }
  | { readonly event: 'Finished' };

export interface UpdateProgress {
  readonly downloadedBytes: number;
  readonly totalBytes: number | null;
  readonly progressPercent: number;
}

export type UpdateCheckResult =
  | { readonly status: 'unavailable_in_web' }
  | { readonly status: 'up_to_date' }
  | {
      readonly status: 'available';
      readonly version: string;
      readonly currentVersion: string;
      readonly date?: string;
      readonly notes?: string;
    };

export type UpdateActionResult =
  | { readonly status: 'unavailable_in_web' }
  | { readonly status: 'no_update_available' }
  | { readonly status: 'installed' }
  | { readonly status: 'relaunching' };

export class SignatureVerificationError extends Error {
  constructor() {
    super(t('Подпись обновления не прошла проверку. Установка отменена.'));
    this.name = 'SignatureVerificationError';
  }
}

/** B987: вставшую загрузку обновлятор обрывает сам, и следующая проверка скачивает заново. */
export const DOWNLOAD_TIMEOUT_MS = 30 * 60 * 1000;
/** Проверка новой версии — один короткий запрос, без ответа она не ждёт. */
const CHECK_TIMEOUT_MS = 30_000;

let pendingUpdate: UpdateMetadata | null = null;
let pendingResource: Resource | null = null;

/** Скачано, но не установлено: на Windows установка сама закрывает приложение (B987). */
interface DownloadedUpdate {
  readonly updateRid: number;
  readonly bytesRid: number;
}
let downloadedUpdate: DownloadedUpdate | null = null;

const installClosesApp = (): boolean => /Windows/u.test(navigator.userAgent);

/** Новая версия скачана: прежняя, ещё не установленная, больше не нужна. */
async function keepDownloaded(next: DownloadedUpdate): Promise<void> {
  const previous = downloadedUpdate;
  downloadedUpdate = next;
  if (!previous) return;
  await Promise.all(
    [previous.updateRid, previous.bytesRid].map((rid) =>
      new Resource(rid).close().catch(() => undefined),
    ),
  );
}

export function isTauriEnvironment(): boolean {
  return isTauri();
}

async function closePendingUpdate(): Promise<void> {
  const resource = pendingResource;
  pendingUpdate = null;
  pendingResource = null;
  await resource?.close();
}

export async function checkForUpdate(): Promise<UpdateCheckResult> {
  if (!isTauriEnvironment()) return { status: 'unavailable_in_web' };
  await closePendingUpdate();
  const update = await invoke<UpdateMetadata | null>('plugin:updater|check', {
    timeout: CHECK_TIMEOUT_MS,
  });
  if (!update) return { status: 'up_to_date' };
  pendingUpdate = update;
  pendingResource = new Resource(update.rid);
  return {
    status: 'available',
    version: update.version,
    currentVersion: update.currentVersion,
    ...(update.date ? { date: update.date } : {}),
    ...(update.body ? { notes: update.body } : {}),
  };
}

function progressPercent(downloadedBytes: number, totalBytes: number | null): number {
  if (totalBytes === null || totalBytes <= 0) return 0;
  return Math.min(100, Math.floor((downloadedBytes / totalBytes) * 100));
}

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return '';
}

export async function downloadAndInstall(
  onProgress: (progress: UpdateProgress) => void,
): Promise<UpdateActionResult> {
  if (!isTauriEnvironment()) return { status: 'unavailable_in_web' };
  const update = pendingUpdate;
  const resource = pendingResource;
  if (!update) return { status: 'no_update_available' };

  let downloadedBytes = 0;
  let totalBytes: number | null = null;
  const onEvent = new Channel<DownloadEvent>();
  onEvent.onmessage = (event) => {
    if (event.event === 'Started') totalBytes = event.data.contentLength ?? null;
    if (event.event === 'Progress') downloadedBytes += event.data.chunkLength;
    if (event.event === 'Finished' && totalBytes !== null) downloadedBytes = totalBytes;
    onProgress({
      downloadedBytes,
      totalBytes,
      progressPercent: event.event === 'Finished' ? 100 : progressPercent(downloadedBytes, totalBytes),
    });
  };

  const request = { rid: update.rid, onEvent, timeout: DOWNLOAD_TIMEOUT_MS };
  try {
    if (installClosesApp()) {
      const bytesRid = await invoke<number>('plugin:updater|download', request);
      await keepDownloaded({ updateRid: update.rid, bytesRid });
    } else {
      await invoke<void>('plugin:updater|download_and_install', request);
    }
    pendingUpdate = null;
    pendingResource = null;
    return { status: 'installed' };
  } catch (error: unknown) {
    pendingUpdate = null;
    pendingResource = null;
    await resource?.close().catch(() => undefined);
    if (/signature|public key/iu.test(messageOf(error))) throw new SignatureVerificationError();
    throw error;
  }
}

export type UpdateLogEvent = 'check-failed' | 'download-failed' | 'replace-failed';

function failureCode(error: unknown): string {
  if (error instanceof SignatureVerificationError) return 'signature';
  const text = messageOf(error);
  if (/timed? ?out/iu.test(text)) return 'timeout';
  if (/request|response|network|connect|dns/iu.test(text)) return 'network';
  if (/permission|denied|read-only|os error/iu.test(text)) return 'disk';
  return 'other';
}

/** B987: журнал на компьютере кандидата (`diagnostics/connector.log`): только коды, без текста. */
export function logUpdate(event: UpdateLogEvent, error: unknown): void {
  if (!isTauriEnvironment()) return;
  void invoke<void>('log_connector_diagnostic', {
    scope: 'updater',
    event,
    detail: failureCode(error),
  }).catch(() => undefined);
}

/** B771: the version the installed app really runs (the release sets it, not package.json). */
export async function installedAppVersion(): Promise<string | null> {
  if (!isTauriEnvironment()) return null;
  return invoke<string>('plugin:app|version');
}

export async function relaunch(): Promise<UpdateActionResult> {
  if (!isTauriEnvironment()) return { status: 'unavailable_in_web' };
  if (downloadedUpdate) {
    // Установщик Windows сам закрывает приложение и открывает новую версию.
    await invoke<void>('plugin:updater|install', { ...downloadedUpdate });
  } else {
    await invoke<void>('plugin:process|restart');
  }
  return { status: 'relaunching' };
}
