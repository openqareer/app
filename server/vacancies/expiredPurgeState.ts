/** B878: что чистка снятых помнит в базе: место прохода, счёт, примеры и сколько удалено за сутки. */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor } from '../maintenance/passCursor';
import { NO_BREAKDOWN, type RemovedBreakdown } from './expiredPurgeBreakdown';
import { NO_EXAMPLES, type ExampleSample } from './expiredPurgeExamples';

export const DAY_MS = 24 * 60 * 60_000;

export interface ExpiredPurgeTally {
  /** Снятые дольше порога. */
  readonly expired: number;
  /** Из них оставлены: снятию нельзя верить (`expiredPurgeTrust`). */
  readonly distrusted: number;
  /** Оставлены: площадка показывает запись после снятия (B891). */
  readonly listed: number;
  /** Оставлены: площадка на проверку не отвечает (`uncheckable`), закрытие не подтвердить. */
  readonly unchecked: number;
  /** Оставлены: на них ссылается что-то у людей. */
  readonly referenced: number;
  /** Оставлены: их карточка держит слишком много участников. */
  readonly large: number;
  /** Оставлены: вернулись или снова показаны между чтением и записью. */
  readonly changed: number;
  /** Удалены (в пробном режиме — были бы удалены). */
  readonly removed: number;
  /** Запись, сжатый текст и поисковый текст удаляемых строк, как они лежат в базе, без индексов. */
  readonly bytes: number;
}

export interface PurgeState extends ExpiredPurgeTally {
  /** Последняя разобранная запись. */
  readonly after: string;
  /** Строка карточек, до которой дошла уборка старых; -1 — пул ещё не пройден. */
  readonly cardsAfter: number;
  /** Когда закончен прошлый проход; 0 — идёт этот. */
  readonly finishedAtMs: number;
}

export const START: PurgeState = {
  after: '',
  cardsAfter: -1,
  finishedAtMs: 0,
  expired: 0,
  distrusted: 0,
  listed: 0,
  unchecked: 0,
  referenced: 0,
  large: 0,
  changed: 0,
  removed: 0,
  bytes: 0,
};

interface DayCount {
  readonly day: number;
  readonly removed: number;
}

const hasShapeOf =
  <T extends object>(sample: T) =>
  (value: unknown): value is T =>
    typeof value === 'object' &&
    value !== null &&
    Object.entries(sample).every(([key, initial]) => {
      const stored = (value as Record<string, unknown>)[key];
      return Array.isArray(initial) ? Array.isArray(stored) : typeof stored === typeof initial;
    });

export function openPurgeState(database: DatabaseSync, mode: string, before = '') {
  const pass = createPassCursor<PurgeState>(database, {
    name: `expired-purge-${mode}`,
    // 6: счёт по дням снятия; с другой границей набор другой, и проход начинается заново.
    version: `6:${before}`,
    accepts: hasShapeOf(START),
  });
  const examples = createPassCursor<ExampleSample>(database, {
    name: `expired-purge-${mode}-examples`,
    version: '1',
    accepts: hasShapeOf(NO_EXAMPLES),
  });
  const breakdown = createPassCursor<RemovedBreakdown>(database, {
    name: `expired-purge-${mode}-breakdown`,
    version: '1',
    accepts: hasShapeOf(NO_BREAKDOWN),
  });
  const removedOn = createPassCursor<DayCount>(database, {
    name: 'expired-purge-day',
    version: '1',
    accepts: hasShapeOf({ day: 0, removed: 0 }),
  });
  /** Удалено под общим пределом за всё время: сутки, проходы и перезапуски его не обнуляют. */
  const removedEver = createPassCursor<{ readonly removed: number }>(database, {
    name: 'expired-purge-total',
    version: '1',
    accepts: hasShapeOf({ removed: 0 }),
  });
  const removedToday = (nowMs: number): number => {
    const count = removedOn.load();
    return count?.day === Math.floor(nowMs / DAY_MS) ? count.removed : 0;
  };
  const removedTotal = (): number => removedEver.load()?.removed ?? 0;
  return {
    load: (): PurgeState => pass.load() ?? START,
    save: pass.save,
    loadExamples: (): ExampleSample => examples.load() ?? NO_EXAMPLES,
    saveExamples: examples.save,
    loadBreakdown: (): RemovedBreakdown => breakdown.load() ?? NO_BREAKDOWN,
    saveBreakdown: breakdown.save,
    /** Удалено за сутки UTC, в которые попадает `nowMs`. */
    removedToday,
    removedTotal,
    /** Порция добавлена к обоим счётам. */
    saveRemoved(nowMs: number, removed: number): void {
      removedOn.save({
        day: Math.floor(nowMs / DAY_MS),
        removed: removedToday(nowMs) + removed,
      });
      removedEver.save({ removed: removedTotal() + removed });
    },
  };
}
