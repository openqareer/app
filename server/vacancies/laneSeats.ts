import type { DatabaseSync } from 'node:sqlite';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';
import { companyLanePerHost, HOST_RATE_LIMIT_PAUSE_MS } from './syncWave';

/**
 * B886: площадки, где тысячи досок живут на одном хосте, а мест за такт хватало на 3–8. Круг по
 * ним занимал 9–11 дней. Отказов за сутки до замера 22.12 почти не было: четыре ответа 429 у
 * Paylocity на 1 131 чтение, у остальных ни одного.
 *
 * Paycom (10 тыс. досок) здесь нет намеренно: доски, открывающие такт, висят в службе по 90–350 с
 * и падают по сроку, хотя отдельный процесс на том же сервере читает их за секунду. Пока причина
 * не найдена, лишние места отняли бы у полосы её 24 потока.
 */
const RAISED_SEATS: ReadonlyMap<string, number> = new Map([
  ['taleez.com', 8],
  ['recruiting.paylocity.com', 12],
  ['workforcenow.adp.com', 12],
  ['join.com', 10],
]);

/** Столько после отказа площадка читается прежним числом мест. */
export const RAISED_SEATS_REST_MS = 24 * 60 * 60_000;

/** Повторам — четверть мест площадки. */
const RETRY_SHARE = 4;

const REFUSED = /\b(?:403|429|503)\b/;

type RefusedAt = Readonly<Record<string, number>>;

function isRefusedAt(value: unknown): value is RefusedAt {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every((at) => typeof at === 'number')
  );
}

export function createLaneSeatsCursor(database: DatabaseSync): PassCursor<RefusedAt> {
  return createPassCursor(database, {
    name: 'lane-seats-refused',
    version: '1',
    accepts: isRefusedAt,
  });
}

/**
 * Сколько досок одного хоста берёт такт. Отказ площадки (429, 403, 503) возвращает прежнее число
 * мест на сутки и даёт ей паузу. Отказ виден в состоянии источника, а его время хранится в базе:
 * служба перезапускается десятки раз в сутки, и доску к тому времени могли прочитать удачно.
 */
export class LaneSeats {
  private readonly refusedAtMs: Map<string, number>;

  constructor(private readonly cursor?: PassCursor<RefusedAt>) {
    this.refusedAtMs = new Map(Object.entries(cursor?.load() ?? {}));
  }

  learn(
    sources: Iterable<VacancySourceConfig>,
    hostOf: (source: VacancySourceConfig) => string,
  ): void {
    let changed = false;
    for (const source of sources) {
      if (source.lastStatus !== 'error' || !REFUSED.test(source.lastErrorMessage ?? '')) continue;
      const host = hostOf(source);
      const readAtMs = Date.parse(source.lastSyncAt ?? '');
      if (!RAISED_SEATS.has(host) || Number.isNaN(readAtMs)) continue;
      if (readAtMs <= (this.refusedAtMs.get(host) ?? 0)) continue;
      this.refusedAtMs.set(host, readAtMs);
      changed = true;
    }
    if (changed) this.cursor?.save(Object.fromEntries(this.refusedAtMs));
  }

  perHost(host: string, nowMs: number): number {
    const raised = RAISED_SEATS.get(host);
    return raised === undefined || this.refusedWithin(host, RAISED_SEATS_REST_MS, nowMs)
      ? companyLanePerHost(host)
      : raised;
  }

  /**
   * Доски, упавшие в прошлый раз, идут сверх обычных. Прежде им доставалось ещё столько же мест, и
   * после отказа площадка видела вдвое больше запросов, а не меньше.
   */
  retriesPerHost(host: string, nowMs: number): number {
    return Math.ceil(this.perHost(host, nowMs) / RETRY_SHARE);
  }

  isResting(host: string, nowMs: number): boolean {
    return this.refusedWithin(host, HOST_RATE_LIMIT_PAUSE_MS, nowMs);
  }

  private refusedWithin(host: string, windowMs: number, nowMs: number): boolean {
    return nowMs - (this.refusedAtMs.get(host) ?? Number.NEGATIVE_INFINITY) < windowMs;
  }
}
