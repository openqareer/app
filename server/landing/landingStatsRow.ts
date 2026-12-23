/**
 * B890: reading the stored `landing_stats` row.
 *
 * A row written before B890 counted by another rule and has no `reach.sources`. It is not thrown
 * away (the page would fall back to a built-in reading): what is right in it is served, the fields
 * that were counted by the old rule are hidden, and the maintenance job rewrites it right after start.
 */
import type { DatabaseSync } from 'node:sqlite';
import { LANDING_VACANCY_ROWS, type LandingStats } from '../../shared/landingStats';

interface StoredReach {
  readonly sources?: unknown;
}

function reachIsCurrent(reach: StoredReach | undefined): boolean {
  return reach === undefined || typeof reach.sources === 'number';
}

/** The stats of a stored payload; null when it is not a landing reading at all. */
export function parseLandingStatsRow(payload: string): LandingStats | null {
  let parsed: LandingStats;
  try {
    parsed = JSON.parse(payload) as LandingStats;
  } catch {
    return null;
  }
  if (!Array.isArray(parsed.vacancies) || parsed.vacancies.length < LANDING_VACANCY_ROWS)
    return null;
  if (reachIsCurrent(parsed.reach)) return parsed;
  const { reach: _old, ...kept } = parsed;
  return { ...kept, sourceCount: 0 };
}

function storedPayload(database: DatabaseSync): string | null {
  const exists = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'landing_stats'")
    .get();
  if (!exists) return null;
  const row = database.prepare('SELECT payload FROM landing_stats WHERE id = 1').get() as
    { payload: string } | undefined;
  return row?.payload ?? null;
}

/** Primary-key read; null when the maintenance process has not written yet. */
export function readStoredLandingStats(database: DatabaseSync): LandingStats | null {
  const payload = storedPayload(database);
  return payload === null ? null : parseLandingStatsRow(payload);
}

/** False when there is no row or it is in the format before B890: the job must run at once. */
export function landingStatsRowIsCurrent(database: DatabaseSync): boolean {
  const payload = storedPayload(database);
  if (payload === null) return false;
  try {
    const parsed = JSON.parse(payload) as LandingStats;
    // B926: строка без ленты других языков переписывается сразу после выката.
    return (
      parsed.reach !== undefined &&
      typeof parsed.reach.sources === 'number' &&
      Array.isArray(parsed.feedIntl)
    );
  } catch {
    return false;
  }
}
