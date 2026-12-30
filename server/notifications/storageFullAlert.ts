/**
 * B972: об отказе записи из-за места владелец получает одно сообщение, а не поток.
 * Отметка живёт только в памяти процесса: записать её в базу сейчас нельзя.
 */
import { notifyOwner, type OwnerTelegramConfig, type OwnerTelegramOutcome } from './ownerTelegram';

const HOUR_MS = 60 * 60_000;
const REPEAT_MS = 6 * HOUR_MS;
/** Не отправилось: следующая попытка не раньше чем через час. */
const FAILED_RETRY_MS = HOUR_MS;

const MESSAGE =
  'На сервере openqareer кончилось место: запись в базу отклонена. ' +
  'Люди не могут входить и сохранять изменения. Освободите место на диске.';

export interface StorageFullAlertDependencies {
  readonly notify: (text: string) => Promise<OwnerTelegramOutcome>;
  readonly log: { error(context: Record<string, unknown>, message: string): void };
  readonly now?: () => number;
}

export function createStorageFullAlert({
  notify,
  log,
  now = Date.now,
}: StorageFullAlertDependencies): () => Promise<void> {
  let quietUntil = 0;
  return async () => {
    const at = now();
    if (at < quietUntil) return;
    // Срок ставится до отправки: параллельные отказы не должны слать своё.
    quietUntil = at + REPEAT_MS;
    const outcome = await notify(MESSAGE);
    if (outcome.status !== 'failed') return;
    quietUntil = at + FAILED_RETRY_MS;
    const { status, reason, httpStatus } = outcome;
    log.error(
      { status, reason, ...(httpStatus === undefined ? {} : { httpStatus }) },
      'storage-full-alert-not-sent',
    );
  };
}

export function ownerStorageFullAlert(
  config: OwnerTelegramConfig,
  log: StorageFullAlertDependencies['log'],
): () => Promise<void> {
  return createStorageFullAlert({ notify: (text) => notifyOwner(config, text), log });
}
