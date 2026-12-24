import type { BoardLinkTicker } from '../companyDirectory/boardLinks/boardLinkBackfill';
import type { AggregatorCompanyTicker } from '../companyDirectory/placement/aggregatorBackfill';
import type { PlacementBackfillTicker } from '../companyDirectory/placement/placementBackfill';
import type { CareersPruneTicker } from '../companyDirectory/siteDiscovery/careersPrune';

export type { BoardLinkTicker };

export interface PlacementPart {
  readonly ticker: { tick(): unknown };
  readonly message: string;
}

const MESSAGES = [
  'company-placement-pass',
  'aggregator-company-pass',
  'careers-prune-pass',
  'board-link-pass',
];

/**
 * B761: части размещений идут по одной за вызов, по кругу, из имеющихся. Раньше все
 * части шли подряд за один вызов, и их бюджеты складывались в стоянку цикла до 1,3 с.
 */
export function nextPlacementPart(
  tickers: readonly [
    PlacementBackfillTicker | undefined,
    AggregatorCompanyTicker | undefined,
    CareersPruneTicker | undefined,
    BoardLinkTicker | undefined,
  ],
  turn: number,
): PlacementPart | undefined {
  const present = tickers.flatMap((ticker, at) =>
    ticker ? [{ ticker, message: MESSAGES[at]! }] : [],
  );
  return present[turn % present.length];
}
