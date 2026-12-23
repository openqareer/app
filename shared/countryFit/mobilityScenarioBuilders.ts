import { t } from '../i18n/t';
import type { TaxDataSource } from '../taxData/types';
import {
  MOBILITY_SCENARIO_IDS,
  type MobilityPath,
  type MobilityRequirement,
  type MobilityScenarioDefinition,
  type MobilityScenarioId,
} from './types';

/** Текст данных переводится вместе со страницей, поэтому читается при показе, а не при загрузке. */
export type Text = string | (() => string);

const read = (text: Text): string => (typeof text === 'function' ? text() : text);

type Draft<R> = R extends { readonly explanation: string }
  ? Omit<R, 'explanation' | 'explanationForAll'> & {
      readonly explanation: Text;
      readonly explanationForAll?: Text;
    }
  : R;
export type RequirementDraft = Draft<MobilityRequirement>;

const labels: Readonly<Record<MobilityScenarioId, () => string>> = {
  domestic_market: () => t('Домашний рынок'),
  employer_sponsorship: () => t('Переезд под оффер компании'),
  job_seeker_visa: () => t('Самостоятельный поиск работы'),
  digital_nomad: () => t('Международная удалёнка'),
  simple_mobility: () => t('Безвизовый въезд и региональные права на работу'),
};

function labelled<T extends object>(label: () => string, rest: T): T & { readonly label: string } {
  return {
    ...rest,
    get label() {
      return label();
    },
  };
}

function localized(draft: RequirementDraft): MobilityRequirement {
  if (!('explanation' in draft)) return draft;
  const { explanation, explanationForAll, ...rest } = draft;
  return {
    ...rest,
    get explanation() {
      return read(explanation);
    },
    get explanationForAll() {
      return explanationForAll === undefined ? undefined : read(explanationForAll);
    },
  } as MobilityRequirement;
}

const noDataReason =
  'Нет проверенного официального набора правил для этого маршрута. Числовые пороги не показываются.';

export const noDataScenario = (id: MobilityScenarioId): MobilityScenarioDefinition =>
  labelled(labels[id], { id, dataStatus: 'no_data' as const, paths: [], reason: noDataReason });

export function scenario(
  id: MobilityScenarioId,
  paths: readonly MobilityPath[],
  reason?: string,
): MobilityScenarioDefinition {
  return labelled(labels[id], {
    id,
    dataStatus: 'verified' as const,
    paths,
    ...(reason ? { reason } : {}),
  });
}

/** A pair an official source shows has no route; the reason names what does exist instead. */
export function unavailableScenario(
  id: MobilityScenarioId,
  reason: string,
  evidence: readonly TaxDataSource[],
): MobilityScenarioDefinition {
  return labelled(labels[id], {
    id,
    dataStatus: 'unavailable' as const,
    paths: [],
    reason,
    sources: evidence,
  });
}

export function path(
  id: string,
  label: Text,
  requirements: readonly RequirementDraft[],
): MobilityPath {
  return labelled(() => read(label), { id, requirements: requirements.map(localized) });
}

export function noDataScenarios(): MobilityScenarioDefinition[] {
  return MOBILITY_SCENARIO_IDS.map(noDataScenario);
}

export function domesticScenario(countryCode: string): MobilityScenarioDefinition {
  return scenario('domestic_market', [
    path('citizen-or-resident', () => t('Гражданство или право на работу в стране'), [
      { kind: 'domestic_right', countryCode },
    ]),
  ]);
}

export function regionalScenario(
  countryCode: string,
  eligibleCitizenshipCountryCodes: readonly string[],
  evidence: TaxDataSource,
  label: Text,
): MobilityScenarioDefinition {
  return scenario('simple_mobility', [
    path('regional-work-right', label, [
      {
        kind: 'regional_work_right',
        destinationCountryCodes: [countryCode],
        eligibleCitizenshipCountryCodes,
        source: evidence,
        explanation: () => t('Право на работу проверяется по гражданству и стране назначения.'),
      },
    ]),
  ]);
}
