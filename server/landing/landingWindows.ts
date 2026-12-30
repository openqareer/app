/**
 * B1000: как главная читает окнами. Прод 28.12: один запрос по 2,9 млн карточек держал снимок 366 с,
 * и журнал записи вырос с 260 до 1 088 МБ. В фазах, где окна уже были, он дошёл до 894 МБ: сброс ждёт
 * читателя 250 мс раз в 15 с, а зазор между окнами был 10 мс.
 *
 * Данные меняются между окнами. Верхний rowid берётся в начале прохода: карточка, добавленная позже,
 * ждёт следующего расчёта; правка строки её rowid не меняет; снятая считается, если её окно уже прошло.
 * Если за проход удалены самые верхние строки, SQLite выдаёт их rowid снова: такая новая карточка
 * попадёт в этот расчёт, а удалённая и созданная заново может посчитаться дважды.
 * Допуск: число отличается от среза одного мига не больше чем на число карточек, изменившихся за проход.
 */
import { statSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import type { WindowedReadOptions, WindowRead } from '../data/windowedRead';

/** Цель окна только у главной; прочие читатели `readInWindows` берут общую. */
export const LANDING_WINDOW_TARGET_MS = 500;
/** С этого размера файла WAL обслуживание пробует его сбросить (`walCheckpointer`). */
export const WAL_WIDE_GAP_FROM_MB = 256;
/** Не короче ожидания сброса (`checkpointInWorker`, 250 мс): иначе он зазор не застаёт. */
export const WAL_WIDE_GAP_MS = 250;
export const WAL_NARROW_GAP_MS = 10;

/**
 * Прод 30.12: средняя порция зарплат 5,4 тыс. rowid (3,93 млн на 725 окон) идёт 0,27 с, а самая долгая
 * шла 2,2 с. Вероятная причина: зарплата читается из JSON кластера, и плотный участок стоит в разы
 * дороже. Предел выше средней порции, поэтому режет только разросшиеся.
 */
export const SALARY_MAX_WINDOW_ROWS = 8_000;
/** Столько снимок может держаться по приёмке B1000; окна дольше журнал считает отдельно. */
export const SLOW_WINDOW_MS = 2_000;

const BYTES_PER_MB = 1_048_576;

/** Окна прохода для журнала: сколько, самое долгое и сколько всего ждали между ними. */
export interface WindowTotals {
  readonly count: number;
  readonly maxMs: number;
  readonly gapMs: number;
  /** Окна дольше `SLOW_WINDOW_MS`. */
  readonly slow: number;
  /** Где было самое долгое окно; нет, если фаза окнами не читала. */
  readonly longest?: WindowPlace;
}

/** Начало окна, таблица, начальный rowid и размер порции. */
export interface WindowPlace {
  readonly at: string;
  readonly table: string;
  readonly after: number;
  readonly rows: number;
}

export const NO_WINDOWS: WindowTotals = { count: 0, maxMs: 0, gapMs: 0, slow: 0 };

/** `OPENQAREER_LANDING_WINDOWS=off` возвращает прежние запросы, цель окна и зазор. */
export function landingWindowsOn(
  value: string | undefined = process.env.OPENQAREER_LANDING_WINDOWS,
): boolean {
  return value !== 'off';
}

/** Предел порции фазы; с `off` его нет, как и прочих правок B1000. */
export function phaseMaxRows(
  phase: string,
  value: string | undefined = process.env.OPENQAREER_LANDING_WINDOWS,
): number | undefined {
  return phase === 'salary' && landingWindowsOn(value) ? SALARY_MAX_WINDOW_ROWS : undefined;
}

/** Зазор после окна: широкий, пока файл WAL большой и его ждут сбросить. */
export function walGapMs(path: string | null): number {
  if (!path) return WAL_NARROW_GAP_MS;
  const size = statSync(`${path}-wal`, { throwIfNoEntry: false })?.size ?? 0;
  return size >= WAL_WIDE_GAP_FROM_MB * BYTES_PER_MB ? WAL_WIDE_GAP_MS : WAL_NARROW_GAP_MS;
}

const gapCell = new Int32Array(new SharedArrayBuffer(4));

/** Настройки окон главной; undefined — выключено. Заданное в `base` важнее. */
export function landingWindowOptions(
  database: DatabaseSync,
  base: WindowedReadOptions = {},
  value: string | undefined = process.env.OPENQAREER_LANDING_WINDOWS,
): WindowedReadOptions | undefined {
  if (!landingWindowsOn(value)) return undefined;
  const path = database.location();
  return {
    targetMs: LANDING_WINDOW_TARGET_MS,
    pause: () => void Atomics.wait(gapCell, 0, 0, walGapMs(path)),
    ...base,
  };
}

/** Добавляет к настройкам счёт окон; `add` получает итог каждого окна. */
export function countingWindows(
  options: WindowedReadOptions,
  add: (window: WindowTotals) => void,
): WindowedReadOptions {
  return {
    ...options,
    onWindow: (window) => {
      options.onWindow?.(window);
      add(windowTotals(window));
    },
  };
}

export function windowTotals(window: WindowRead): WindowTotals {
  const { ms, gapMs, startedAtMs, table, after, rows } = window;
  return {
    count: 1,
    maxMs: ms,
    gapMs,
    slow: ms > SLOW_WINDOW_MS ? 1 : 0,
    longest: { at: new Date(startedAtMs).toISOString(), table, after, rows },
  };
}

export function addWindows(left: WindowTotals, right: WindowTotals): WindowTotals {
  const longest = (right.maxMs > left.maxMs ? right.longest : left.longest) ?? right.longest;
  return {
    count: left.count + right.count,
    maxMs: Math.max(left.maxMs, right.maxMs),
    gapMs: left.gapMs + right.gapMs,
    slow: left.slow + right.slow,
    ...(longest ? { longest } : {}),
  };
}
