/**
 * B927: быстрая часть сводки главной — число за 24 часа и ленты. Полный пересчёт идёт около
 * двадцати минут и обрывается выкатками, а эти числа читаются за секунды, поэтому обновляются сами.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { LandingStats } from '../../shared/landingStats';
import { type LandingFeeds, readLandingFeeds } from './landingFeedRead';
import { readNewToday } from './landingReach';

export interface FreshLanding extends LandingFeeds {
  readonly newToday: number;
}

/** Только чтение; undefined, пока каталога нет. */
export function computeFreshLanding(database: DatabaseSync, now: Date): FreshLanding | undefined {
  const newToday = readNewToday(database, now);
  if (newToday === undefined) return undefined;
  return { newToday, ...readLandingFeeds(database, now) };
}

function merged(stats: LandingStats, fresh: FreshLanding): LandingStats | null {
  if (!stats.reach) return null;
  const { newToday, feed, feedIntl } = fresh;
  return { ...stats, reach: { ...stats.reach, newToday }, feed, feedIntl };
}

/**
 * Подменяет свежие поля в строке полного пересчёта; дату строки не трогает. Чтение и запись в
 * одной транзакции, чтобы не затереть только что записанный полный пересчёт.
 */
export function writeFreshLanding(database: DatabaseSync, fresh: FreshLanding): boolean {
  const exists = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'landing_stats'")
    .get();
  if (!exists) return false;
  database.exec('BEGIN IMMEDIATE');
  try {
    const row = database.prepare('SELECT payload FROM landing_stats WHERE id = 1').get() as
      { payload: string } | undefined;
    const next = row ? merged(JSON.parse(row.payload) as LandingStats, fresh) : null;
    if (next) {
      database
        .prepare('UPDATE landing_stats SET payload = ? WHERE id = 1')
        .run(JSON.stringify(next));
    }
    database.exec('COMMIT');
    return next !== null;
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
}
