import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { buildLlmsTxt } from '../../shared/aeoSurface';
import {
  LANDING_STATS_SNAPSHOT,
  applyLandingStats,
  landingTokenStats,
  type LandingStats,
} from '../../shared/landingStats';
import { LandingPage } from '../../src/features/site/LandingPage';
import { LANDING_STATS_TABLE_SQL, readLandingStats } from './landingStatsJob';
import { landingStatsRowIsCurrent } from './landingStatsRow';
import { getLandingStats, resetLandingStats, setLandingStats } from './landingStatsCache';

/**
 * B890 (20.12, после выкатки): прежняя строка `landing_stats` была отбракована, а страницы взяли
 * встроенный снимок от 26.10 и час показывали 712 000. Встроенный снимок чисел не несёт, а строка
 * прежнего формата отдаёт то, что в ней верно.
 */
const ROWS = Array.from({ length: 7 }, (_, index) => ({
  title: `Бухгалтер ${index}`,
  salary: '1',
  country: 'Россия',
}));

function databaseWith(payload: unknown): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec(LANDING_STATS_TABLE_SQL);
  database
    .prepare("INSERT INTO landing_stats (id, payload, updated_at) VALUES (1, ?, '2026-12-20')")
    .run(JSON.stringify(payload));
  return database;
}

const OLD_ROW = {
  activeCount: 2_582_476,
  sourceCount: 179_948,
  remoteCount: 140_000,
  updatedAt: '2026-12-20',
  vacancies: ROWS,
  reach: { companies: 175_536, newToday: 11_391 },
};

const flat = (html: string) => html.replace(/<[^>]+>/gu, ' ').replace(/\s+/gu, ' ');

function renderPage(stats: LandingStats): string {
  const prerendered = renderToStaticMarkup(
    createElement(LandingPage, { onNavigate: () => {}, stats: landingTokenStats() }),
  );
  const served = applyLandingStats(prerendered, stats);
  expect(served).not.toContain('%%OQ_');
  return flat(served);
}

const STALE = /712[\s\u00a0\u202f]?000/u;

describe('B890: переход со строки прежнего формата', () => {
  it('встроенный снимок не несёт чисел', () => {
    expect(LANDING_STATS_SNAPSHOT.activeCount).toBe(0);
    expect(LANDING_STATS_SNAPSHOT.sourceCount).toBe(0);
    expect(LANDING_STATS_SNAPSHOT.remoteCount).toBe(0);
    expect(LANDING_STATS_SNAPSHOT.reach).toBeUndefined();
  });

  it('строка прежнего формата отдаёт верное и скрывает недостающее', () => {
    const stats = readLandingStats(databaseWith(OLD_ROW));
    expect(stats).not.toBeNull();
    expect(stats?.activeCount).toBe(2_582_476);
    expect(stats?.updatedAt).toBe('2026-12-20');
    expect(stats?.sourceCount).toBe(0);
    expect(stats?.reach).toBeUndefined();
  });

  it('прежний формат узнаётся, текущий и пустая база — нет', () => {
    expect(landingStatsRowIsCurrent(databaseWith(OLD_ROW))).toBe(false);
    const current = { ...OLD_ROW, reach: { companies: 1, sources: 2, newToday: 3 }, feedIntl: [] };
    expect(landingStatsRowIsCurrent(databaseWith(current))).toBe(true);
    // B926: строка без ленты других языков пересчитывается сразу после выката.
    const { feedIntl: _none, ...beforeB926 } = current;
    expect(landingStatsRowIsCurrent(databaseWith(beforeB926))).toBe(false);
    expect(landingStatsRowIsCurrent(new DatabaseSync(':memory:'))).toBe(false);
  });

  it('пока живого числа нет: строка без числа, чипов нет, в llms.txt строки нет', () => {
    resetLandingStats();
    const before = renderPage(getLandingStats());
    expect(before).not.toMatch(STALE);
    expect(before).toContain('с сайтов работодателей');
    expect(buildLlmsTxt(getLandingStats())).not.toMatch(
      /712[\s\u00a0\u202f]?000|Открытых вакансий/u,
    );
  });

  it('строка прежнего формата + новый код: на странице живое число, нигде нет 712 000', () => {
    resetLandingStats();
    const stats = readLandingStats(databaseWith(OLD_ROW));
    if (stats) setLandingStats(stats);
    const after = renderPage(getLandingStats());
    expect(after).toContain('2 582 476'); // flat() folds the no-break space
    expect(after).not.toMatch(STALE);
    expect(buildLlmsTxt(getLandingStats())).toContain('2\u00a0582\u00a0476');
    resetLandingStats();
  });
});
