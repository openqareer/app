/** B354: цифры страницы переезда — только из `shared/countryFit`, руками не вписаны. */
import { getCountryMobilityData } from '../../../shared/countryFit';
import type { MobilityRequirement } from '../../../shared/countryFit/types';
import { calculateAnnualPayroll } from '../../../shared/taxCalculators';
import type { TaxDataSource } from '../../../shared/taxData/types';
import { formatMoney } from './relocationLanguage';

type ThresholdRequirement = Extract<
  MobilityRequirement,
  { readonly amount: number; readonly currency: string }
>;

/** A sourced threshold from `shared/countryFit`; the page never types a number of its own. */
function threshold(
  countryCode: string,
  pathId: string,
  kind: MobilityRequirement['kind'],
): ThresholdRequirement {
  const requirement = getCountryMobilityData(countryCode)
    .scenarios.flatMap(({ paths }) => paths)
    .find(({ id }) => id === pathId)
    ?.requirements.find((item) => item.kind === kind);
  if (!requirement || !('amount' in requirement) || !('currency' in requirement)) {
    throw new Error(`No sourced threshold ${kind} for ${countryCode}/${pathId}`);
  }
  return requirement;
}

export function amountOf(requirement: ThresholdRequirement): string {
  return formatMoney(requirement.amount, requirement.currency);
}

const latest = (items: readonly { readonly source: TaxDataSource }[]): string =>
  items
    .map(({ source }) => source.retrievedAt)
    .sort()
    .at(-1) as string;

/** Источник права граждан ЕС работать в другой стране ЕС (europa.eu). */
function euFreeMovementSource(): TaxDataSource {
  const source = getCountryMobilityData('DE')
    .scenarios.filter(({ id }) => id === 'simple_mobility')
    .flatMap(({ paths }) => paths)
    .flatMap(({ requirements }) => requirements)
    .find(
      (item): item is Extract<MobilityRequirement, { readonly kind: 'regional_work_right' }> =>
        item.kind === 'regional_work_right',
    )?.source;
  if (!source) throw new Error('No sourced EU free movement right for DE');
  return source;
}

export function relocationFacts() {
  const blueCard = threshold('DE', 'eu-blue-card-standard', 'minimum_annual_salary');
  const blueCardReduced = threshold('DE', 'eu-blue-card-it-experience', 'minimum_annual_salary');
  const opportunity = threshold('DE', 'opportunity-card-points', 'minimum_monthly_funds');
  const uaeRemote = threshold('AE', 'virtual-work-residence', 'minimum_remote_income');
  const checkedAt = latest([blueCard, opportunity, uaeRemote]);
  const skilledWorker = threshold('GB', 'skilled-worker-standard', 'minimum_annual_salary');
  const freeMovement = euFreeMovementSource();
  const euCheckedAt = latest([skilledWorker, uaeRemote, { source: freeMovement }]);
  const germanGross = 5_000;
  const germanNet = Math.round(calculateAnnualPayroll('DE', germanGross * 12).netMonthlyIncome);
  return {
    blueCard,
    blueCardReduced,
    opportunity,
    uaeRemote,
    checkedAt,
    skilledWorker,
    freeMovement,
    euCheckedAt,
    germanGross,
    germanNet,
  };
}
