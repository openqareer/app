import { isTauriEnvironment } from './desktopBridge';

/**
 * B1013: человек сам нажал «Выйти» или удалил кабинет — пароли площадок стираются с этого Mac.
 * Истёкшая сессия сюда не приходит: пароли ждут следующего входа. Ключ к ним стирает сервер,
 * поэтому сбой здесь выход не останавливает.
 */
export async function eraseSiteAccounts(): Promise<void> {
  if (!isTauriEnvironment()) return;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('site_accounts_erase');
  } catch {
    // Приложение само пишет причину в свой журнал.
  }
}
