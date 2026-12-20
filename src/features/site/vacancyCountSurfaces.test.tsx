import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LANDING_STATS_SNAPSHOT, applyLandingStats, landingTokenStats, type LandingStats } from '../../../shared/landingStats';
import { formatVacancyCount } from '../../../shared/vacancyCount';
import { buildLlmsTxt } from '../../../shared/aeoSurface';
import { countLabel } from '../../../server/vacancies/catalogCopy';
import { FaqPage } from './FaqPage';
import { LandingPage } from './LandingPage';

/**
 * B890: the landing, «Вопросы», llms.txt and the catalog name one number. They
 * all read the same snapshot and format it by the same function.
 */
const STATS: LandingStats = {
  ...LANDING_STATS_SNAPSHOT,
  activeCount: 1_993_764,
  remoteCount: 116_004,
  sourceCount: 177_141,
  updatedAt: '2026-12-20',
  reach: { companies: 223_641, sources: 177_141, newToday: 4_321 },
};
const NUMBER = formatVacancyCount(STATS.activeCount);
const flat = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gu, ' ')
    .replace(/<[^>]+>/gu, ' ')
    .replace(/[ \t\r\n]+/gu, ' ');

describe('B890: one vacancy number on every surface', () => {
  it('formats with one rule: exact, grouped, narrow no-break space', () => {
    expect(NUMBER).toBe('1\u202f993\u202f764');
    expect(countLabel(STATS.activeCount)).toBe(`${NUMBER} вакансии`);
  });

  it('shows it on the landing hero', () => {
    const html = renderToStaticMarkup(<LandingPage onNavigate={vi.fn()} session={null} stats={STATS} />);
    expect(flat(html)).toContain(NUMBER);
  });

  it('shows it in «Вопросы»', () => {
    const html = renderToStaticMarkup(<FaqPage onNavigate={vi.fn()} stats={STATS} />);
    expect(flat(html)).toContain(`${NUMBER} активных вакансий`);
  });

  it('shows it in llms.txt, and names the sources and the new vacancies by the same snapshot', () => {
    const text = buildLlmsTxt(STATS);
    expect(text).toContain(NUMBER);
    expect(text).toContain(formatVacancyCount(STATS.sourceCount));
  });

  it('the prerendered tokens resolve to the same number', () => {
    const prerendered = renderToStaticMarkup(
      <LandingPage onNavigate={vi.fn()} session={null} stats={landingTokenStats()} />,
    );
    expect(flat(applyLandingStats(prerendered, STATS))).toContain(NUMBER);
    expect(flat(applyLandingStats(prerendered, { ...STATS, activeCount: 7_654_321 }))).toContain(
      formatVacancyCount(7_654_321),
    );
  });
});

/** Files that may read a vacancy total; every other reader must go through the snapshot. */
const TOTAL_READERS = [
  'server/vacancies/vacancyPoolStore.ts',
  'server/landing/landingStatsCache.ts',
  'server/landing/landingStatsJob.ts', // writes the snapshot
  'server/landing/landingReach.ts',
  'server/vacancies/sqliteVacancyPoolStore.ts', // storage of the old totals tables
  'server/vacancies/multiSourceVacancyEngine.ts',
  'server/vacancies/memoryVacancyPoolStore.ts',
  'server/vacancies/catalogTotalsTable.ts',
  'server/routes/matchedVacancyList.ts', // the personal «из N» summary of a signed-in match list
  'server/routes/matchedVacancyRoutes.ts',
  'server/maintenance/maintenanceWorker.ts',
];

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== 'node_modules') sources(path, out);
    } else if (/\.tsx?$/u.test(name) && !/\.test\.tsx?$/u.test(name)) out.push(path);
  }
  return out;
}

describe('B890: no place takes the vacancy total from anywhere but the snapshot', () => {
  const root = join(__dirname, '..', '..', '..');
  const files = ['server', 'shared', 'src'].flatMap((dir) => sources(join(root, dir)));

  it('reads the old totals tables only where they are written or served to a personal list', () => {
    const readers = files
      .filter((file) => /catalog_totals|catalog_entries_total|readCatalogEntriesTotal|readCatalogTotals/u.test(readFileSync(file, 'utf8')))
      .map((file) => relative(root, file));
    for (const file of readers) expect(TOTAL_READERS, file).toContain(file);
  });

  it('has no second, rounded way to write a vacancy total', () => {
    const offenders = files
      .filter((file) => /formatPoolCount/u.test(readFileSync(file, 'utf8')))
      .map((file) => relative(root, file));
    expect(offenders).toEqual([]);
  });

  it('serves the root catalog total from the snapshot', () => {
    const routes = readFileSync(join(root, 'server/routes/vacancyCatalogRoutes.ts'), 'utf8');
    expect(routes).toMatch(/loadedVacancyTotal\(\)/u);
  });
});
