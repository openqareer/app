import type { WorkdayDescriptionReport } from '../vacancies/workdayDescriptions';

export type { WorkdayDescriptionReport };

type LogLine = (fields: Record<string, unknown>, message: string) => void;

const HOUR_MS = 60 * 60_000;
const EVERY_MS = 10 * 60_000;

/** Что мешало тактам: закрытые ворота, занятые места, пустая очередь или ничего (`worked`). */
type TickState =
  | 'flag_off'
  | 'no_room'
  | 'wal'
  | 'moving'
  | 'loop_stall'
  | 'lanes_full'
  | 'no_requests'
  | 'worked';

export interface TextFillHour {
  /** Текстов за последний час по семействам источников. */
  readonly loadedByFamily: Readonly<Record<string, number>>;
  readonly loaded: number;
  readonly requested: number;
  /** Сколько мест в работе за час досталось каждой площадке. */
  readonly lanesByFamily?: Readonly<Record<string, number>>;
  /** B911: хостов на паузе к концу часа. */
  readonly pausedHosts?: number;
  /** Сколько минут покрывает сводка: после перезапуска меньше часа. */
  readonly minutes: number;
  readonly ticks: Readonly<Partial<Record<TickState, number>>>;
}

interface Tick {
  readonly at: number;
  readonly requested: number;
  readonly loaded: Readonly<Record<string, number>>;
  readonly given?: Readonly<Record<string, number>>;
  readonly state: TickState;
}

function stateOf({ gate, lanes, requested }: WorkdayDescriptionReport): TickState {
  if (gate && !gate.flag) return 'flag_off';
  if (gate && !gate.room) return 'no_room';
  if (gate && !gate.wal) return 'wal';
  if (gate?.moving) return 'moving';
  if (gate && !gate.calm) return 'loop_stall';
  if (requested > 0) return 'worked';
  const busy = Object.values(lanes?.busy ?? {}).reduce((sum, count) => sum + count, 0);
  return lanes && busy >= lanes.max ? 'lanes_full' : 'no_requests';
}

function loadedOf(report: WorkdayDescriptionReport): Record<string, number> {
  return Object.fromEntries(
    Object.entries(report.byFamily ?? {})
      .filter(([, counts]) => counts.loaded > 0)
      .map(([family, counts]) => [family, counts.loaded]),
  );
}

function summed<K extends string>(records: readonly Readonly<Partial<Record<K, number>>>[]) {
  const total: Partial<Record<K, number>> = {};
  for (const record of records)
    for (const [key, count] of Object.entries(record) as [K, number][])
      total[key] = (total[key] ?? 0) + count;
  return total;
}

/** Строка такта: отказ записи поднимает её до предупреждения. */
export function logTextFillTick(
  report: WorkdayDescriptionReport,
  log: { info: LogLine; warn: LogLine },
): void {
  const level = report.writeErrors?.length ? 'warn' : 'info';
  log[level]({ ...report }, 'vacancy-workday-description-tick');
}

/** B886: темп дочитки текста и причина простоя за час — одной строкой журнала раз в 10 минут. */
export class TextFillSummary {
  private ticks: readonly Tick[] = [];
  private startedAt: number | undefined;
  private loggedAt = 0;

  log(report: WorkdayDescriptionReport, log: { info: LogLine }, now: number = Date.now()): void {
    const hour = this.record(report, now);
    if (hour) log.info({ ...hour }, 'vacancy-text-fill-hour');
  }

  record(report: WorkdayDescriptionReport, now: number): TextFillHour | undefined {
    if (this.startedAt === undefined) {
      this.startedAt = now;
      this.loggedAt = now;
    }
    const tick: Tick = {
      at: now,
      requested: report.requested,
      loaded: loadedOf(report),
      ...(report.lanes ? { given: report.lanes.given } : {}),
      state: stateOf(report),
    };
    this.ticks = [...this.ticks.filter(({ at }) => at > now - HOUR_MS), tick];
    if (now - this.loggedAt < EVERY_MS) return undefined;
    this.loggedAt = now;
    const loadedByFamily = summed(this.ticks.map(({ loaded }) => loaded)) as Record<string, number>;
    const given = this.ticks.flatMap((entry) => (entry.given ? [entry.given] : []));
    return {
      ...(report.pausedHosts ? { pausedHosts: report.pausedHosts } : {}),
      ...(given.length > 0 ? { lanesByFamily: summed(given) as Record<string, number> } : {}),
      loadedByFamily,
      loaded: Object.values(loadedByFamily).reduce((sum, count) => sum + count, 0),
      requested: this.ticks.reduce((sum, { requested }) => sum + requested, 0),
      minutes: Math.round(Math.min(HOUR_MS, now - this.startedAt) / 60_000),
      ticks: summed(this.ticks.map(({ state }) => ({ [state]: 1 }) as Record<TickState, number>)),
    };
  }
}
