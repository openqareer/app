import type { ConfirmReport } from './bulkConfirm';
import { detailTextSourceFor } from './detailTextSources';
import type { FailureLog, FailureReport } from './textFillFailures';
import type { LaneReport } from './textLanes';

/** `offline` — отказ сети: считается неудачей такта, но не карточки, и обрывает порцию площадки. */
export type Outcome = 'loaded' | 'gone' | 'failed' | 'throttled' | 'offline';

export interface FamilyCounts {
  readonly requested: number;
  readonly loaded: number;
  readonly gone: number;
  readonly failed: number;
  readonly throttled: number;
}

/** Состояние ворот массового прохода: почему он стоит (флаг, WAL, место). */
export interface TextFillGate {
  /** Цикл событий процесса не стоял долго: иначе запросы дозаполнения обрываются по таймауту. */
  readonly calm: boolean;
  readonly flag: boolean;
  readonly wal: boolean;
  readonly room: boolean;
  readonly walMb: number;
  /** B878: идёт перенос строк базы, массовое заполнение ждёт. */
  readonly moving?: boolean;
}

export interface WorkdayDescriptionReport extends Partial<FailureReport> {
  /** B891: то же по семействам источников (`ats-oracle`, `ats-workday`…). */
  readonly byFamily?: Readonly<Record<string, FamilyCounts>>;
  readonly gate?: TextFillGate;
  /** B886: места в работе: сколько занято до такта и кому достались свободные. */
  readonly lanes?: LaneReport;
  /** B911: одиночные проверки карточек, пропавших из пачки, за такт. */
  readonly confirm?: ConfirmReport;
  /** B911: сколько хостов ждут после молчания. */
  readonly pausedHosts?: number;
  /** Ворота сменили состояние с прошлого такта: такт попадает в журнал и без работы. */
  readonly gateChanged?: boolean;
  readonly requested: number;
  readonly loaded: number;
  readonly gone: number;
  readonly failed: number;
  /** Ответы 429: источник поставлен на паузу, запись не считается неудачной. */
  readonly throttled: number;
}

export function familyOf(sourceId: string): string {
  return detailTextSourceFor(sourceId)?.family?.id ?? sourceId.split('-').slice(0, 2).join('-');
}

export function countByFamily(
  sources: readonly string[],
  outcomes: readonly (readonly Outcome[])[],
): Readonly<Record<string, FamilyCounts>> {
  const total: Record<string, FamilyCounts> = {};
  outcomes.forEach((list, index) => {
    const family = familyOf(sources[index] ?? '');
    const now = total[family] ?? { requested: 0, loaded: 0, gone: 0, failed: 0, throttled: 0 };
    total[family] = {
      requested: now.requested + list.length,
      loaded: now.loaded + list.filter((o) => o === 'loaded').length,
      gone: now.gone + list.filter((o) => o === 'gone').length,
      failed: now.failed + list.filter((o) => o === 'failed' || o === 'offline').length,
      throttled: now.throttled + list.filter((o) => o === 'throttled').length,
    };
  });
  return total;
}

export function tickReport(
  sources: readonly string[],
  outcomes: readonly (readonly Outcome[])[],
  parts: {
    readonly failures: Partial<FailureReport>;
    readonly gate: { readonly gate: TextFillGate; readonly gateChanged: boolean };
    readonly lanes: LaneReport | undefined;
    readonly confirmed: ConfirmReport;
    readonly pausedHosts: number;
  },
): WorkdayDescriptionReport {
  const flat = outcomes.flat();
  const count = (...kinds: Outcome[]) => flat.filter((o) => kinds.includes(o)).length;
  return {
    byFamily: countByFamily(sources, outcomes),
    ...parts.failures,
    ...parts.gate,
    ...(parts.lanes ? { lanes: parts.lanes } : {}),
    ...(parts.confirmed.checked > 0 ? { confirm: parts.confirmed } : {}),
    ...(parts.pausedHosts > 0 ? { pausedHosts: parts.pausedHosts } : {}),
    requested: flat.length,
    loaded: count('loaded'),
    gone: count('gone'),
    failed: count('failed', 'offline'),
    throttled: count('throttled'),
  };
}

export function readGate(
  state:
    | {
        readonly wal: boolean;
        readonly room: boolean;
        readonly walMb: number;
        readonly moving?: boolean;
      }
    | undefined,
  calm: boolean,
  flag: boolean,
): TextFillGate {
  return {
    calm,
    flag,
    wal: state?.wal ?? true,
    room: state?.room ?? true,
    walMb: state?.walMb ?? 0,
    ...(state?.moving ? { moving: true } : {}),
  };
}

/** Помнит состояние ворот прошлого такта: смена попадает в журнал и без работы. */
export class GateChanges {
  private lastKey = '';

  report(gate: TextFillGate): { gate: TextFillGate; gateChanged: boolean } {
    const key = `${gate.flag}|${gate.wal}|${gate.room}|${gate.calm}|${gate.moving ?? false}`;
    const gateChanged = key !== this.lastKey;
    this.lastKey = key;
    return { gate, gateChanged };
  }
}

export const emptyTick = (): WorkdayDescriptionReport => ({
  requested: 0,
  loaded: 0,
  gone: 0,
  failed: 0,
  throttled: 0,
});

/** Площадка упала целиком: такт считает это неудачей и идёт дальше. */
export function scanFailed(failures: FailureLog, sourceId: string): Outcome[] {
  failures.add(sourceId, 'scan_failed');
  return ['failed'];
}
