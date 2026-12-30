import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';

/**
 * B886: что чтение площадок сделало с вакансиями за сутки UTC. Вакансия снимается по
 * подтверждению, а не по возрасту, и по этим числам видно, не снимает ли площадка лишнего.
 */
export interface ReadingCounts {
  /** Открытые у нас, площадка их показала. */
  readonly confirmed: number;
  readonly added: number;
  /** Были закрыты и вычищены, площадка открыла заново. */
  readonly returned: number;
  /** Площадка их больше не показывает. */
  readonly closed: number;
  /** Площадка показывает, а у нас закрыты: адрес вакансии отвечал, что её нет. */
  readonly shownClosed: number;
  /** Новые, не принятые из-за суточного предела; повторное чтение считает их снова. */
  readonly held?: number;
}

interface PlatformDay extends ReadingCounts {
  readonly readings: number;
}

interface StoredDay {
  readonly day: string;
  readonly loggedAtMs: number;
  readonly platforms: Readonly<Record<string, PlatformDay>>;
}

export interface ReadingDayLine {
  readonly day: string;
  /** Сутки закончились: числа окончательные. */
  readonly finished: boolean;
  readonly total: PlatformDay;
  readonly platforms: Readonly<Record<string, PlatformDay>>;
}

const LOG_EVERY_MS = 60 * 60_000;
const EMPTY: PlatformDay = {
  readings: 0,
  confirmed: 0,
  added: 0,
  returned: 0,
  closed: 0,
  shownClosed: 0,
};

function sum(left: PlatformDay, right: PlatformDay): PlatformDay {
  const held = (left.held ?? 0) + (right.held ?? 0);
  return {
    ...(held > 0 ? { held } : {}),
    readings: left.readings + right.readings,
    confirmed: left.confirmed + right.confirmed,
    added: left.added + right.added,
    returned: left.returned + right.returned,
    closed: left.closed + right.closed,
    shownClosed: left.shownClosed + right.shownClosed,
  };
}

function isStoredDay(value: unknown): value is StoredDay {
  const day = value as Partial<StoredDay> | null;
  return (
    typeof day?.day === 'string' &&
    typeof day.loggedAtMs === 'number' &&
    typeof day.platforms === 'object' &&
    day.platforms !== null
  );
}

export function createReadingDayCursor(database: DatabaseSync): PassCursor<StoredDay> {
  return createPassCursor(database, {
    name: 'source-reading-day',
    version: '1',
    accepts: isStoredDay,
  });
}

/** Копит в памяти, пишет в базу раз в такт: служба перезапускается чаще, чем кончаются сутки. */
export class ReadingDayLog {
  private stored: StoredDay | undefined;
  private changed = false;

  constructor(
    private readonly cursor: PassCursor<StoredDay>,
    private readonly write: (line: ReadingDayLine) => void,
  ) {
    this.stored = cursor.load();
  }

  record(platform: string, counts: ReadingCounts, nowMs: number): void {
    const today = this.today(nowMs);
    const before = today.platforms[platform] ?? EMPTY;
    this.stored = {
      ...today,
      platforms: { ...today.platforms, [platform]: sum(before, { readings: 1, ...counts }) },
    };
    this.changed = true;
  }

  flush(nowMs: number): void {
    if (!this.stored) return;
    const due = nowMs - this.stored.loggedAtMs >= LOG_EVERY_MS;
    if (due && Object.keys(this.stored.platforms).length > 0) {
      this.report(this.stored, false);
      this.stored = { ...this.stored, loggedAtMs: nowMs };
      this.changed = true;
    }
    if (this.changed) this.cursor.save(this.stored);
    this.changed = false;
  }

  /** Сутки этого чтения; прошедшие уходят в журнал окончательной строкой. */
  private today(nowMs: number): StoredDay {
    const day = new Date(nowMs).toISOString().slice(0, 10);
    // Чтение, начатое до полуночи, может закончиться после закрытия доски уже новых суток.
    if (this.stored && this.stored.day >= day) return this.stored;
    if (this.stored) this.report(this.stored, true);
    return { day, loggedAtMs: 0, platforms: {} };
  }

  private report({ day, platforms }: StoredDay, finished: boolean): void {
    this.write({ day, finished, total: Object.values(platforms).reduce(sum, EMPTY), platforms });
  }
}
