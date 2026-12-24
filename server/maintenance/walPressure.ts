/**
 * B878: предел WAL. Прод 23.12, 03:10–04:13: чтения обслуживания шли внахлёст, WAL не начинался
 * заново и вырос с 0,8 до 8,1 ГБ. Выше предела тяжёлые шаги, приём и очередь тяжёлых заданий
 * обслуживания ждут, пока WAL не сбросится. Состояние живёт в процессе обслуживания: веб, отклики
 * и расчёт процента работают в своих процессах и этой паузы не видят.
 */
/** Ночная копия людей прерывается при WAL больше 2 ГБ (`openqareer-db-backup`): запас на разгон паузы. */
import type { CollectorTarget } from '../vacancies/collectorIntake';

const DEFAULT_LIMIT_MB = 1_536;
/** WAL меньше 256 МБ не сбрасывается (`walCheckpointer`), и пауза с меньшим пределом не снялась бы. */
const MIN_LIMIT_MB = 512;
const MAX_LIMIT_MB = 1_800;
const REMIND_EVERY_MS = 10 * 60_000;

interface WalPressureLog {
  info(context: Record<string, unknown>, message: string): void;
  warn(context: Record<string, unknown>, message: string): void;
}

export interface WalPressure {
  /** Свежий размер WAL после очередной попытки сброса. */
  note(walMb: number): void;
}

let high = false;
let waiting: readonly (() => void)[] = [];

/** Истина — тяжёлые чтения и записи обслуживания ждут сброса WAL. */
export function walPressureHigh(): boolean {
  return high;
}

/** Шаг, который выше предела пропускает такт. */
export function skipOnWal(tick: () => unknown): () => unknown {
  return () => (high ? undefined : tick());
}

/** Кто стоял из-за WAL и сам по таймеру не проснётся. */
export function onWalPressureReleased(wake: () => void): void {
  waiting = [...waiting, wake];
}

/** `OPENQAREER_WAL_LIMIT_MB`: `0` выключает паузу. */
export function walLimitMb(value: string | undefined): number {
  const limit = Number(value?.trim() || DEFAULT_LIMIT_MB);
  return limit === 0 || (limit >= MIN_LIMIT_MB && limit <= MAX_LIMIT_MB) ? limit : DEFAULT_LIMIT_MB;
}

/**
 * Приём из буфера ждёт сброса так же, как ждёт ключей сведения: прочитанное лежит в
 * `collector.db` и пишется в основную базу после паузы.
 */
export function untilWalReset(target: CollectorTarget): CollectorTarget {
  return {
    get stopping() {
      return target.stopping;
    },
    get clusterKeysReady() {
      return target.clusterKeysReady && !high;
    },
    prepareBuffered: (result) => target.prepareBuffered(result),
    noteParked: (sourceId, nowMs) => target.noteParked(sourceId, nowMs),
  };
}

export function createWalPressure(options: {
  readonly limitMb: number;
  readonly log: WalPressureLog;
  readonly now?: () => number;
}): WalPressure {
  const { limitMb, log, now = Date.now } = options;
  let since = 0;
  let remindedAt = 0;
  const pause = (walMb: number) => {
    const at = now();
    if (high && at - remindedAt < REMIND_EVERY_MS) return;
    if (!high) since = at;
    high = true;
    remindedAt = at;
    log.warn({ walMb: Math.round(walMb), limitMb, pausedMs: at - since }, 'wal-pressure-paused');
  };
  const release = (walMb: number) => {
    high = false;
    log.info({ walMb: Math.round(walMb), pausedMs: now() - since }, 'wal-pressure-released');
    for (const wake of waiting) wake();
  };
  return {
    note(walMb) {
      // Размера не узнать (NaN) — не повод ни вставать, ни снимать паузу.
      if (limitMb === 0 || !Number.isFinite(walMb)) return;
      if (walMb > limitMb || (high && walMb > limitMb / 2)) pause(walMb);
      else if (high) release(walMb);
    },
  };
}

export function resetWalPressureForTest(): void {
  high = false;
  waiting = [];
}
