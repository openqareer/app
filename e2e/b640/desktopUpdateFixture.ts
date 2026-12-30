import type { Page } from '@playwright/test';

/** B987: чем кончается очередная загрузка обновления в подменённом приложении. */
export type DownloadStep = 'broken' | 'done' | number;

/** Приложение подменено мостом `__TAURI_INTERNALS__`; число — загрузка встала на этом проценте. */
export async function mockAppWithUpdate(
  page: Page,
  { downloads, autoUpdate = true }: { downloads: readonly DownloadStep[]; autoUpdate?: boolean },
): Promise<void> {
  await page.addInitScript(
    ({ steps, isAuto }) => {
      localStorage.setItem('openqareer_session_token', 'desktop-e2e-session');
      const host = window as unknown as Record<string, unknown>;
      host.isTauri = true;
      const callbacks = new Map<number, (value: unknown) => void>();
      let queue = [...steps];
      async function nativeFetch(request: RequestInit & { url: string }) {
        const response = await fetch(request.url, {
          method: request.method,
          headers: request.headers,
          ...(request.body ? { body: request.body } : {}),
        });
        return {
          status: response.status,
          ok: response.ok,
          headers: Object.fromEntries(response.headers.entries()),
          body: await response.text(),
        };
      }
      async function download(channel: { id: number }) {
        const [step, ...rest] = queue;
        queue = rest;
        if (step === 'broken') throw new Error('error decoding response body');
        if (step === 'done') return null;
        const send = callbacks.get(channel.id);
        send?.({ index: 0, message: { event: 'Started', data: { contentLength: 100 } } });
        send?.({ index: 1, message: { event: 'Progress', data: { chunkLength: step } } });
        return new Promise(() => undefined);
      }
      host.__TAURI_INTERNALS__ = {
        transformCallback: (callback: (value: unknown) => void) => {
          callbacks.set(callbacks.size + 1, callback);
          return callbacks.size;
        },
        invoke: async (command: string, args: Record<string, unknown>) => {
          if (command === 'desktop_native_fetch') return nativeFetch(args.request as never);
          if (command === 'get_device_settings') return { trayIcon: true, autoUpdate: isAuto };
          if (command === 'plugin:updater|check')
            return { rid: 1, version: '1.1.649', currentVersion: '1.1.647' };
          // Браузер проверок представляется Windows: там загрузка идёт отдельной командой.
          if (
            command === 'plugin:updater|download' ||
            command === 'plugin:updater|download_and_install'
          )
            return download(args.onEvent as { id: number });
          return null;
        },
      };
    },
    { steps: downloads, isAuto: autoUpdate },
  );
  await page.clock.install();
}
