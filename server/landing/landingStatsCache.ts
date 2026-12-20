/**
 * B535: the landing's pool numbers and featured vacancies, held in memory.
 *
 * The HTTP path only reads this value; it never queries the pool (B308/INC:
 * reading the pool on a request blocked the event loop). A background refresh
 * replaces the value; until the first refresh succeeds the owner-approved
 * reading of 2026-10-20 is served.
 */
import { LANDING_STATS_SNAPSHOT, type LandingStats } from '../../shared/landingStats';

let current: LandingStats = LANDING_STATS_SNAPSHOT;
let loaded = false;

export function getLandingStats(): LandingStats {
  return current;
}

export function setLandingStats(next: LandingStats): void {
  if (next.activeCount <= 0 || next.vacancies.length === 0) return;
  current = next;
  loaded = true;
}

/**
 * B890: the open-vacancy total of the last stored reading, so the catalog names the
 * same number as the landing. Undefined until a reading was loaded: the built-in
 * approved reading is not the catalog's number.
 */
export function loadedVacancyTotal(): number | undefined {
  return loaded ? current.activeCount : undefined;
}

/** Test seam: back to the approved snapshot. */
export function resetLandingStats(): void {
  current = LANDING_STATS_SNAPSHOT;
  loaded = false;
}
