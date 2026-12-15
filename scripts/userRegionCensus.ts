import { scoreUserRegion, type RegionSignals } from '../shared/userRegionScale';

export interface RegionCensus {
  readonly total: number;
  readonly ru: number;
  readonly eu: number;
  readonly contested: number;
  /** Сколько учёток имели хоть один признак; остальные ушли в ru по умолчанию. */
  readonly withAnySignal: number;
  readonly withProfileCountry: number;
}

/** B861: только числа. Принимает признаки по учёткам и ничего про них не запоминает. */
export function censusOf(accounts: Iterable<RegionSignals>): RegionCensus {
  let total = 0, ru = 0, eu = 0, contested = 0, withAnySignal = 0, withProfileCountry = 0;
  for (const signals of accounts) {
    const score = scoreUserRegion(signals);
    total += 1;
    if (score.region === 'eu') eu += 1;
    else ru += 1;
    if (score.contested) contested += 1;
    if (score.fired.length > 0) withAnySignal += 1;
    if (signals.profileCountry) withProfileCountry += 1;
  }
  return { total, ru, eu, contested, withAnySignal, withProfileCountry };
}
