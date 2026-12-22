import type { CandidateConnectionView } from '../connectors/nativeSourceConnection';
import { requestLanguage } from '../i18n/requestLanguage';
import { readCampaign } from './campaignContext';
import type { RouteDeps } from './deps';
import { listRegions } from './matchedVacancyList';

const HH_COUNTRIES: readonly string[] = ['ru', 'cis'];

/**
 * B845: тому, кто читает не по-русски, ищет вне России и СНГ и hh.ru не подключал,
 * кабинет hh.ru не предлагает. Русского интерфейса правило не касается: у таких людей
 * резюме часто лежит на hh.ru, даже если работу ищут за рубежом.
 */
export function withHhOffer(
  views: readonly CandidateConnectionView[],
  candidateStore: RouteDeps['candidateStore'],
  candidateId: string,
): readonly (CandidateConnectionView & { readonly offered?: false })[] {
  if (requestLanguage() === 'ru') return views;
  const campaign = readCampaign(candidateStore, candidateId, undefined, { noRoleLimit: true });
  if (listRegions(campaign).some((region) => HH_COUNTRIES.includes(region))) return views;
  return views.map((view) =>
    view.platform === 'hh' && view.status === 'disconnected' ? { ...view, offered: false } : view,
  );
}
