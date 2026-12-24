import type { CompanySourceTicker } from '../companyDirectory/companySources/companySourceBackfill';
import type { AggregatorCompanyTicker } from '../companyDirectory/placement/aggregatorBackfill';
import type { PlacementBackfillTicker } from '../companyDirectory/placement/placementBackfill';
import type { CareersPruneTicker } from '../companyDirectory/siteDiscovery/careersPrune';

export type { CompanySourceTicker };

export interface PlacementPart {
  readonly ticker: { tick(): unknown };
  readonly message: string;
}

const MESSAGES = [
  'company-placement-pass',
  'aggregator-company-pass',
  'careers-prune-pass',
  'company-source-pass',
];

type PlacementTickers = readonly [
  PlacementBackfillTicker | undefined,
  AggregatorCompanyTicker | undefined,
  CareersPruneTicker | undefined,
  CompanySourceTicker | undefined,
];

/**
 * B761: части размещений идут по одной за вызов, по кругу, из имеющихся. Раньше все
 * части шли подряд за один вызов, и их бюджеты складывались в стоянку цикла до 1,3 с.
 */
export function nextPlacementPart(
  tickers: PlacementTickers,
  turn: number,
): PlacementPart | undefined {
  const present = tickers.flatMap((ticker, at) =>
    ticker ? [{ ticker, message: MESSAGES[at]! }] : [],
  );
  return present[turn % present.length];
}

interface PartLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

/** One portion of the part whose turn it is; a finished pass goes to the log, a failure does not leave the step. */
export function runPlacementPart(tickers: PlacementTickers, turn: number, log: PartLog): void {
  try {
    const part = nextPlacementPart(tickers, turn);
    const report = part?.ticker.tick();
    if (report && part) log.info({ ...(report as object) }, part.message);
  } catch (error: unknown) {
    log.error(
      {
        errorName: error instanceof Error ? error.name : 'UnknownError',
        errorMessage: (error instanceof Error ? error.message : String(error)).slice(0, 200),
      },
      'company-placement-step-failed',
    );
  }
}
