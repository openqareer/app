import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { readJazzhrCards } from './jazzhrBoard';
import { returnNewCards, takeNewCards } from './newCardPortion';
import { withinPaycomPortion } from './paycomBoardFetch';
import { useReadingPositions } from './readingPosition';

const DAY = 86_400_000;
const ENV = 'OPENQAREER_PAYCOM_NEW_CARDS_PER_DAY';
const JAZZHR_ENV = 'OPENQAREER_JAZZHR_NEW_CARDS_PER_DAY';
const BASE = 'https://acme.applytojob.com/apply';
const take = (platform: string, day: number, wanted = 1) =>
  takeNewCards(platform, ENV, 5, wanted, day * DAY);

function onDisk(run: (database: string) => void | Promise<void>) {
  return async () => {
    const directory = mkdtempSync(join(tmpdir(), 'portion-'));
    const database = join(directory, 'db.sqlite');
    useReadingPositions(database);
    try {
      await run(database);
    } finally {
      useReadingPositions(':memory:');
      rmSync(directory, { recursive: true, force: true });
    }
  };
}

/** Пока держится, записать в базу нельзя, читать можно. */
function busy(database: string) {
  const writer = new DatabaseSync(database);
  writer.exec('BEGIN IMMEDIATE');
  return () => {
    writer.exec('ROLLBACK');
    writer.close();
  };
}

function jazzhrBoard(count: number, day: number, clock = { ms: day * DAY }, cardMs = 0) {
  const links = Array.from({ length: count }, (_, i) => ({ id: `a${i}`, url: `${BASE}/a${i}` }));
  const items = links.map(
    ({ id }) => `<li class="list-group-item"><a href="${BASE}/${id}">Manager</a></li>`,
  );
  const fetchCard = vi.fn(async () => {
    clock.ms += cardMs;
    return '<html><div id="job-description">text</div></html>';
  });
  return {
    sourceId: 'ats-jazzhr-acme',
    sourceName: 'Acme',
    links,
    listingHtml: `<html><ul>${items.join('')}</ul></html>`,
    fetchCard,
    now: () => clock.ms,
  };
}

const vacancies = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: `v${i}` }) as UnifiedVacancy);

describe('B911: суточная порция новых вакансий', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it(
    'счёт переживает перезапуск и у каждой площадки свой',
    onDisk((database) => {
      vi.stubEnv(ENV, '3');
      expect(take('paycom', 900, 2)).toBe(2);

      useReadingPositions(database);

      expect(take('paycom', 900, 2)).toBe(1);
      expect(take('paycom', 900)).toBe(0);
      expect(take('jazzhr', 900)).toBe(1);
      expect(take('paycom', 901)).toBe(1);
    }),
  );

  it(
    'счёт не записался: новые не берём, они придут следующим чтением',
    onDisk((database) => {
      expect(take('paycom', 920)).toBe(1);
      const release = busy(database);

      expect(take('paycom', 920, 4)).toBe(0);

      release();
      expect(take('paycom', 920, 4)).toBe(4);
    }),
  );

  it(
    'занятая база и 300 новых на доске дают одну попытку записи',
    onDisk(async (database) => {
      expect(take('jazzhr', 930)).toBe(1);
      expect(take('paycom', 930)).toBe(1);
      const release = busy(database);
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const board = jazzhrBoard(300, 930);
      expect(await readJazzhrCards(board)).toMatchObject({ records: [], unread: 300 });
      expect(board.fetchCard).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledTimes(1);

      expect(withinPaycomPortion(vacancies(300), () => undefined, 930 * DAY)).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(2);
      release();
    }),
  );

  it(
    'не успели до срока: непрочитанное возвращается в порцию',
    onDisk(async () => {
      vi.stubEnv(JAZZHR_ENV, '10');
      const board = jazzhrBoard(6, 940, { ms: 940 * DAY }, 61_000);

      await readJazzhrCards(board);

      const opened = board.fetchCard.mock.calls.length;
      expect(opened).toBeLessThan(6);
      expect(takeNewCards('jazzhr', JAZZHR_ENV, 10, 99, 940 * DAY)).toBe(10 - opened);
    }),
  );

  it('возврат вчерашней порции сегодняшний счёт не трогает', () => {
    vi.stubEnv(ENV, '2');
    expect(take('paycom', 950, 2)).toBe(2);
    expect(take('paycom', 951, 2)).toBe(2);

    returnNewCards('paycom', 2, 950 * DAY);

    expect(take('paycom', 951)).toBe(0);
  });

  it('предел общий на две доски подряд, лежащие проходят всегда', () => {
    vi.stubEnv(ENV, '3');
    const none = () => undefined;
    const second = (id: string) => (id === 'v0' ? vacancies(1)[0] : undefined);

    expect(withinPaycomPortion(vacancies(2), none, 960 * DAY).map((v) => v.id)).toEqual([
      'v0',
      'v1',
    ]);
    expect(withinPaycomPortion(vacancies(4), second, 960 * DAY).map((v) => v.id)).toEqual([
      'v0',
      'v1',
    ]);
    expect(withinPaycomPortion(vacancies(4), second, 960 * DAY).map((v) => v.id)).toEqual(['v0']);
  });

  it('непонятное значение ключа оставляет порцию по умолчанию', () => {
    vi.stubEnv(ENV, 'all');
    expect(take('paycom', 910, 6)).toBe(5);
  });
});
