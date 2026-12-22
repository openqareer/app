/**
 * B878: владелец узнаёт о кончающемся месте из Telegram, а не по остановке
 * продукта. Два порога, каждый не чаще раза в сутки. B908: пороги ниже 10 ГБ,
 * на которых загрузка текстов останавливается сама.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { OwnerTelegramOutcome } from '../notifications/ownerTelegram';
import type { DiskCapacitySnapshot } from '../vacancies/diskCapacity';
import { createPassCursor, type PassCursor } from './passCursor';

const MB_PER_GB = 1024;
/** От меньшего к большему: действует самый строгий из достигнутых. */
const THRESHOLDS_GB = [4, 8] as const;
const REPEAT_MS = 24 * 60 * 60_000;
/** Ответа не дождались: сообщение могло дойти, повтор не раньше чем через час. */
const UNCONFIRMED_RETRY_MS = 60 * 60_000;

const unconfirmedKey = (thresholdGb: number) => `${thresholdGb}-unconfirmed`;

/** Порог в ГБ → когда о нём сообщали; с пометкой `-unconfirmed` — когда не дождались ответа. */
type Sent = Readonly<Record<string, number>>;

export interface DiskSpaceAlertDependencies {
  readonly database: DatabaseSync;
  readonly notify: (text: string) => Promise<OwnerTelegramOutcome>;
  readonly log: { error(context: Record<string, unknown>, message: string): void };
  readonly now?: () => number;
}

const isSent = (value: unknown): value is Sent =>
  typeof value === 'object' && value !== null && Object.values(value).every(Number.isFinite);

function messageFor(disk: Omit<DiskCapacitySnapshot, 'diskLow'>, thresholdGb: number): string {
  const gb = (mb: number) => (mb / MB_PER_GB).toFixed(1).replace('.', ',');
  return (
    `На сервере openqareer свободно ${gb(disk.diskFreeMb)} ГБ, это меньше ${thresholdGb} ГБ. ` +
    `База занимает ${gb(disk.dbSizeMb)} ГБ. Если место кончится, остановится весь продукт.`
  );
}

/** В журнал идут только причина и код ответа: ни токена, ни текста запроса. */
function failureContext(outcome: Exclude<OwnerTelegramOutcome, { status: 'sent' }>) {
  if (outcome.status === 'disabled') return { status: outcome.status };
  const { status, reason, httpStatus } = outcome;
  return { status, reason, ...(httpStatus === undefined ? {} : { httpStatus }) };
}

export function createDiskSpaceAlert({
  database,
  notify,
  log,
  now = Date.now,
}: DiskSpaceAlertDependencies): (disk: Omit<DiskCapacitySnapshot, 'diskLow'>) => Promise<void> {
  let cursor: PassCursor<Sent> | undefined;
  /** Полный диск не даст записать отметку: тогда она живёт до перезапуска. */
  let sent: Sent = {};
  let sending = false;
  try {
    cursor = createPassCursor(database, {
      name: 'disk-space-alert',
      version: '1',
      accepts: isSent,
    });
    sent = cursor.load() ?? {};
  } catch (error: unknown) {
    log.error({ errorName: (error as Error).name }, 'disk-space-alert-state-unavailable');
  }

  const remember = (key: string, at: number): void => {
    sent = { ...sent, [key]: at };
    try {
      cursor?.save(sent);
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'disk-space-alert-state-unavailable');
    }
  };

  const quiet = (thresholdGb: number, at: number): boolean =>
    at - (sent[thresholdGb] ?? 0) < REPEAT_MS ||
    at - (sent[unconfirmedKey(thresholdGb)] ?? 0) < UNCONFIRMED_RETRY_MS;

  return async (disk) => {
    const thresholdGb = THRESHOLDS_GB.find((gb) => disk.diskFreeMb < gb * MB_PER_GB);
    const at = now();
    if (sending || thresholdGb === undefined || quiet(thresholdGb, at)) return;
    sending = true;
    try {
      const outcome = await notify(messageFor(disk, thresholdGb));
      if (outcome.status === 'sent') return remember(String(thresholdGb), at);
      // Только точный отказ Telegram (`http`) значит, что сообщения у владельца нет.
      if (outcome.status === 'failed' && outcome.reason !== 'http') {
        remember(unconfirmedKey(thresholdGb), at);
      }
      log.error(failureContext(outcome), 'disk-space-alert-not-sent');
    } finally {
      sending = false;
    }
  };
}
