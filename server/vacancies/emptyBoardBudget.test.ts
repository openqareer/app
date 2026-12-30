import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  emptyBoardPagesPerTick,
  notePageAsked,
  takePagesRoom,
  takeRemovalRoom,
} from './emptyBoardBudget';
import { fileGoneStore, memoryGoneStore } from './platforms/goneStore';

const T = Date.UTC(2026, 11, 29, 10, 0);
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const quiet = () => vi.spyOn(console, 'info').mockImplementation(() => {});

describe('B985: не больше 1 500 снятых пустыми досками за сутки', () => {
  it('доска, которой не хватило, не списывается и ждёт следующих суток', () => {
    const info = quiet();
    const store = memoryGoneStore();
    expect(takeRemovalRoom(store, 'a', 1_400, T)).toBe(true);
    expect(takeRemovalRoom(store, 'b', 101, T + HOUR)).toBe(false);
    expect(takeRemovalRoom(store, 'c', 100, T + 2 * HOUR)).toBe(true);
    expect(takeRemovalRoom(store, 'b', 101, T + 24 * HOUR)).toBe(true);
    expect(info.mock.calls.map(([line]) => JSON.parse(String(line)))).toEqual([
      { event: 'empty_board_limit', limit: 'removals_per_day', sourceId: 'b', cards: 101 },
    ]);
  });
});

describe('B985: не больше 300 проверенных страниц за 15 минут', () => {
  const ask = (store: ReturnType<typeof memoryGoneStore>, pages: number) => {
    for (let n = 0; n < pages; n += 1) notePageAsked(store, T);
  };

  it('доска берётся, только если помещается целиком; следующее окно свободно', () => {
    quiet();
    const store = memoryGoneStore();
    ask(store, 250);
    expect(takePagesRoom(store, 'a', 51, T)).toBe(false);
    expect(takePagesRoom(store, 'a', 50, T)).toBe(true);
    expect(takePagesRoom(store, 'a', 51, T + 15 * MINUTE)).toBe(true);
  });

  it.each([
    [undefined, 300],
    ['120', 120],
    ['0', 0],
    ['много', 0],
  ])('настройка %s → %s', (value, expected) => {
    expect(emptyBoardPagesPerTick({ OPENQAREER_EMPTY_BOARD_PAGES: value })).toBe(expected);
  });
});

describe('B985: счётчики пределов переживают перезапуск', () => {
  it('новый процесс видит списанное', () => {
    quiet();
    const directory = mkdtempSync(join(tmpdir(), 'empty-budget-'));
    const path = join(directory, 'budget.json');
    try {
      const before = fileGoneStore(path);
      expect(takeRemovalRoom(before, 'a', 1_000, T)).toBe(true);
      for (let n = 0; n < 300; n += 1) notePageAsked(before, T);

      const after = fileGoneStore(path);
      expect(takeRemovalRoom(after, 'b', 600, T)).toBe(false);
      expect(takePagesRoom(after, 'b', 1, T)).toBe(false);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
