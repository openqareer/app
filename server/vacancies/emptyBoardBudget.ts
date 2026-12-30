import type { GoneStore } from './platforms/goneStore';

/**
 * B985: пределы пути пустых досок. Сбой или блокировка площадки выглядит как много пустых досок
 * сразу: снятое за сутки и спрошенное за 15 минут ограничено на все доски вместе. Счёт лежит в
 * файле рядом с базой и переживает перезапуск.
 */
export const EMPTY_BOARD_REMOVALS_PER_DAY = 1_500;
export const EMPTY_BOARD_PAGES_PER_TICK = 300;
const PAGES_WINDOW_MS = 15 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/** Страниц за 15 минут; 0 выключает весь путь пустых досок, неразборчивое значение — тоже. */
export function emptyBoardPagesPerTick(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.OPENQAREER_EMPTY_BOARD_PAGES ?? EMPTY_BOARD_PAGES_PER_TICK);
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

/** Сутки (UTC) и окна по 15 минут: счёт другого периода не в счёт. */
const spent = (store: GoneStore, name: string, period: number): number =>
  store.get(`${name}_period`) === period ? (store.get(name) ?? 0) : 0;

function spend(store: GoneStore, name: string, period: number, used: number): void {
  store.set(`${name}_period`, period);
  store.set(name, used);
  store.flush();
}

const held = (limit: string, sourceId: string, cards: number): false => {
  console.info(JSON.stringify({ event: 'empty_board_limit', limit, sourceId, cards }));
  return false;
};

/** Выключенный путь не заказывает проверок и не снимает по уже полученным ответам. */
export function emptyBoardsOff(sourceId: string, cards: number): boolean {
  if (emptyBoardPagesPerTick() > 0) return false;
  held('off', sourceId, cards);
  return true;
}

/** Списывает снятие доски целиком; не помещается в сутки — доска остаётся целой. */
export function takeRemovalRoom(
  store: GoneStore,
  sourceId: string,
  cards: number,
  nowMs: number,
): boolean {
  const day = Math.floor(nowMs / DAY_MS);
  const used = spent(store, 'removed', day) + cards;
  if (used > EMPTY_BOARD_REMOVALS_PER_DAY) return held('removals_per_day', sourceId, cards);
  spend(store, 'removed', day, used);
  return true;
}

/** Проверку начинают, только когда все страницы доски помещаются в окно. */
export function takePagesRoom(
  store: GoneStore,
  sourceId: string,
  pages: number,
  nowMs: number,
): boolean {
  const used = spent(store, 'pages', Math.floor(nowMs / PAGES_WINDOW_MS)) + pages;
  return used <= emptyBoardPagesPerTick() || held('pages_per_15_min', sourceId, pages);
}

export function notePageAsked(store: GoneStore, nowMs: number): void {
  const window = Math.floor(nowMs / PAGES_WINDOW_MS);
  spend(store, 'pages', window, spent(store, 'pages', window) + 1);
}
