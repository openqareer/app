import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchHhVacancies } from '../connectors/hhVacancySearch';
import { searchRemotiveVacancies } from '../connectors/remotiveVacancySearch';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { atsBoardContract } from './atsBoardAdapters';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import { readResumablePages, useReadingPositions } from './readingPosition';

const PAGE = 2;
const MINUTE = 60_000;

/** Пять страниц по две записи; каждая страница «занимает» заданное время. */
function board(pageMs: number, total = 10, failAt?: number) {
  let clock = 0;
  const asked: number[] = [];
  return {
    asked,
    now: () => clock,
    readPage: async (page: number) => {
      asked.push(page);
      if (page === failAt) throw new Error('boom');
      clock += pageMs;
      const rows = [page * PAGE, page * PAGE + 1].filter((n) => n < total);
      return { rows, total };
    },
  };
}

const read = (id: string, b: ReturnType<typeof board>) =>
  readResumablePages({
    sourceId: id,
    pageSize: PAGE,
    readPage: b.readPage,
    idOf: (row) => row,
    now: b.now,
  });

let dir: string | undefined;
afterEach(() => {
  useReadingPositions(':memory:');
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('чтение с места остановки (B911)', () => {
  it('в срок читает всё и неполным не считается', async () => {
    useReadingPositions(':memory:');
    const result = await read('s', board(1));
    expect(result).toEqual({ rows: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], partial: false });
  });

  it('по сроку отдаёт прочитанное, дальше идёт с того же места, после конца — сначала', async () => {
    useReadingPositions(':memory:');
    const first = await read('s', board(2 * MINUTE));
    expect(first).toEqual({ rows: [0, 1, 2, 3, 4, 5], partial: true });

    const tail = board(2 * MINUTE);
    const second = await read('s', tail);
    expect(tail.asked).toEqual([3, 4]);
    // Куски сложились, но полным такой обход не считается.
    expect(second).toEqual({ rows: [6, 7, 8, 9], partial: true });

    const again = board(1);
    expect((await read('s', again)).partial).toBe(false);
    expect(again.asked[0]).toBe(0);
  });

  it('место переживает перезапуск процесса', async () => {
    dir = mkdtempSync(join(tmpdir(), 'position-'));
    useReadingPositions(join(dir, 'pool.db'));
    await read('s', board(2 * MINUTE));
    useReadingPositions(':memory:');
    useReadingPositions(join(dir, 'pool.db'));
    const tail = board(1);
    await read('s', tail);
    expect(tail.asked[0]).toBe(3);
  });

  it('сбой посреди списка запоминает страницу, сбой на ней же при продолжении — сначала', async () => {
    useReadingPositions(':memory:');
    expect((await read('s', board(1, 10, 2))).rows).toEqual([0, 1, 2, 3]);
    await expect(read('s', board(1, 10, 2))).rejects.toThrow('boom');
    const again = board(1);
    await read('s', again);
    expect(again.asked[0]).toBe(0);
  });

  it('место за концом укоротившегося списка: читает сначала', async () => {
    useReadingPositions(':memory:');
    await read('s', board(2 * MINUTE));
    const shrunk = board(1, 4);
    expect(await read('s', shrunk)).toEqual({ rows: [0, 1, 2, 3], partial: false });
    expect(shrunk.asked).toEqual([3, 0, 1]);
  });

  it('записей пришло меньше, чем насчитала площадка: чтение неполное', async () => {
    useReadingPositions(':memory:');
    const holey = async (page: number) => ({
      rows: page === 0 ? [0, 1] : page === 1 ? [2] : [],
      total: 10,
    });
    const result = await readResumablePages({
      sourceId: 's',
      pageSize: PAGE,
      readPage: holey,
      idOf: (row) => row,
    });
    expect(result).toEqual({ rows: [0, 1, 2], partial: true });
  });

  it('три чтения подряд без конца списка пишут событие с числом страниц и местом', async () => {
    useReadingPositions(':memory:');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    for (let i = 0; i < 2; i += 1) await read('s', board(3 * MINUTE, 1_000));
    expect(warn).not.toHaveBeenCalled();
    await read('s', board(3 * MINUTE, 1_000));
    expect(JSON.parse(String(warn.mock.calls[0]![0]))).toEqual({
      msg: 'source-read-unfinished',
      sourceId: 's',
      reads: 3,
      pages: 2,
      position: 6,
    });
  });

  it('Dayforce: длинная доска отдаётся частями и продолжается со следующей страницы', async () => {
    useReadingPositions(':memory:');
    let clock = Date.parse('2026-12-24T00:00:00Z');
    vi.spyOn(Date, 'now').mockImplementation(() => clock);
    const starts: number[] = [];
    vi.stubGlobal('fetch', async (url: string, init?: { body?: string }) => {
      if (url.endsWith('/csrf')) return Response.json({ csrfToken: 't' });
      const start = (JSON.parse(init!.body!) as { paginationStart: number }).paginationStart;
      starts.push(start);
      clock += 4 * MINUTE;
      return Response.json({
        maxCount: 100,
        jobPostings: [{ jobPostingId: start + 1, jobTitle: `Engineer ${start}` }],
      });
    });
    const id = 'ats-dayforce-tmn/candidateportal';
    const source = {
      id,
      name: 'TMN',
      type: 'json_api',
      enabled: true,
      targetUrl: atsBoardContract('dayforce').endpoint('tmn/candidateportal'),
      refreshIntervalMinutes: 60,
      itemsFoundTotal: 0,
      itemsActiveTotal: 0,
    } as VacancySourceConfig;
    const fetcher = buildMultiSourceFetcher(searchHhVacancies, searchRemotiveVacancies);

    await expect(fetcher(source)).resolves.toMatchObject({ partial: true });
    await fetcher(source);
    expect(starts).toEqual([0, 25, 50, 75]);
  });
});

describe('занятая база и сдвиг списка (B911)', () => {
  const locked = () => {
    dir = mkdtempSync(join(tmpdir(), 'position-'));
    const path = join(dir, 'pool.db');
    const other = new DatabaseSync(path);
    other.exec('PRAGMA journal_mode = WAL');
    return { path, other };
  };

  it.each([
    ['таблица уже есть', true],
    ['таблицы ещё нет', false],
  ])('пишущий держит базу (%s): улов отдаётся неполным без долгой стоянки', async (_, warm) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { path, other } = locked();
    useReadingPositions(path);
    if (warm) await read('warm', board(1));
    other.exec('BEGIN IMMEDIATE');
    const started = Date.now();
    const result = await read('s', board(2 * MINUTE));
    expect(Date.now() - started).toBeLessThan(1_000);
    expect(result).toEqual({ rows: [0, 1, 2, 3, 4, 5], partial: true });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toContain('source-read-position-failed');
    other.exec('ROLLBACK');
    other.close();
  });

  it('полное чтение без сохранённого места в базу не пишет и остаётся полным', async () => {
    const { path, other } = locked();
    useReadingPositions(path);
    await read('warm', board(1));
    other.exec('BEGIN IMMEDIATE');
    expect((await read('s', board(1))).partial).toBe(false);
    other.exec('ROLLBACK');
    other.close();
  });

  it('дубль на стыке страниц: сумма сходится, а разных записей меньше — неполно', async () => {
    useReadingPositions(':memory:');
    const pages = [
      [0, 1],
      [1, 3],
    ];
    const result = await readResumablePages({
      sourceId: 'shifted',
      pageSize: PAGE,
      readPage: async (page) => ({ rows: pages[page] ?? [], total: 4 }),
      idOf: (row) => row,
    });
    expect(result).toEqual({ rows: [0, 1, 1, 3], partial: true });
  });
});
